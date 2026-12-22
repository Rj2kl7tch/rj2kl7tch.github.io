// rjbetz-odds-api: PropLine odds for rjbetzhq.com, served at rjbetzhq.com/api/* (behind the paid-members login).
// The key lives only in the Worker secret PROPLINE_API_KEY. Odds are fetched here, cached for everyone,
// and sent to the site in a small per-sport shape. Nothing from PropLine is written to the public repo.
const API = 'https://api.prop-line.com/v1';
// The key's secret name as typed in Cloudflare (PROPLINE_API_KEY; the lower-case "key" spelling works too).
const KEY = env => env.PROPLINE_API_KEY || env.PROPLINE_API_key || '';
const SPORTS = { nba: 'basketball_nba', nhl: 'hockey_nhl', nfl: 'football_nfl', mlb: 'baseball_mlb', wnba: 'basketball_wnba', ncaab: 'basketball_ncaab', ncaaf: 'americanfootball_ncaaf' };
const BOOKS = { draftkings: 'dk', fanduel: 'fd', fanatics: 'fn', betmgm: 'mgm', kalshi: 'kal' };
// Every book PropLine sends is kept (RJ, Dec 22: show every sportsbook). Daily-fantasy pick'em apps are left out: they are not sportsbook prices.
// Books asked for by name (keys confirmed from PropLine's own answers). Asking for all books returned far too much data.
// Dec 22: US sportsbooks added after PropLine's own book list was checked (keys as PropLine sends them).
const BOOK_LIST = ['draftkings', 'fanduel', 'fanatics', 'betmgm', 'kalshi', 'betrivers', 'hardrock', 'ballybet', 'betparx', 'thescorebet'];
const HIDE_BOOKS = new Set(['prizepicks', 'underdog', 'dabble', 'betr', 'sleeper', 'parlayplay', 'chalkboard', 'boom']);
const code = k => BOOKS[k] || String(k).toLowerCase().replace(/[^a-z0-9_]/g, '');
const GAME = ['h2h', 'spreads', 'totals'];
const inflight = new Map();
const cache = () => caches.default;
const ckey = k => new Request('https://cache.rjbetz.internal/' + k);

async function cget(k) { const r = await cache().match(ckey(k)); return r ? r.json() : null; }
async function cput(k, v, maxAge) {
  await cache().put(ckey(k), new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + maxAge } }));
}
function usageOf(h) {
  const n = x => (x == null || x === '' ? null : +x);
  return { used: n(h.get('X-Daily-Used')), limit: n(h.get('X-Daily-Limit')), remaining: n(h.get('X-Daily-Remaining')), reset: n(h.get('X-Daily-Reset')) };
}
async function pl(env, path, q = {}) {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries(q)) if (v != null && v !== '') u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'X-API-Key': KEY(env), 'Accept-Encoding': 'gzip', 'Accept': 'application/json' } });
  const usage = usageOf(r.headers);
  if (usage.limit != null) await cput('usage', { ...usage, at: new Date().toISOString() }, 86400);
  if (!r.ok) {
    let body = ''; try { body = (await r.text()).slice(0, 300); } catch (e) {}
    const err = new Error('PropLine HTTP ' + r.status + ' ' + body.replace(/apiKey=[^&\s"]+/g, 'apiKey=***'));
    err.status = r.status; err.retryAfter = r.headers.get('Retry-After'); throw err;
  }
  const txt = await r.text();
  return { data: JSON.parse(txt), usage, bytes: txt.length, status: r.status };
}
// Refresh gap from the plan's daily limit (X-Daily-Limit): Free 1,000/day about 6 min, Hobby 5,000/day about 65 s, Pro 25,000/day 45 s.
async function ttlSec() {
  const u = await cget('usage');
  const lim = u && u.limit;
  if (!lim) return 300;
  return Math.max(45, Math.min(900, Math.ceil(86400 * 3 * 1.25 / lim)));
}
async function marketKeys(env, sport) {
  const k = 'mk-' + sport, c = await cget(k);
  if (c && c.keys && c.keys.length) return c.keys;
  const { data: evs } = await pl(env, `/sports/${SPORTS[sport]}/events`);
  // look at up to 6 games that haven't started yet (not just the first 3 listed), and keep keys seen earlier today
  const now = Date.now();
  const all = Array.isArray(evs) ? evs : (evs.events || evs.data || []);
  const list = all.filter(e => !e.commence_time || Date.parse(e.commence_time) > now - 3 * 3600e3).sort((a, b) => Date.parse(a.commence_time || 0) - Date.parse(b.commence_time || 0)).slice(0, 6);
  const prev = await cget('mk-prev-' + sport);
  const keys = new Set(prev && prev.keys || []);
  for (const e of list) {
    try {
      const { data } = await pl(env, `/sports/${SPORTS[sport]}/events/${e.id}/markets`);
      const arr = Array.isArray(data) ? data : (data.markets || data.data || []);
      for (const m of arr) { const key = typeof m === 'string' ? m : (m.key || m.market); if (key && /^player_/.test(key) && !/alternate|_alt$|_q\d|_h\d|_p\d|1st|first/.test(key)) keys.add(key); }
    } catch (e) {}
  }
  const out = [...keys].sort();
  console.log(JSON.stringify({ ev: 'markets', sport, games_checked: list.length, keys: out }));
  await cput(k, { keys: out, at: new Date().toISOString() }, out.length ? 2 * 3600 : 600);
  if (out.length) await cput('mk-prev-' + sport, { keys: out }, 24 * 3600);
  return out;
}
const num = x => (x == null || x === '' || isNaN(+x) ? null : +x);
const price = o => num(o.price_american != null ? o.price_american : o.price);
function normalize(sport, events) {
  const g = [];
  for (const e of events || []) {
    const G = { id: e.id, a: e.away_team_key || null, h: e.home_team_key || null, al: e.away_team, hl: e.home_team, t: e.commence_time, live: !!e.live, gl: {}, p: [] };
    const P = {};
    for (const b of e.bookmakers || []) {
      if (!b.key || HIDE_BOOKS.has(b.key)) continue; const bk = code(b.key); if (!bk) continue;
      for (const m of b.markets || []) {
        const upd = m.last_update || b.last_update || null;
        const outs = m.outcomes || [];
        if (m.key === 'h2h') {
          const L = G.gl[bk] = G.gl[bk] || {};
          for (const o of outs) { const s = o.side || (o.name === e.home_team ? 'home' : o.name === e.away_team ? 'away' : null); if (s === 'home' || s === 'away') (L.ml = L.ml || {})[s[0]] = price(o); }
          L.u = upd;
        } else if (m.key === 'spreads') {
          const L = G.gl[bk] = G.gl[bk] || {};
          for (const o of outs) { const s = o.side || (o.name === e.home_team ? 'home' : o.name === e.away_team ? 'away' : null); if (s === 'home' || s === 'away') (L.sp = L.sp || {})[s[0]] = [num(o.point), price(o)]; }
          L.u = upd;
        } else if (m.key === 'totals') {
          const L = G.gl[bk] = G.gl[bk] || {};
          for (const o of outs) { const s = /^over/i.test(o.name) ? 'o' : /^under/i.test(o.name) ? 'u' : null; if (!s) continue; if (o.team || o.description) { const tm = o.team || o.description, side = tm === e.home_team || tm === e.home_team_key ? 'h' : tm === e.away_team || tm === e.away_team_key ? 'a' : null; if (side) { L.tt = L.tt || {}; (L.tt[side] = L.tt[side] || {})[s] = [num(o.point), price(o)]; } continue; } (L.tot = L.tot || {})[s] = [num(o.point), price(o)]; }
          L.u = upd;
        } else if (/^player_/.test(m.key)) {
          for (const o of outs) {
            const who = o.description || o.player || null; if (!who) continue;
            const key = who + '|' + m.key, side = /^over/i.test(o.name) ? 'o' : /^under/i.test(o.name) ? 'u' : 'y';
            const R = P[key] = P[key] || { n: who, tm: o.player_team || null, pid: o.player_id || null, m: m.key, bk: {} };
            const B = R.bk[bk] = R.bk[bk] || {};
            const pt = o.point == null ? 'y' : String(num(o.point));
            const row = B[pt] = B[pt] || [null, null];
            if (side === 'u') row[1] = price(o); else row[0] = price(o);
            B._u = o.last_change_at || o.last_seen_at || upd;
          }
        }
      }
    }
    // main line per book = the line whose over and under prices are closest together; the rest are alt lines
    for (const R of Object.values(P)) {
      for (const [bk, B] of Object.entries(R.bk)) {
        const u = B._u; delete B._u;
        const pts = Object.keys(B);
        let best = null, bd = 1e9;
        const hasNum = pts.some(pt => pt !== 'y');
        for (const pt of pts) { if (hasNum && pt === 'y') continue; const [o, un] = B[pt]; const d = o != null && un != null ? Math.abs(Math.abs(o) - Math.abs(un)) : (o != null ? 500 : 1e6); if (d < bd) { bd = d; best = pt; } }
        const alt = {}; for (const pt of pts) if (pt !== best) alt[pt] = B[pt];
        R.bk[bk] = [best === 'y' ? null : +best, B[best][0], B[best][1], u, Object.keys(alt).length ? alt : undefined];
      }
      G.p.push(R);
    }
    g.push(G);
  }
  return g;
}
// Busy sports refresh faster: live games about every 45-50 s, games today at the plan's normal pace, nothing soon every 30 min.
function sportTtl(base, c) {
  if (!c || !c.g) return base;
  if (c.g.some(x => x.live)) return Math.max(45, Math.round(base * 0.75));
  const now = Date.now(), next = c.g.map(x => Date.parse(x.t)).filter(t => t > now).sort((a, b) => a - b)[0];
  if (!next || next - now > 12 * 3600e3) return Math.max(base, 1800);
  return base;
}
async function getOdds(env, sport, force, ctx) {
  const k = 'odds-' + sport;
  const c = await cget(k), ttl = sportTtl(await ttlSec(), c);
  const age = c ? (Date.now() - Date.parse(c.fetched_at)) / 1000 : 1e9;
  if (c && age < ttl && !force) return { ...c, age_s: Math.round(age), ttl, stale: false, cached: true };
  let job = inflight.get(k);
  if (!job) {
    job = (async () => {
      const t0 = Date.now();
      try {
        const keys = await marketKeys(env, sport);
        const { data, usage, bytes, status } = await pl(env, `/sports/${SPORTS[sport]}/odds`, { markets: GAME.concat(keys).join(','), bookmakers: BOOK_LIST.join(',') });
        const events = Array.isArray(data) ? data : (data.events || data.data || []);
        const g = normalize(sport, events);
        const out = { ok: true, sport, src: 'PropLine', fetched_at: new Date().toISOString(), books: [...new Set(g.flatMap(G => G.p.flatMap(R => Object.keys(R.bk))))], markets: keys, usage, g };
        const per = {}, byMk = {}, byGame = {}; let props = 0;
        for (const G of g) { byGame[(G.a || G.al || '?') + '@' + (G.h || G.hl || '?')] = G.p.length; for (const R of G.p) { props++; byMk[R.m] = (byMk[R.m] || 0) + 1; for (const b of Object.keys(R.bk)) per[b] = (per[b] || 0) + 1; } }
        console.log(JSON.stringify({ ev: 'odds', sport, status, events: events.length, props, books: per, markets: byMk, games: byGame, bytes, ms: Date.now() - t0 }));
        await cput(k, out, 6 * 3600);
        return { ...out, age_s: 0, ttl, stale: false, cached: false };
      } catch (e) {
        console.log(JSON.stringify({ ev: 'odds_error', sport, status: e.status || null, error: String(e.message || e).slice(0, 200), ms: Date.now() - t0 }));
        if (c) return { ...c, age_s: Math.round(age), ttl, stale: true, error: e.message };
        return { ok: false, sport, error: e.message, retry_after: e.retryAfter || null };
      } finally { inflight.delete(k); }
    })();
    inflight.set(k, job);
    // keep the refresh going even if the visitor who started it leaves
    if (ctx && ctx.waitUntil) ctx.waitUntil(job.catch(() => null));
  }
  // a visitor never waits on a refresh when there are earlier odds to show
  if (c) return { ...c, age_s: Math.round(age), ttl, stale: age > ttl * 4, cached: true, refreshing: true };
  return job;
}
// One-off check (cron): which books PropLine has for tonight's NBA points props. Logs book keys and counts only, no prices.
async function probeBooks(env) {
  const t0 = Date.now();
  try {
    const { data, bytes, status } = await pl(env, '/sports/basketball_nba/odds', { markets: 'player_points' });
    const ev = Array.isArray(data) ? data : (data.events || data.data || []);
    const per = {};
    for (const e of ev) for (const b of e.bookmakers || []) { let n = 0; for (const m of b.markets || []) n += (m.outcomes || []).length; per[b.key] = (per[b.key] || 0) + n; }
    console.log(JSON.stringify({ ev: 'probe_books', status, events: ev.length, bytes, ms: Date.now() - t0, books: per }));
  } catch (e) { console.log(JSON.stringify({ ev: 'probe_books_error', status: e.status || null, error: String(e.message || e).slice(0, 200) })); }
}
const json = (v, status = 200, extra = {}) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', ...extra } });
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(probeBooks(env)); },
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    const onSite = /(^|\.)rjbetzhq\.com$/.test(url.hostname);
    // Public test address (workers.dev): only the status summary, never odds.
    if (!onSite && p !== '/api/status') return json({ ok: false, error: 'not found' }, 404);
    if (!KEY(env)) return json({ ok: false, error: 'no_key', note: 'Add PROPLINE_API_KEY to this Worker.' }, 503);
    const sport = (url.searchParams.get('sport') || 'nba').toLowerCase();
    if (p === '/api/status') {
      const out = { ok: true, usage: await cget('usage'), ttl: await ttlSec(), sports: {} };
      for (const s of (url.searchParams.get('sports') || 'nba,nhl,nfl').split(',')) {
        if (!SPORTS[s]) continue;
        const d = await getOdds(env, s, onSite && url.searchParams.get('force') === '1', ctx);
        const per = {}; const mk = {};
        for (const G of d.g || []) { for (const R of G.p) { mk[R.m] = (mk[R.m] || 0) + 1; for (const b of Object.keys(R.bk)) per[b] = (per[b] || 0) + 1; } }
        out.sports[s] = { ok: d.ok, error: d.error, stale: d.stale, age_s: d.age_s, fetched_at: d.fetched_at, games: (d.g || []).length, live: (d.g || []).filter(x => x.live).length,
          props: (d.g || []).reduce((a, G) => a + G.p.length, 0), game_lines: Object.fromEntries(Object.keys(BOOKS).map(b => [BOOKS[b], (d.g || []).filter(G => G.gl[BOOKS[b]]).length])), props_by_book: per, props_by_market: mk };
      }
      if (url.searchParams.get('probe') === '1') {
       try {
        // layout check only, no prices: which period / line_type / suspended values the odds feed uses
        const { data } = await pl(env, '/sports/basketball_nba/odds', { markets: 'h2h,totals,player_points,player_rebounds', bookmakers: 'draftkings,fanduel,fanatics' });
        const ev = Array.isArray(data) ? data : (data.events || data.data || []);
        const combos = {}, onames = {}, mkeys = {}, okeys = {};
        for (const e of ev) for (const b of e.bookmakers || []) for (const m of b.markets || []) {
          const c = b.key + '|' + m.key + '|period=' + m.period + '|line_type=' + m.line_type + '|susp=' + (m.suspended_at ? 'yes' : 'no') + '|desc=' + (m.description ? 'player' : 'none');
          combos[c] = (combos[c] || 0) + 1; Object.keys(m).forEach(x => mkeys[x] = 1);
          for (const o of m.outcomes || []) { const nm = String(o.name).replace(/[0-9.]+/g, 'N').replace(m.description || '@@', 'PLAYER'); onames[m.key + ':' + nm] = (onames[m.key + ':' + nm] || 0) + 1; Object.keys(o).forEach(x => okeys[x] = 1); }
        }
        out.probe = { events: ev.length, marketKeys: Object.keys(mkeys), outcomeKeys: Object.keys(okeys), combos, outcomeNames: onames };
       } catch (e) { out.probe = { error: String(e && e.stack || e).slice(0, 600) }; }
      }
      out.usage = await cget('usage');
      return json(out);
    }
    if (!SPORTS[sport]) return json({ ok: false, error: 'unknown sport' }, 400);
    if (p === '/api/odds') return json(await getOdds(env, sport, false, ctx));
    if (p === '/api/history') {
      const ev = url.searchParams.get('event'), mk = url.searchParams.get('market') || 'player_points', who = (url.searchParams.get('player') || '').toLowerCase();
      if (!ev || !/^[\w-]+$/.test(ev)) return json({ ok: false, error: 'event needed' }, 400);
      const k = 'hist-' + sport + '-' + ev + '-' + mk, c = await cget(k);
      let d = c;
      if (!d) {
        try { d = (await pl(env, `/sports/${SPORTS[sport]}/events/${ev}/odds/history`, { markets: mk, bookmakers: 'draftkings,fanduel,fanatics' })).data; await cput(k, d, 600); }
        catch (e) { return json({ ok: false, error: e.message }, e.status === 403 ? 403 : 502); }
      }
      if (who) { const s = JSON.stringify(d); if (!s.toLowerCase().includes(who)) return json({ ok: true, none: true }); }
      return json({ ok: true, data: d });
    }
    return json({ ok: false, error: 'not found' }, 404);
  }
};
