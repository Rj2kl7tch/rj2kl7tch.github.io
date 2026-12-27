// rjbetz-members: keeps each member's My Parlay so it follows their login to every device. Served at rjbetzhq.com/api/me/parlay.
// Who is asking comes only from the signed Cloudflare Access token, never from anything the page sends.
// Rows are stored under a hash of the sign-in email, so the list never holds the email itself.
//   GET  -> { ok, u, legs }
//   POST { u, set:[leg], del:[key] } -> applies the changes, then answers the same way. `u` is the account the device last synced with:
//   if it isn't this login, nothing is applied ({ ok, u, legs, other:true }), so one member's picks never land in another's list.
const MAX_LEGS = 60, MAX_BODY = 40000;
let KEYS = null, KEYS_AT = 0;
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(b64(s)));

async function keys(team, fresh) {
  if (!KEYS || fresh || Date.now() - KEYS_AT > 3600e3) {
    const r = await fetch(team + '/cdn-cgi/access/certs'); if (!r.ok) throw new Error('certs ' + r.status);
    KEYS = (await r.json()).keys; KEYS_AT = Date.now();
  }
  return KEYS;
}
// The verified email, or null.
export async function member(req, env) {
  try {
    const t = req.headers.get('Cf-Access-Jwt-Assertion') || '', [h, p, s] = t.split('.'); if (!s) return null;
    const head = part(h), c = part(p); if (head.alg !== 'RS256') return null;
    let k = (await keys(env.TEAM)).find(x => x.kid === head.kid);
    if (!k && Date.now() - KEYS_AT > 60e3) k = (await keys(env.TEAM, true)).find(x => x.kid === head.kid);
    if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(s), new TextEncoder().encode(h + '.' + p))) return null;
    const now = Date.now() / 1000, aud = [].concat(c.aud || []), ok = String(env.AUD).split(',');
    if (c.iss !== env.TEAM || !aud.some(a => ok.includes(a)) || !(c.exp > now) || (c.nbf && c.nbf > now + 60)) return null;
    return typeof c.email === 'string' && c.email ? c.email.trim().toLowerCase() : null;
  } catch (e) { return null; }
}
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40);

// Only the fields the parlay page uses, in the shapes it writes.
export function clean(l) {
  if (!l || !['nba', 'nfl', 'nhl'].includes(l.sp) || typeof l.id !== 'string' || !/^[A-Z]{2,4}\|[^<>"|]{1,60}$/.test(l.id) || typeof l.m !== 'string' || !/^\w{1,12}$/.test(l.m)) return null;
  if (l.k !== l.sp + '|' + l.id + '|' + l.m || !Number.isFinite(l.line) || Math.abs(l.line) > 2000 || !['Over', 'Under'].includes(l.side)) return null;
  const o = { k: l.k, sp: l.sp, id: l.id, m: l.m, line: l.line, side: l.side, odds: Number.isFinite(l.odds) && Math.abs(l.odds) <= 1e6 ? l.odds : -110 };
  if (typeof l.oddsUser === 'boolean') o.oddsUser = l.oddsUser;
  return o;
}
const listQ = (env, u) => env.DB.prepare('SELECT leg FROM parlay WHERE u = ?1 ORDER BY n').bind(u);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/me/parlay') return json({ ok: false, error: 'not found' }, 404);
    const email = await member(req, env); if (!email) return json({ ok: false, error: 'sign in' }, 401);
    const u = await hash(email), out = (rows, more) => json({ ok: true, u, legs: rows.map(r => JSON.parse(r.leg)), ...more });
    try {
      if (req.method === 'GET') return out((await listQ(env, u).all()).results);
      if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
      if (req.headers.get('Origin') !== url.origin || !/^application\/json/.test(req.headers.get('Content-Type') || '')) return json({ ok: false, error: 'origin' }, 403);
      const txt = await req.text(); if (txt.length > MAX_BODY) return json({ ok: false, error: 'too big' }, 413);
      let b; try { b = JSON.parse(txt); } catch (e) { return json({ ok: false, error: 'bad json' }, 400); }
      if (b.u && b.u !== u) return out((await listQ(env, u).all()).results, { other: true });
      const set = (Array.isArray(b.set) ? b.set : []).slice(0, MAX_LEGS).map(clean).filter(Boolean), del = (Array.isArray(b.del) ? b.del : []).slice(0, 200).filter(k => typeof k === 'string' && k.length < 100);
      const q = del.map(k => env.DB.prepare('DELETE FROM parlay WHERE u = ?1 AND k = ?2').bind(u, k));
      for (const l of set) q.push(env.DB.prepare(`INSERT INTO parlay (u, k, leg, at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM parlay WHERE u = ?1) < ${MAX_LEGS} OR EXISTS (SELECT 1 FROM parlay WHERE u = ?1 AND k = ?2)
        ON CONFLICT (u, k) DO UPDATE SET leg = excluded.leg, at = excluded.at`).bind(u, l.k, JSON.stringify(l), Date.now()));
      q.push(listQ(env, u));
      return out((await env.DB.batch(q)).at(-1).results);   // one batch: all of it or none of it
    } catch (e) { console.error(e && e.message); return json({ ok: false, error: 'busy' }, 503); }
  }
};
