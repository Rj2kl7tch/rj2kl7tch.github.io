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
const GAME = ['h2h', 'spreads', 'totals'];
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
// Only the stats the site shows (the MK list in propline.js; add a stat in both places). Asking for everything the feed has
// made one NBA answer about 94 MB and ran the Worker out of memory.
const SITE_KEYS = {
  nba: ['player_points', 'player_rebounds', 'player_assists', 'player_threes', 'player_threes_made', 'player_3pt_made', 'player_points_rebounds_assists', 'player_pra', 'player_points_rebounds', 'player_points_assists', 'player_rebounds_assists', 'player_steals', 'player_blocks', 'player_blocks_steals', 'player_steals_blocks', 'player_turnovers'],
  nhl: ['player_shots_on_goal', 'player_shots', 'player_points', 'player_goals', 'player_goal_scorer_anytime', 'player_assists', 'player_blocked_shots', 'player_total_saves', 'player_saves', 'player_hits'],
  nfl: ['player_pass_yds', 'player_pass_tds', 'player_pass_completions', 'player_pass_attempts', 'player_pass_interceptions', 'player_rush_yds', 'player_rush_attempts', 'player_reception_yds', 'player_receiving_yds', 'player_receptions', 'player_rush_reception_yds', 'player_anytime_td', 'player_td_anytime'],
};
// The heavy part (reading tens of MB) runs in the rjbetz-odds-store Worker, one store per sport. This Worker only passes data along.
const shop = (env, sport) => env.ODDS.get(env.ODDS.idFromName(sport));
async function refreshOdds(env, sport) {
  const st = shop(env, sport), t0 = Date.now();
  try {
    const all = await marketKeys(env, sport), keys = SITE_KEYS[sport] ? all.filter(k => SITE_KEYS[sport].includes(k)) : all;
    const u = new URL(API + `/sports/${SPORTS[sport]}/odds`); u.searchParams.set('markets', GAME.concat(keys).join(',')); u.searchParams.set('bookmakers', BOOK_LIST.join(','));
    const r = await fetch(u, { headers: { 'X-API-Key': KEY(env), 'Accept-Encoding': 'gzip', 'Accept': 'application/json' } });
    const usage = usageOf(r.headers);
    if (usage.limit != null) await cput('usage', { ...usage, at: new Date().toISOString() }, 86400);
    if (!r.ok) throw new Error('PropLine HTTP ' + r.status + ' ' + (await r.text().catch(() => '')).slice(0, 150));
    const res = await st.fetch(`https://store/put?sport=${sport}&ttl=${await ttlSec()}`, { method: 'POST', body: r.body, headers: { 'x-meta': JSON.stringify({ markets: keys, usage }) } });
    if (!res.ok) throw new Error('store: ' + (await res.text()).slice(0, 200));
    // spare copy, shown only if the store can't be reached
    await cache().put(ckey('odds-' + sport), new Response(res.body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=21600' } }));
    return true;
  } catch (e) {
    console.log(JSON.stringify({ ev: 'odds_error', sport, error: String(e.message || e).slice(0, 200), ms: Date.now() - t0 }));
    try { await st.fetch('https://store/fail', { method: 'POST' }); } catch (x) {}
    return false;
  }
}
// Visitors get the stored odds at once; whoever finds them due starts one refresh for everyone, in the background.
async function oddsRes(env, sport, ctx, opt = '') {
  try {
    const ask = async () => shop(env, sport).fetch(`https://store/get?ttl=${await ttlSec()}${opt}`);
    let r = await ask();
    if (r.status === 204) {   // nothing stored yet: fetch now, or wait for whoever already is
      for (let i = 0; i < 12 && r.status === 204; i++) { if (r.headers.get('x-refresh') === '1') { if (!await refreshOdds(env, sport)) break; } else await wait(2000); r = await ask(); }
    } else if (r.headers.get('x-refresh') === '1') ctx.waitUntil(refreshOdds(env, sport));
    if (r.status === 200) return r;
  } catch (e) { console.log(JSON.stringify({ ev: 'store_error', sport, error: String(e.message || e).slice(0, 200) })); }
  return opt ? null : cache().match(ckey('odds-' + sport));
}
/* ---- Live tab, NBA (Dec 23) and NFL (Dec 24): /api/live = tonight's games with score and period; /api/live/game?id= = one game's player stats,
   last pregame line and live prices; /api/live/quarters?id= = points by quarter for the player view.
   One game is loaded at a time, only while someone has it open, so the daily request limit holds. */
const LB = { draftkings: 'dk', fanatics: 'fn', fanduel: 'fd', betmgm: 'mgm' };
const LM = { player_points: 'pts', player_rebounds: 'reb', player_assists: 'ast', player_threes: 'tpm', player_points_rebounds_assists: 'pra' };
const LS = { points: 'pts', rebounds: 'reb', assists: 'ast', threes: 'tpm', points_rebounds_assists: 'pra', minutes: 'min', personal_fouls: 'pf', field_goals_made: 'fgm', field_goals_attempted: 'fga', free_throws_made: 'ftm', free_throws_attempted: 'fta' };
const NBAP = '/sports/basketball_nba';
// per sport: feed path, cache name, stats to read, seconds between score and odds reads, days ahead for "next game"
const LG = {
  nba: { p: NBAP, c: 'live-', lm: LM, ls: LS, sc: 40, od: 50, up: 4 },
  nfl: { p: '/sports/football_nfl', c: 'live-nfl-', sc: 60, od: 60, up: 8,
    lm: { player_pass_yds: 'py', player_pass_tds: 'ptd', player_pass_completions: 'cmp', player_pass_attempts: 'att', player_rush_yds: 'ry', player_rush_attempts: 'car', player_reception_yds: 'rcy', player_receptions: 'rec', player_rush_reception_yds: 'rr', player_anytime_td: 'td' },
    ls: { passing_yards: 'py', passing_tds: 'ptd', passing_completions: 'cmp', passing_attempts: 'att', interceptions: 'int', rushing_yards: 'ry', rushing_attempts: 'car', rushing_tds: 'rtd', receiving_yards: 'rcy', receptions: 'rec', receiving_tds: 'rctd', rush_reception_yds: 'rr', anytime_td: 'td' } },
};
// the feed and the books spell some NFL names differently (AJ Dillon / A.J. Dillon, Harrison Jr / Jr.)
const nm = n => String(n).normalize('NFKD').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, '');
// NFL logos in the feed carry a number, so teams go by nickname
const NT = { Cardinals: 'ARI', Falcons: 'ATL', Ravens: 'BAL', Bills: 'BUF', Panthers: 'CAR', Bears: 'CHI', Bengals: 'CIN', Browns: 'CLE', Cowboys: 'DAL', Broncos: 'DEN', Lions: 'DET', Packers: 'GB', Texans: 'HOU', Colts: 'IND', Jaguars: 'JAX', Chiefs: 'KC', Rams: 'LA', Chargers: 'LAC', Raiders: 'LV', Dolphins: 'MIA', Vikings: 'MIN', Patriots: 'NE', Saints: 'NO', Giants: 'NYG', Jets: 'NYJ', Eagles: 'PHI', Steelers: 'PIT', Seahawks: 'SEA', '49ers': 'SF', Buccaneers: 'TB', Titans: 'TEN', Commanders: 'WAS' };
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
async function liveGames(env, L) {
  const x = await slow();
  return held(L.c + 'games', L.sc * x, 3 * 3600, async () => {
    const { data } = await plr(env, L.p + '/scores', { daysFrom: 1 });
    const now = Date.now(), up = [], g = [];
    for (const e of data || []) {
      const G = { id: String(e.id), a: L === LG.nfl ? NT[String(e.away_team).split(' ').pop()] || e.away_team : ab(e.away_team_logo_url, e.away_team), h: L === LG.nfl ? NT[String(e.home_team).split(' ').pop()] || e.home_team : ab(e.home_team_logo_url, e.home_team), t: e.commence_time };
      if (e.status === 'in_progress') g.push({ ...G, as: e.away_score, hs: e.home_score, q: e.period || null, c: e.clock || null });
      else if (e.status === 'upcoming' && Date.parse(e.commence_time) > now - 30 * 60e3 && Date.parse(e.commence_time) < now + L.up * 86400e3) up.push(G);
    }
    g.sort((a, b) => Date.parse(a.t) - Date.parse(b.t)); up.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
    return { g, next: up.slice(0, 3) };
  });
}
// last line each book had before tip; first of DraftKings, Fanatics, FanDuel, BetMGM that posted one
async function pregame(env, L, id) {
  const r = await held(L.c + 'pre-' + id, 6 * 3600, 12 * 3600, async () => {
    const { data } = await plr(env, `${L.p}/events/${id}/odds/closing`, { markets: Object.keys(L.lm).join(','), bookmakers: Object.keys(LB).join(',') });
    const out = {};
    for (const bk of Object.keys(LB)) { const b = (data.bookmakers || []).find(x => x.key === bk); if (!b) continue;
      for (const m of b.markets || []) { const k = L.lm[m.key]; if (!k || m.period || (m.line_type && m.line_type !== 'main')) continue;
        for (const o of m.outcomes || []) { if (k === 'td') { if (o.description) { const P = out[nm(o.description)] = out[nm(o.description)] || {}; if (!P.td) P.td = [0.5, LB[bk]]; } continue; }
          if (o.point == null || !o.player_id && !o.description || !/^over/i.test(o.name)) continue; const w = L === LG.nfl ? nm(o.description) : o.description; const P = out[w] = out[w] || {}; if (!P[k]) P[k] = [+o.point, LB[bk]]; } } }
    if (!Object.keys(out).length) throw new Error('no closing lines yet');
    return out;
  });
  return r.v;
}
async function liveOdds(env, L, id, x) {
  return held(L.c + 'odds-' + id, L.od * x, 3600, async () => {
    const { data, bytes } = await plr(env, `${L.p}/events/${id}/odds`, { markets: Object.keys(L.lm).join(','), bookmakers: Object.keys(LB).join(',') });
    const now = Date.now(), R = {}; let seen = 0; const used = {}, dropped = {};
    for (const b of data.bookmakers || []) { const bk = LB[b.key]; if (!bk || b.pregame_only) continue;
      for (const m of b.markets || []) { const k = L.lm[m.key]; if (!k || m.period || m.suspended_at || (m.line_type && m.line_type !== 'main')) continue;
        const u = Date.parse(m.last_update || 0);
        if (!(now - u < 150e3)) { dropped[bk] = (dropped[bk] || 0) + 1; continue; }   // not re-read in 2.5 minutes: not a live price
        if (k === 'td') { seen = Math.max(seen, u); used[bk] = (used[bk] || 0) + 1;   // yes-only market: one price per player
          for (const q of m.outcomes || []) { const w = q.description, c = price(q); if (!w || c == null || q.last_seen_at && now - Date.parse(q.last_seen_at) > 150e3) continue;
            const P = R[nm(w)] = R[nm(w)] || { n: w, pid: null, m: {} }; P.pid = P.pid || q.player_id || null; const T = P.m.td = P.m.td || { y: { l: 0.5, n: 0, o: null, u: null } }; T.y.n++; if (!T.y.o || c > T.y.o[0]) T.y.o = [c, bk]; }
          continue; }
        let o = null, un = null, pt = null, who = null, pid = null;
        for (const q of m.outcomes || []) { if (q.last_seen_at && now - Date.parse(q.last_seen_at) > 150e3) continue; if (/^over/i.test(q.name)) { o = price(q); pt = num(q.point); } else if (/^under/i.test(q.name)) { un = price(q); if (pt == null) pt = num(q.point); } who = q.description || who; pid = q.player_id || pid; }
        if (!who || pt == null) continue; seen = Math.max(seen, u); used[bk] = (used[bk] || 0) + 1;
        const key = L === LG.nfl ? nm(who) : who, P = R[key] = R[key] || { n: who, pid, m: {} }; if (!P.pid) P.pid = pid; const T = P.m[k] = P.m[k] || {}; const g = T[pt] = T[pt] || { l: pt, n: 0, o: null, u: null }; g.n++;
        if (o != null && (!g.o || o > g.o[0])) g.o = [o, bk]; if (un != null && (!g.u || un > g.u[0])) g.u = [un, bk]; } }
    for (const P of Object.values(R)) for (const k of Object.keys(P.m)) P.m[k] = Object.values(P.m[k]).sort((a, b) => b.n - a.n || a.l - b.l).slice(0, 4);
    console.log(JSON.stringify({ ev: 'live_odds', id, bytes, players: Object.keys(R).length, used, dropped }));
    return { R, seen: seen ? new Date(seen).toISOString() : null };
  });
}
async function liveGame(env, L, id) {
  const all = await liveGames(env, L), G = all.v.g.find(g => g.id === id); if (!G) return { ok: false, error: 'not_live' };
  const x = await slow();
  const [st, od, pre] = await Promise.all([
    held(L.c + 'stats-' + id, 60 * x, 3600, async () => { const { data } = await plr(env, `${L.p}/events/${id}/stats`); const P = {}; for (const s of data.stats || []) { const k = L.ls[s.stat_type]; if (!k || !s.player_name) continue; const p = P[s.player_name] = P[s.player_name] || { pid: s.player_id || null, tm: s.team_abbr }; p[k] = s.stat_value; } return P; }).catch(() => null),
    liveOdds(env, L, id, x).catch(() => null), pregame(env, L, id).catch(() => null)]);
  if (!st) return { ok: false, error: 'stats', g: G };
  const byId = {}; for (const [n, o] of Object.entries(od ? od.v.R : {})) { if (o.pid) byId[o.pid] = [n, o]; byId['n:' + n] = [n, o]; }
  if (L === LG.nfl) {   // a player with live lines and no touch yet has no row in the box score, so he comes from the odds
    const used = new Set(), O = od ? od.v.R : {}, T = {}; for (const [k, o] of Object.entries(O)) { if (o.pid) T[o.pid] = k; }
    const p = Object.entries(st.v).map(([n, s]) => { const { pid, tm, ...r } = s, k = O[nm(n)] ? nm(n) : pid && T[pid]; if (k) used.add(k); return { n, pid, tm, s: r, pre: pre && (pre[nm(n)] || (k && pre[k])) || {}, lv: k ? O[k].m : {} }; })
      .filter(q => Object.keys(q.pre).length || Object.keys(q.lv).length);
    for (const [k, o] of Object.entries(O)) if (!used.has(k)) p.push({ n: o.n, pid: o.pid, tm: null, s: {}, pre: pre && pre[k] || {}, lv: o.m });
    return { ok: true, g: G, p, pre: !!pre, stats_at: st.at, odds_at: od && od.v.seen, odds_old: !od || !!od.old, stats_old: !!st.old };
  }
  const p = Object.entries(st.v).map(([n, s]) => { const { pid, tm, ...r } = s; const m = (pid && byId[pid]) || byId['n:' + n]; return { n, pid, tm, s: r, pre: pre && (pre[n] || (m && pre[m[0]])) || {}, lv: m ? m[1].m : {} }; }).filter(q => (q.s.min || 0) > 0);
  return { ok: true, g: G, p, pre: !!pre, stats_at: st.at, odds_at: od && od.v.seen, odds_old: !od || !!od.old, stats_old: !!st.old };
}
async function quarters(env, id) {
  const L = LG.nba, all = await liveGames(env, L), G = all.v.g.find(g => g.id === id); if (!G) return { ok: false, error: 'not_live' };
  const r = await held(`live-qtr-${id}-${G.q}`, 6 * 3600, 6 * 3600, async () => {
    const { data } = await plr(env, `${L.p}/events/${id}/plays`); const P = {}, add = (pid, q, k, v) => { if (!pid || !v) return; const a = P[pid] = P[pid] || {}; const b = a[q] = a[q] || { pts: 0, reb: 0, ast: 0, tpm: 0 }; b[k] += v; };
    let mx = 0; for (const e of data.plays || []) { const q = e.period; mx = Math.max(mx, q || 0); if (e.points) { add(e.player_id, q, 'pts', e.points); if (e.type === '3pt') add(e.player_id, q, 'tpm', 1); if (e.assist_player_id) add(e.assist_player_id, q, 'ast', 1); } if (e.type === 'rebound') add(e.player_id, q, 'reb', 1); }
    const want = /half|^ht/i.test(G.q || '') ? 2 : +(/(\d)/.exec(G.q || '') || [0, 0])[1]; if (mx < want) throw new Error('plays behind the score');   // try again next time
    return { P, mx, status: data.game_status };
  });
  return { ok: true, q: G.q, ...r.v };
}
const json = (v, status = 200, extra = {}) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', ...extra } });
export default {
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
        const r = await oddsRes(env, s, ctx, '&sum=1' + (onSite && url.searchParams.get('force') === '1' ? '&force=1' : ''));
        out.sports[s] = r ? await r.json() : { ok: false };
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
    if (p === '/api/odds') {
      const r = await oddsRes(env, sport, ctx);
      return r ? new Response(r.body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } }) : json({ ok: false, sport, error: 'odds feed' });
    }
    if (p.startsWith('/api/live')) {
      const L = LG[sport]; if (!L) return json({ ok: false, error: 'nba and nfl only' }, 400);
      const id = url.searchParams.get('id') || '';
      try {
        if (p === '/api/live') { const r = await liveGames(env, L); return json({ ok: true, at: r.at, old: !!r.old, ...r.v }); }
        if (!/^\d+$/.test(id)) return json({ ok: false, error: 'id needed' }, 400);
        if (p === '/api/live/game') return json(await liveGame(env, L, id));
        if (p === '/api/live/quarters' && sport === 'nba') return json(await quarters(env, id));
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
