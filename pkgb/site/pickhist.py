# Records today's top picks and grades older ones from raw box scores. Usage: python3 pickhist.py picks.json [--force]
import pandas as pd, numpy as np, json, sys, os, datetime
R='../'
force='--force' in sys.argv
H=json.load(open('pickhist.json')) if os.path.exists('pickhist.json') else []
picks=json.load(open(sys.argv[1]))
_now=pd.Timestamp.now(tz='America/New_York')
# the nightly run (11:58 PM ET) picks for the next day; any earlier run picks for today
today=(_now.date()+datetime.timedelta(days=1 if _now.hour>=22 else 0)).isoformat()
# ---------- raw data ----------
nb=pd.read_csv(R+'nbadata/player_box_2027.csv',usecols=['season_type','game_date','athlete_display_name','team_abbreviation','opponent_team_abbreviation','minutes','points','rebounds','assists','three_point_field_goals_made','did_not_play'])
nb=nb[nb.season_type==2].copy(); nb['dnp']=(nb.did_not_play==True)|(pd.to_numeric(nb.minutes,errors='coerce').fillna(0)<=0)
nw=pd.read_csv(R+'nfl/w.csv',usecols=['player_display_name','team','opponent_team','week','season_type','passing_yards','passing_tds','completions','rushing_yards','carries','receiving_yards','receptions'])
nw=nw[nw.season_type=='REG']
ng=pd.read_csv(R+'nfl/games.csv',usecols=['season','game_type','week','away_team','home_team','away_score','home_score']); ng=ng[(ng.season==2026)&(ng.game_type=='REG')]
nh=pd.read_csv(R+'nhl/pb.csv',usecols=['player_name','team_abbrev','game_id','game_date','goals','assists','points','shots_on_goal','hits','blocked_shots','toi'],low_memory=False)
def tm(x):
    try:a,b=str(x).split(':');return int(a)+int(b)/60
    except:return 0
nh=nh[nh.toi.map(tm)>0]
oppmap={}
for gid,d in nh.groupby('game_id'):
    t=list(d.team_abbrev.unique())
    if len(t)==2: oppmap[(gid,t[0])]=t[1];oppmap[(gid,t[1])]=t[0]
nh['opp']=[oppmap.get((g,t)) for g,t in zip(nh.game_id,nh.team_abbrev)]
NBM={'pts':lambda r:r.points,'reb':lambda r:r.rebounds,'ast':lambda r:r.assists,'tpm':lambda r:r.three_point_field_goals_made,'pra':lambda r:r.points+r.rebounds+r.assists}
NFM={'py':lambda r:r.passing_yards,'ptd':lambda r:r.passing_tds,'cmp':lambda r:r.completions,'ry':lambda r:r.rushing_yards,'car':lambda r:r.carries,'rcy':lambda r:r.receiving_yards,'rec':lambda r:r.receptions,'rr':lambda r:r.rushing_yards+r.receiving_yards}
NHM={'sog':'shots_on_goal','pts':'points','g':'goals','a':'assists','hits':'hits','blk':'blocked_shots'}
def after(e):
    if e['sp']=='nba':
        d=nb[(nb.athlete_display_name==e['name'])&(~nb.dnp)];return str(d.game_date.max()) if len(d) else ''
    if e['sp']=='nfl':
        d=nw[(nw.player_display_name==e['name'])];return int(d.week.max()) if len(d) else 0
    d=nh[nh.player_name==e['name']];return str(d.game_date.max()) if len(d) else ''
def result(e):
    """returns (res, actual) ; res in W/L/P/V or None (not played yet)"""
    sp=e['sp'];a=e['after']
    if sp=='nba':
        d=nb[(nb.athlete_display_name==e['name'])&(nb.opponent_team_abbreviation==e['opp'])&(nb.game_date>str(a))].sort_values('game_date')
        if not len(d): return None,None
        r=d.iloc[0]
        if r.dnp: return 'V',None
        v=float(NBM[e['m']](r))
    elif sp=='nfl':
        g=ng[(ng.week>a)&(((ng.away_team==e['team'])&(ng.home_team==e['opp']))|((ng.home_team==e['team'])&(ng.away_team==e['opp'])))]
        g=g[g.home_score.notna()]
        if not len(g): return None,None
        wk=int(g.week.min());d=nw[(nw.player_display_name==e['name'])&(nw.week==wk)]
        if not len(d):
            # team's stats for that week not posted yet (e.g. Monday night) -> wait, don't void
            if not len(nw[(nw.team==e['team'])&(nw.week==wk)]): return None,None
            return 'V',None
        v=float(NFM[e['m']](d.iloc[0]))
    else:
        d=nh[(nh.player_name==e['name'])&(nh.opp==e['opp'])&(nh.game_date>str(a))].sort_values('game_date')
        if not len(d): return None,None
        v=float(d.iloc[0][NHM[e['m']]])
    if v==e['line']: return 'P',v
    return ('W' if (v>e['line'])==(e['side']=='Over') else 'L'),v
# ---------- grade pending ----------
n=0
for e in H:
    if e['sp']=='nfl' and e.get('res')=='V': e['res']=None
    if e.get('res') is None:
        r,v=result(e)
        if r: e['res']=r;e['act']=v;n+=1
print('graded',n)
# ---------- add today's picks ----------
add=0
for sp,o in picks.items():
    if 'err' in o or not o.get('picks'): continue
    days=o['day'] if isinstance(o['day'],list) else [o['day']]
    if not force and today not in days: continue
    d=today if not force else days[-1] if sp=='nfl' else days[0] if isinstance(days,list) else days
    # locked: once a sport has its picks for the day, later runs never change them
    have={(x['sp'],x['kind']) for x in H if x['d']==d}
    for p in o['picks']:
        if (sp,p['kind']) in have and not force: continue
        key=(sp,p['kind'],p['name'],p['m'],p['opp'],p['side'],p['line'])
        ex=[x for x in H if (x['sp'],x['kind'],x['name'],x['m'],x['opp'],x['side'],x['line'])==key and x['d']==d]
        if ex:
            ex[0]['rank']=p['rank']; continue
        e=dict(p);e['d']=d;e['after']=after(p);e['res']=None;e['act']=None;H.append(e);add+=1
print('added',add)
H.sort(key=lambda x:(x['d'],x['sp'],x['kind'],x['rank']))
json.dump(H,open('pickhist.json','w'),separators=(',',':'))
