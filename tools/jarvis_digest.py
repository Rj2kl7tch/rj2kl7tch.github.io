"""Builds jarvis.html: a plain-text digest of tonight's props from the site's own data,
so Jarvis (in RJ HQ) can read the same numbers the site shows. Run from the repo root."""
import json, re, statistics, html, datetime
D = 'data/'
load = lambda f: json.load(open(D + f))
odds, sim = load('oddsdata.json'), load('simdata.json')
try: nhl = load('nhldata.json')
except Exception: nhl = None

NBA = {'Atlanta Hawks':'ATL','Boston Celtics':'BOS','Brooklyn Nets':'BKN','Charlotte Hornets':'CHA','Chicago Bulls':'CHI','Cleveland Cavaliers':'CLE',
 'Dallas Mavericks':'DAL','Denver Nuggets':'DEN','Detroit Pistons':'DET','Golden State Warriors':'GS','Houston Rockets':'HOU','Indiana Pacers':'IND',
 'LA Clippers':'LAC','Los Angeles Clippers':'LAC','Los Angeles Lakers':'LAL','Memphis Grizzlies':'MEM','Miami Heat':'MIA','Milwaukee Bucks':'MIL',
 'Minnesota Timberwolves':'MIN','New Orleans Pelicans':'NO','New York Knicks':'NY','Oklahoma City Thunder':'OKC','Orlando Magic':'ORL',
 'Philadelphia 76ers':'PHI','Phoenix Suns':'PHX','Portland Trail Blazers':'POR','Sacramento Kings':'SAC','San Antonio Spurs':'SA',
 'Toronto Raptors':'TOR','Utah Jazz':'UTAH','Washington Wizards':'WSH'}
MK = {'pts':['pts'],'reb':['reb'],'ast':['ast'],'tpm':['tpm'],'pra':['pts','reb','ast']}
LABEL = {'pts':'PTS','reb':'REB','ast':'AST','tpm':'3PM','pra':'PRA','g':'GOALS','a':'ASSISTS'}
IDX = {'pts':1,'reb':2,'ast':3,'tpm':4,'stl':5,'blk':6,'tov':7}
norm = lambda s: re.sub(r'\b(jr|sr|ii|iii|iv)\b', '', re.sub(r'[^a-z ]', '', s.lower())).split()
key = lambda s: ' '.join(norm(s))
fmt = lambda v: ('+' if v and v > 0 else '') + str(v) if v is not None else 'n/a'
inrange = lambda v: v is not None and -200 <= v <= 137

def game_line(sport, a, h, amap):
    for g in odds['g'].get(sport, []):
        if amap(g['a']) == a and amap(g['h']) == h:
            tot = g.get('tot', {}).get('o'); sp = g.get('sp', {}).get('h')
            s = []
            if tot: s.append(f"total {tot[0]}")
            if sp: s.append(f"{h} spread {sp[0]:+g}")
            return ', '.join(s) or 'no total posted'
    return 'no total posted'

lines, out_nba, out_nhl = [], [], []
# ---------- NBA ----------
games = {}
for g in sim['games']:
    games[g['away']] = (g['home'], '@', g['tip'], g['away'], g['home']); games[g['home']] = (g['away'], 'vs', g['tip'], g['away'], g['home'])
players = {key(p['n']): p for p in sim['players'] if p['t'] in games}
for k, pr in odds['p'].get('nba', {}).items():
    name, mk = k.split('|')
    P = players.get(key(name))
    if not P or mk not in MK: continue
    opp, at, tip, a, h = games[P['t']]
    O = sim['teams'].get(opp, {})
    L = P['logs'][-10:]
    vals = [sum(l[IDX[s]] for s in MK[mk]) for l in L]
    if len(vals) < 5: continue
    line = pr['l']; med = statistics.median(vals); avg = sum(vals) / len(vals)
    ov = sum(v > line for v in vals); un = sum(v < line for v in vals)
    l5o = sum(v > line for v in vals[-5:]); l5u = sum(v < line for v in vals[-5:])
    mins = [l[0] for l in P['logs'][-5:]]; lowmin = min(mins); mpg = P.get('mp', 0)
    rks = [O.get('rk', {}).get(s) for s in MK[mk] if O.get('rk', {}).get(s)]
    rk = round(sum(rks) / len(rks)) if rks else None
    prk = [O.get('prk', {}).get(P['pos'], {}).get(s) for s in MK[mk]]
    prk = [x for x in prk if x]; prk = round(sum(prk) / len(prk)) if prk else None
    minok = mpg and lowmin >= .75 * mpg
    co = [rk is not None and rk >= 21, ov >= 7, med > line, bool(minok)]
    cu = [rk is not None and rk <= 10, un >= 7, med < line, bool(minok)]
    so, su = sum(co), sum(cu)
    side, sc, price = ('OVER', so, pr.get('o')) if so >= su else ('UNDER', su, pr.get('u'))
    star = ' ★' if sc == 4 and inrange(price) else ''
    out_nba.append((sc + (0.5 if star else 0), f"NBA · {P['n']} ({P['t']} {at} {opp}, {tip}) · {LABEL[mk]} {line} · over {fmt(pr.get('o'))} {pr.get('ob','')} / under {fmt(pr.get('u'))} {pr.get('ub','')} · L10 avg {avg:.1f}, median {med:g}, over {ov}/10, under {un}/10 (L5 over {l5o}/5) · min L5 low {lowmin:.0f} vs avg {mpg:.0f} · {opp} defense vs {LABEL[mk]} rank {rk}/30 overall, {prk}/30 vs {P['pos']} (30 = softest) · usage {P.get('usg','?')}% · {game_line('nba', a, h, lambda n: NBA.get(n, n))} · best side {side} passes {sc}/4 data checks{star}"))

# ---------- NHL ----------
if nhl:
    ng = {}
    for g in nhl['games']:
        ng[g['away']] = (g['home'], '@', g['time']); ng[g['home']] = (g['away'], 'vs', g['time'])
    cols = nhl['cols']; ci = {c: i for i, c in enumerate(cols)}
    byname = {}
    for p in nhl['players']:
        if p['t'] in ng: byname[p['n'].lower().replace(' ', '')] = p
    for k, pr in odds['p'].get('nhl', {}).items():
        name, mk = k.split('|')
        parts = norm(name)
        if len(parts) < 2 or mk not in ('g', 'a', 'pts'): continue
        P = byname.get((parts[0][0] + '.' + ''.join(parts[1:])).lower())
        if not P: continue
        L = P['logs'][-10:]
        if len(L) < 5: continue
        vals = [l[ci[mk]] for l in L]; line = pr['l']
        ov = sum(v > line for v in vals); un = sum(v < line for v in vals)
        opp, at, tm = ng[P['t']]
        toi = [l[ci['toi']] for l in L]
        if max(ov, un) < 6: continue
        out_nhl.append((max(ov, un), f"NHL · {P['n']} ({P['t']} {at} {opp}, {tm}) · {LABEL.get(mk, mk.upper())} {line} · over {fmt(pr.get('o'))} {pr.get('ob','')} / under {fmt(pr.get('u'))} {pr.get('ub','')} · L10 over {ov}/10, under {un}/10 · TOI L10 avg {sum(toi)/len(toi):.1f}"))

now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
head = [f"RJ2KLTCH site digest for Jarvis. Built {now}. Odds snapshot {odds.get('ts')}. NBA slate {sim.get('day')} (stats through {sim.get('lastgame') or sim.get('asof')}). NHL slate {nhl.get('day') if nhl else 'n/a'}.",
        "Data checks for NBA: matchup (over needs opponent rank 21+, under needs 10 or lower), hit rate 7/10+, median past the line, minutes (lowest of last 5 at least 75% of average). ★ = passes all 4 and the price is between -200 and +137. Role, supporting cast and game script still need a human look.",
        "NBA games: " + '; '.join(f"{g['away']} @ {g['home']} {g['tip']}" for g in sim['games']),
        ("NHL games: " + '; '.join(f"{g['away']} @ {g['home']} {g['time']}" for g in nhl['games'])) if nhl else '']
def page(fn, title, hd, rows):
    doc = "<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='robots' content='noindex'><title>" + title + "</title></head><body><h1>" + title + "</h1>" + \
          ''.join(f"<p>{html.escape(h)}</p>" for h in hd if h) + "<ul>" + ''.join(f"<li>{html.escape(b)}</li>" for b in rows) + "</ul></body></html>"
    open(fn, 'w').write(doc); return len(doc)//1024
a = page('jarvis-nba.html', 'Jarvis NBA digest', head[:3], [x[1] for x in sorted(out_nba, key=lambda x: -x[0])])
b = page('jarvis-nhl.html', 'Jarvis NHL digest', [head[0], head[3]], [x[1] for x in sorted(out_nhl, key=lambda x: -x[0])])
print(f"jarvis-nba.html {len(out_nba)} props {a} KB, jarvis-nhl.html {len(out_nhl)} props {b} KB")
