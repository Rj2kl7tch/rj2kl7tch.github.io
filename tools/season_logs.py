# Full-season game logs for the Season boxes on rjbetzhq.com (RJ, Dec 22 2026: "fix it").
# The daily build keeps only each player's last 20 NBA / 30 NHL games in the page (projections, grades,
# sims and Find a Play read those and stay as they are). This file adds every game of the season so the
# Season hit-rate boxes count the whole season. Same source as the daily build: sportsdataverse releases.
# Output: data/seasonlogs.json, rows in the same column order as the page's own game logs.
#   nba "TEAM|Name": [min, pts, reb, ast, tpm, stl, blk, tov, 0, opp, home, "MM-DD"]
#   nhl "TEAM|Name": ["MM-DD", opp, home, g, a, pts, sog, hits, blk, toi]
import pandas as pd, json, os, sys, datetime
SDV = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download'
src = sys.argv[1] if len(sys.argv) > 1 else None
def rd(url, local):
    return pd.read_csv(local if src and os.path.exists(local) else url, low_memory=False)
out = {'ts': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'nba': {}, 'nhl': {}}
# NBA: same filters as the build (played minutes > 0), grouped by player and team like the page
p = rd(SDV + '/espn_nba_player_boxscores/player_box_2027.csv', (src or '') + '/nba_pb.csv')
p = p[p.did_not_play != True].copy(); p['min'] = pd.to_numeric(p.minutes, errors='coerce'); p = p[p['min'] > 0]
ST = ['points', 'rebounds', 'assists', 'three_point_field_goals_made', 'steals', 'blocks', 'turnovers']
for (name, team), d in p.groupby(['athlete_display_name', 'team_abbreviation']):
    if len(d) < 4 or d['min'].mean() < 12: continue
    d = d.sort_values('game_date')
    out['nba'][team + '|' + name] = [[round(float(r['min']), 1)] + [float(r[c]) for c in ST] + [0, r.opponent_team_abbreviation, 1 if r.home_away == 'home' else 0, str(r.game_date)[5:10]] for _, r in d.iterrows()]
# NHL: skaters, same names and opponent logic as the build
h = rd(SDV + '/nhl_player_boxscores/player_box_2027.csv', (src or '') + '/nhl_pb.csv')
h = h[h.position.isin(['C', 'L', 'R', 'D'])].copy()
def mins(x):
    try: a, b = str(x).split(':'); return int(a) + int(b) / 60
    except Exception: return 0
h['toi_m'] = h.toi.map(mins); h = h[h.toi_m > 0]
gm = h.groupby('game_id').team_abbrev.unique(); opp = {}
for gid, t in gm.items():
    if len(t) == 2: opp[(gid, t[0])] = t[1]; opp[(gid, t[1])] = t[0]
h['opp'] = [opp.get((g, t)) for g, t in zip(h.game_id, h.team_abbrev)]
h = h.dropna(subset=['opp']).sort_values(['game_date', 'game_id'])
for pid, d in h.groupby('player_id'):
    if len(d) < 8 or d.toi_m.mean() < 11: continue
    last = d.iloc[-1]
    out['nhl'][str(last.team_abbrev) + '|' + str(last.player_name)] = [[str(r.game_date)[5:10], r.opp, 1 if r.home_away == 'home' else 0, int(r.goals), int(r.assists), int(r.points), int(r.shots_on_goal), int(r.hits), int(r.blocked_shots), round(r.toi_m, 1)] for r in d.itertuples()]
os.makedirs('data', exist_ok=True)
json.dump(out, open('data/seasonlogs.json', 'w'), separators=(',', ':'))
print('season logs: nba', len(out['nba']), 'nhl', len(out['nhl']), 'bytes', os.path.getsize('data/seasonlogs.json'))
