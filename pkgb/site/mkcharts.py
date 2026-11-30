# Player chart data for the beta profiles: NBA zone chart + assist map (ESPN pbp via sportsdataverse), NFL passing grid (nflverse pbp).
# usage: python3 mkcharts.py <nba pbp csv> <nfl pbp csv> <out json>
import sys, json, pandas as pd, numpy as np
nb_csv, nf_csv, out = sys.argv[1:4]
O = {'nba': {}, 'nfl': {}}
NB = pd.read_csv(nb_csv, low_memory=False, usecols=['shooting_play','scoring_play','points_attempted','athlete_name_1','athlete_name_2','coordinate_x_raw','coordinate_y_raw','game_date'])
NB = NB[(NB.shooting_play == True) & (NB.points_attempted >= 2)].copy()
NB['x'] = NB.coordinate_x_raw - 25; NB['y'] = NB.coordinate_y_raw; NB = NB[(NB.y <= 41) & (NB.y >= -5)]
NB['d'] = np.hypot(NB.x, NB.y); NB['made'] = NB.scoring_play == True; NB['three'] = NB.points_attempted == 3
def zone(x, y, d, three):
    if d < 4: return 'rim'
    if not three: return 'paint' if d < 14 else 'mid'
    if y < 9 and abs(x) >= 21: return 'cl' if x < 0 else 'cr'
    return 'ab3'
NB['z'] = [zone(*r) for r in zip(NB.x, NB.y, NB.d, NB.three)]
lg = NB.assign(z2=NB.z.replace({'cl': 'c3', 'cr': 'c3'})).groupby('z2').made.mean().round(4).to_dict()
O['nba']['lg'] = lg; O['nba']['thru'] = str(NB.game_date.max())[:10]
Z = {}
for (n, z), g in NB.groupby(['athlete_name_1', 'z']):
    Z.setdefault(n, {})[z] = [int(g.made.sum()), int(len(g))]
O['nba']['zones'] = {n: v for n, v in Z.items() if sum(a for _, a in v.values()) >= 25}
A = NB[NB.made & NB.athlete_name_2.notna()]
AS = {}
for n, g in A.groupby('athlete_name_2'):
    if len(g) < 15: continue
    pts = [[int(round(x)), int(round(y)), int(t)] for x, y, t in zip(g.x, g.y, g.three)]
    top = g.athlete_name_1.value_counts().head(5)
    AS[n] = {'p': pts, 'top': [[k, int(v)] for k, v in top.items()], 'mates': int(g.athlete_name_1.nunique())}
O['nba']['ast'] = AS
NF = pd.read_csv(nf_csv, low_memory=False, usecols=['passer_player_name','air_yards','pass_location','complete_pass','yards_gained','week','season_type','pass_attempt','sack','touchdown','interception'])
NF = NF[(NF.pass_attempt == 1) & (NF.sack != 1) & (NF.season_type == 'REG') & NF.pass_location.notna() & NF.air_yards.notna()].copy()
NF['band'] = pd.cut(NF.air_yards, [-99, 0, 9, 19, 99], labels=['b', 's', 'm', 'd']).astype(str)
O['nfl']['thru'] = int(NF.week.max())
O['nfl']['lg'] = {f'{b}|{l}': round(float(v), 4) for (b, l), v in NF.groupby(['band', 'pass_location']).complete_pass.mean().items()}
P = {}
for n, q in NF.groupby('passer_player_name'):
    if len(q) < 60: continue
    g = {f'{b}|{l}': [int(x.complete_pass.sum()), int(len(x)), int(x.yards_gained.sum())] for (b, l), x in q.groupby(['band', 'pass_location'])}
    P[n] = {'g': g, 'cmp': round(float(q.complete_pass.mean()), 4), 'ypa': round(float(q.yards_gained.mean()), 2), 'deep': round(float((q.air_yards >= 20).mean()), 4), 'td': int(q.touchdown.sum()), 'int': int(q.interception.sum())}
O['nfl']['pass'] = P
json.dump(O, open(out, 'w'), separators=(',', ':'))
import os; print(os.path.getsize(out), 'bytes', len(O['nba']['zones']), 'zone players', len(AS), 'assist players', len(P), 'QBs')
