import pandas as pd,json,numpy as np
p=pd.read_csv('pb.csv',low_memory=False);s=pd.read_csv('sch.csv',low_memory=False)
p=p[p.position.isin(['C','L','R','D'])].copy()
def mins(x):
    try:a,b=str(x).split(':');return int(a)+int(b)/60
    except:return 0
p['toi_m']=p.toi.map(mins)
p=p[p.toi_m>0]
gm=p.groupby('game_id').team_abbrev.unique()
opp={}
for gid,t in gm.items():
    if len(t)==2:opp[(gid,t[0])]=t[1];opp[(gid,t[1])]=t[0]
p['opp']=[opp.get((g,t)) for g,t in zip(p.game_id,p.team_abbrev)]
p=p.dropna(subset=['opp']).sort_values(['game_date','game_id'])
ST=['goals','assists','points','shots_on_goal','hits','blocked_shots','toi_m','pim','power_play_goals','plus_minus']
# team allowed (stat produced by opponents' skaters) per game
tg=p.groupby(['game_id','opp'])[ST].sum().reset_index()
al=tg.groupby('opp')[ST].mean();gp=tg.groupby('opp').size()
pf=p.groupby(['game_id','team_abbrev'])[ST].sum().reset_index().groupby('team_abbrev')[ST].mean()
K={'g':'goals','a':'assists','pts':'points','sog':'shots_on_goal','hits':'hits','blk':'blocked_shots'}
teams={};league={k:round(float(al[v].mean()),3) for k,v in K.items()}
for t in al.index:
    teams[t]={'gp':int(gp[t]),'al':{k:round(float(al.loc[t,v]),3) for k,v in K.items()},'pf':{k:round(float(pf.loc[t,v]),3) for k,v in K.items()},
      'rk':{k:int(al[v].rank(method='min')[t]) for k,v in K.items()}}
players=[]
for (pid),d in p.groupby('player_id'):
    if len(d)<8 or d.toi_m.mean()<11:continue
    last=d.iloc[-1]
    logs=[[r.game_date[5:],r.opp,1 if r.home_away=='home' else 0,int(r.goals),int(r.assists),int(r.points),int(r.shots_on_goal),int(r.hits),int(r.blocked_shots),round(r.toi_m,1),int(r.pim),int(r.power_play_goals),int(r.plus_minus)] for r in d.tail(30).itertuples()]
    players.append({'n':last.player_name,'t':last.team_abbrev,'pos':last.position,'toi':round(float(d.toi_m.mean()),1),'logs':logs,'gpn':len(d)})
fut=s[(s.game_state=='FUT')&(pd.to_datetime(s.game_time,utc=True)>pd.Timestamp.now(tz='UTC'))].sort_values(['game_date','game_time'])
d0=fut.game_date.iloc[0]
def et(z):
    t=pd.Timestamp(z).tz_convert('America/New_York');return t.strftime('%-I:%M %p')
games=[{'away':r.away_team_abbr,'home':r.home_team_abbr,'time':et(r.game_time)} for r in fut[fut.game_date==d0].itertuples()]
teamset={g['away'] for g in games}|{g['home'] for g in games}
players=[x for x in players if x['t'] in teamset]
out={'asof':p.game_date.max(),'day':d0,'games':games,'teams':teams,'league':league,'players':players,'cols':['d','opp','home','g','a','pts','sog','hits','blk','toi','pim','ppg','pm']}
json.dump(out,open('nhldata.json','w'),separators=(',',':'))
print(len(players),len(games),d0,out['asof']);import os;print(os.path.getsize('nhldata.json')//1024,'KB')
