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
/* ---- NBA Live tab (Dec 23): /api/live = tonight's games with score and period; /api/live/game?id= = one game's player stats,
   last pregame line and live prices; /api/live/quarters?id= = points by quarter for the player view.
   One game is loaded at a time, only while someone has it open, so the daily request limit holds. */
const LB = { draftkings: 'dk', fanatics: 'fn', fanduel: 'fd', betmgm: 'mgm' };
const LM = { player_points: 'pts', player_rebounds: 'reb', player_assists: 'ast', player_threes: 'tpm', player_points_rebounds_assists: 'pra' };
const LS = { points: 'pts', rebounds: 'reb', assists: 'ast', threes: 'tpm', points_rebounds_assists: 'pra', minutes: 'min', personal_fouls: 'pf', field_goals_made: 'fgm', field_goals_attempted: 'fga', free_throws_made: 'ftm', free_throws_attempted: 'fta' };
const NBAP = '/sports/basketball_nba';
const wait = ms => new Promise(r => setTimeout(r, ms));
async function plr(env, path, q) { try { return await pl(env, path, q); } catch (e) { if (e.status !== 503 && e.status !== 502) throw e; await wait(700); return pl(env, path, q); } }
// cached value while fresh; otherwise fetch once for everyone; on an error show the last good copy, marked old
async function held(k, ttl, keep, fn) {
  const c = await cget(k), age = c ? (Date.now() - Date.parse(c.at)) / 1000 : 1e9;
  if (c && age < ttl) return c;
  try { const v = { v: await fn(), at: new Date().toISOString() }; await cput(k, v, keep); return v; } catch (e) { console.log(JSON.stringify({ ev: 'live_error', k, error: String(e.message || e).slice(0, 160) })); if (c && age < 900) return { ...c, old: true }; throw e; }
}
// under 400 requests left today: refresh less often
async function slow() { const u = await cget('usage'); return u && u.remaining != null && u.remaining < 400 && u.reset * 1000 > Date.now() ? 4 : 1; }
const ab = (url, name) => { const m = /\/500\/([a-z]+)\.png/.exec(url || ''); return m ? m[1].toUpperCase() : name; };
async function liveGames(env) {
  const x = await slow();
  return held('live-games', 40 * x, 3 * 3600, async () => {
    const { data } = await plr(env, NBAP + '/scores', { daysFrom: 1 });
    const now = Date.now(), up = [], g = [];
    for (const e of data || []) {
      const G = { id: String(e.id), a: ab(e.away_team_logo_url, e.away_team), h: ab(e.home_team_logo_url, e.home_team), t: e.commence_time };
      if (e.status === 'in_progress') g.push({ ...G, as: e.away_score, hs: e.home_score, q: e.period || null, c: e.clock || null });
      else if (e.status === 'upcoming' && Date.parse(e.commence_time) > now - 30 * 60e3 && Date.parse(e.commence_time) < now + 4 * 86400e3) up.push(G);
    }
    g.sort((a, b) => Date.parse(a.t) - Date.parse(b.t)); up.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
    return { g, next: up.slice(0, 3) };
  });
}
// last line each book had before tip; first of DraftKings, Fanatics, FanDuel, BetMGM that posted one
async function pregame(env, id) {
  const r = await held('live-pre-' + id, 6 * 3600, 12 * 3600, async () => {
    const { data } = await plr(env, `${NBAP}/events/${id}/odds/closing`, { markets: Object.keys(LM).join(','), bookmakers: Object.keys(LB).join(',') });
    const out = {};
    for (const bk of Object.keys(LB)) { const b = (data.bookmakers || []).find(x => x.key === bk); if (!b) continue;
      for (const m of b.markets || []) { const k = LM[m.key]; if (!k || m.period || (m.line_type && m.line_type !== 'main')) continue;
        for (const o of m.outcomes || []) { if (o.point == null || !o.player_id && !o.description || !/^over/i.test(o.name)) continue; const w = o.description; const P = out[w] = out[w] || {}; if (!P[k]) P[k] = [+o.point, LB[bk]]; } } }
    if (!Object.keys(out).length) throw new Error('no closing lines yet');
    return out;
  });
  return r.v;
}
async function liveOdds(env, id, x) {
  return held('live-odds-' + id, 50 * x, 3600, async () => {
    const { data, bytes } = await plr(env, `${NBAP}/events/${id}/odds`, { markets: Object.keys(LM).join(','), bookmakers: Object.keys(LB).join(',') });
    const now = Date.now(), R = {}; let seen = 0; const used = {}, dropped = {};
    for (const b of data.bookmakers || []) { const bk = LB[b.key]; if (!bk || b.pregame_only) continue;
      for (const m of b.markets || []) { const k = LM[m.key]; if (!k || m.period || m.suspended_at || (m.line_type && m.line_type !== 'main')) continue;
        const u = Date.parse(m.last_update || 0);
        if (!(now - u < 150e3)) { dropped[bk] = (dropped[bk] || 0) + 1; continue; }   // not re-read in 2.5 minutes: not a live price
        let o = null, un = null, pt = null, who = null, pid = null;
        for (const q of m.outcomes || []) { if (q.last_seen_at && now - Date.parse(q.last_seen_at) > 150e3) continue; if (/^over/i.test(q.name)) { o = price(q); pt = num(q.point); } else if (/^under/i.test(q.name)) { un = price(q); if (pt == null) pt = num(q.point); } who = q.description || who; pid = q.player_id || pid; }
        if (!who || pt == null) continue; seen = Math.max(seen, u); used[bk] = (used[bk] || 0) + 1;
        const P = R[who] = R[who] || { pid, m: {} }; const L = P.m[k] = P.m[k] || {}; const g = L[pt] = L[pt] || { l: pt, n: 0, o: null, u: null }; g.n++;
        if (o != null && (!g.o || o > g.o[0])) g.o = [o, bk]; if (un != null && (!g.u || un > g.u[0])) g.u = [un, bk]; } }
    for (const P of Object.values(R)) for (const k of Object.keys(P.m)) P.m[k] = Object.values(P.m[k]).sort((a, b) => b.n - a.n || a.l - b.l).slice(0, 4);
    console.log(JSON.stringify({ ev: 'live_odds', id, bytes, players: Object.keys(R).length, used, dropped }));
    return { R, seen: seen ? new Date(seen).toISOString() : null };
  });
}
async function liveGame(env, id) {
  const all = await liveGames(env), G = all.v.g.find(g => g.id === id); if (!G) return { ok: false, error: 'not_live' };
  const x = await slow();
  const [st, od, pre] = await Promise.all([
    held('live-stats-' + id, 60 * x, 3600, async () => { const { data } = await plr(env, `${NBAP}/events/${id}/stats`); const P = {}; for (const s of data.stats || []) { const k = LS[s.stat_type]; if (!k || !s.player_name) continue; const p = P[s.player_name] = P[s.player_name] || { pid: s.player_id || null, tm: s.team_abbr }; p[k] = s.stat_value; } return P; }).catch(() => null),
    liveOdds(env, id, x).catch(() => null), pregame(env, id).catch(() => null)]);
  if (!st) return { ok: false, error: 'stats', g: G };
  const byId = {}; for (const [n, o] of Object.entries(od ? od.v.R : {})) { if (o.pid) byId[o.pid] = [n, o]; byId['n:' + n] = [n, o]; }
  const p = Object.entries(st.v).map(([n, s]) => { const { pid, tm, ...r } = s; const m = (pid && byId[pid]) || byId['n:' + n]; return { n, pid, tm, s: r, pre: pre && (pre[n] || (m && pre[m[0]])) || {}, lv: m ? m[1].m : {} }; }).filter(q => (q.s.min || 0) > 0);
  return { ok: true, g: G, p, pre: !!pre, stats_at: st.at, odds_at: od && od.v.seen, odds_old: !od || !!od.old, stats_old: !!st.old };
}
async function quarters(env, id) {
  const all = await liveGames(env), G = all.v.g.find(g => g.id === id); if (!G) return { ok: false, error: 'not_live' };
  const r = await held(`live-qtr-${id}-${G.q}`, 6 * 3600, 6 * 3600, async () => {
    const { data } = await plr(env, `${NBAP}/events/${id}/plays`); const P = {}, add = (pid, q, k, v) => { if (!pid || !v) return; const a = P[pid] = P[pid] || {}; const b = a[q] = a[q] || { pts: 0, reb: 0, ast: 0, tpm: 0 }; b[k] += v; };
    let mx = 0; for (const e of data.plays || []) { const q = e.period; mx = Math.max(mx, q || 0); if (e.points) { add(e.player_id, q, 'pts', e.points); if (e.type === '3pt') add(e.player_id, q, 'tpm', 1); if (e.assist_player_id) add(e.assist_player_id, q, 'ast', 1); } if (e.type === 'rebound') add(e.player_id, q, 'reb', 1); }
    const want = /half|^ht/i.test(G.q || '') ? 2 : +(/(\d)/.exec(G.q || '') || [0, 0])[1]; if (mx < want) throw new Error('plays behind the score');   // try again next time
    return { P, mx, status: data.game_status };
  });
  return { ok: true, q: G.q, ...r.v };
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
    if (p.startsWith('/api/live')) {
      if (sport !== 'nba') return json({ ok: false, error: 'nba only' }, 400);
      const id = url.searchParams.get('id') || '';
      try {
        if (p === '/api/live') { const r = await liveGames(env); return json({ ok: true, at: r.at, old: !!r.old, ...r.v }); }
        if (!/^\d+$/.test(id)) return json({ ok: false, error: 'id needed' }, 400);
        if (p === '/api/live/game') return json(await liveGame(env, id));
        if (p === '/api/live/quarters') return json(await quarters(env, id));
      } catch (e) { return json({ ok: false, error: 'feed', status: e.status || null }, 502); }
    }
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
