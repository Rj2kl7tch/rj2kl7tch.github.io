// rjbetz-odds-store: keeps the latest odds for each sport for the rjbetz-odds-api Worker (Dec 23).
// The odds answer is tens of MB. rjbetz-odds-api passes it here untouched, and this reads it one game at a time, keeps the
// small version the site uses and hands it out ready-made. A plain Worker has 10 ms and 128 MB for that and kept failing.
// No key and no public address here: only rjbetz-odds-api can reach it. One object per sport.
const BOOKS = { draftkings: 'dk', fanduel: 'fd', fanatics: 'fn', betmgm: 'mgm', kalshi: 'kal' };
const HIDE_BOOKS = new Set(['prizepicks', 'underdog', 'dabble', 'betr', 'sleeper', 'parlayplay', 'chalkboard', 'boom']);
const code = k => BOOKS[k] || String(k).toLowerCase().replace(/[^a-z0-9_]/g, '');
// The bulk odds answer can be tens of MB. Read it as it arrives, one game at a time, so the Worker never holds the whole thing.
async function eachGame(res, fn) {
  const rd = res.body.getReader(), td = new TextDecoder(); let parts = [], depth = 0, str = false, esc = false, start = -1, bytes = 0, n = 0, first = true, whole = null;
  for (;;) {
    const { done, value: b } = await rd.read(); if (done) break; bytes += b.length;
    if (first) { let i = 0; while (i < b.length && b[i] <= 32) i++; if (i < b.length) { first = false; if (b[i] !== 91) whole = []; } }   // 91 = [
    if (whole) { whole.push(b); continue; }
    start = depth ? 0 : -1;
    for (let i = 0; i < b.length; i++) { const c = b[i];
      if (str) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) str = false; continue; }
      if (c === 34) str = true;
      else if (c === 123) { if (depth++ === 0) start = i; }
      else if (c === 125 && --depth === 0) { parts.push(b.subarray(start, i + 1)); fn(JSON.parse(join(parts, td))); n++; parts = []; start = -1; } }
    if (depth && start >= 0) parts.push(b.slice(start));
  }
  if (whole) { const d = JSON.parse(join(whole, td)), a = Array.isArray(d) ? d : (d.events || d.data || []); for (const e of a) { fn(e); n++; } }
  if (depth || str) throw new Error('odds answer was cut off');
  return { bytes, n };
}
function join(parts, td) { let s = ''; for (const p of parts) s += td.decode(p, { stream: true }); return s + td.decode(); }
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
const CH = 500000;
const js = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } });
export class OddsStore {
  constructor(ctx) { this.s = ctx.storage; this.t = null; this.m = null; this.lease = 0; ctx.blockConcurrencyWhile(() => this.load()); }
  async load() {
    const m = await this.s.get('meta'); if (!m) return;
    let t = ''; for (let i = 0; i < m.n; i++) { const c = await this.s.get('t' + i); if (c == null) return; t += c; }
    if (t.length === m.len) { this.m = m; this.t = t; }
  }
  // stored text plus how old it is right now
  body(ttl, more) { const age = Math.round((Date.now() - Date.parse(this.m.at)) / 1000); return JSON.stringify({ age_s: age, ttl, stale: age > ttl * 4, ...more }).slice(0, -1) + ',' + this.t.slice(1); }
  async fetch(req) {
    const u = new URL(req.url), q = u.searchParams, base = +q.get('ttl') || 300;
    if (u.pathname === '/get') {
      const ttl = sportTtl(base, this.m), age = this.m ? (Date.now() - Date.parse(this.m.at)) / 1000 : 1e9;
      const go = (age >= ttl || q.get('force') === '1') && Date.now() > this.lease; if (go) this.lease = Date.now() + 60e3;
      const h = { 'Content-Type': 'application/json', 'x-refresh': go ? '1' : '0' };
      if (!this.m) return new Response(null, { status: 204, headers: h });
      return new Response(q.get('sum') === '1' ? JSON.stringify({ ...this.m.sum, fetched_at: this.m.at, age_s: Math.round(age), stale: age > ttl * 4 }) : this.body(ttl, { cached: true, refreshing: go }), { headers: h });
    }
    if (u.pathname === '/fail') { this.lease = Date.now() + 15e3; return js({ ok: true }); }
    if (u.pathname === '/put') {
      const t0 = Date.now(), sport = q.get('sport'), g = [];
      try {
        const x = JSON.parse(req.headers.get('x-meta'));
        const { bytes, n } = await eachGame(req, e => { g.push(...normalize(sport, [e])); });
        const at = new Date().toISOString(), per = {}, byMk = {}, byGame = {}, gl = {}; let props = 0;
        for (const G of g) { byGame[(G.a || G.al || '?') + '@' + (G.h || G.hl || '?')] = G.p.length; for (const b of Object.keys(G.gl)) gl[b] = (gl[b] || 0) + 1; for (const R of G.p) { props++; byMk[R.m] = (byMk[R.m] || 0) + 1; for (const b of Object.keys(R.bk)) per[b] = (per[b] || 0) + 1; } }
        const t = JSON.stringify({ ok: true, sport, src: 'PropLine', fetched_at: at, books: Object.keys(per), markets: x.markets, usage: x.usage, g });
        const cnt = Math.ceil(t.length / CH), m = { at, len: t.length, n: cnt, g: g.map(G => ({ t: G.t, live: G.live })), sum: { ok: true, games: g.length, live: g.filter(G => G.live).length, props, game_lines: gl, props_by_book: per, props_by_market: byMk } };
        const rows = { meta: m }; for (let i = 0; i < cnt; i++) rows['t' + i] = t.slice(i * CH, (i + 1) * CH);
        await this.s.put(rows); this.t = t; this.m = m; this.lease = 0;
        console.log(JSON.stringify({ ev: 'odds', sport, events: n, props, books: per, markets: byMk, lines: gl, games: byGame, bytes, kept: t.length, ms: Date.now() - t0 }));
        return new Response(this.body(sportTtl(base, m), { cached: false }), { headers: { 'Content-Type': 'application/json' } });
      } catch (e) {
        this.lease = Date.now() + 15e3;
        console.log(JSON.stringify({ ev: 'odds_error', sport, error: String(e && e.message || e).slice(0, 200), ms: Date.now() - t0 }));
        return js({ ok: false, error: String(e && e.message || e).slice(0, 200) }, 500);
      }
    }
    return js({ ok: false }, 404);
  }
}
export default { fetch() { return new Response('not found', { status: 404 }); } };
