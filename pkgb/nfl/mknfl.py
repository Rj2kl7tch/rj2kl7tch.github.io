import pandas as pd, json, numpy as np
w=pd.read_csv('w.csv'); g=pd.read_csv('games.csv'); g=g[(g.season==2026)&(g.game_type=='REG')]
w=w[w.season_type=='REG'].copy()
w['position']=w['position'].replace({'FB':'RB','HB':'RB'})
w=w[w.position.isin(['QB','RB','WR','TE'])]
for c in ['passing_yards','passing_tds','passing_interceptions','completions','attempts','carries','rushing_yards','rushing_tds','receptions','targets','receiving_yards','receiving_tds','target_share']:
    w[c]=w[c].fillna(0)
played=g[g.home_score.notna()]
lastwk=int(played.week.max())
# upcoming = games without scores in the next week with unplayed games
up=g[g.home_score.isna()]
nextwk=int(up.week.min())
up=up[up.week==nextwk]
games=[]
for _,r in up.sort_values(['gameday','gametime']).iterrows():
    games.append(dict(away=r.away_team,home=r.home_team,day=r.gameday,time=r.gametime,spread=None if pd.isna(r.spread_line) else float(r.spread_line),total=None if pd.isna(r.total_line) else float(r.total_line)))
# team points
tp={}
for _,r in played.iterrows():
    for t,o,f,a in ((r.away_team,r.home_team,r.away_score,r.home_score),(r.home_team,r.away_team,r.home_score,r.away_score)):
        d=tp.setdefault(t,{'f':[],'a':[]});d['f'].append(float(f));d['a'].append(float(a))
teams={}
for t,d in tp.items():
    teams[t]={'gp':len(d['f']),'pf':float(np.mean(d['f'])),'pa':float(np.mean(d['a'])),'pf5':float(np.mean(d['f'][-5:])),'pa5':float(np.mean(d['a'][-5:]))}
# allowed by position group per game
def allowed():
    out={}
    keys={'py':('QB','passing_yards'),'ptd':('QB','passing_tds'),'cmp':('QB','completions'),'ry':('RB','rushing_yards'),'rcy_wr':('WR','receiving_yards'),'rcy_te':('TE','receiving_yards'),'rcy_rb':('RB','receiving_yards'),'rec_wr':('WR','receptions'),'rec_te':('TE','receptions'),'rec_rb':('RB','receptions'),'qry':('QB','rushing_yards')}
    for k,(pos,col) in keys.items():
        s=w[w.position==pos].groupby(['opponent_team','week'])[col].sum().reset_index()
        m=s.groupby('opponent_team')[col].mean()
        out[k]=m.to_dict()
    return out
al=allowed()
lg={k:float(np.mean(list(v.values()))) for k,v in al.items()}
rk={}
for k,v in al.items():
    items=sorted(v.items(),key=lambda x:x[1])  # lowest allowed = toughest = rank 1
    for i,(t,_) in enumerate(items): rk.setdefault(t,{})[k]=i+1
for t in teams:
    teams[t]['al']={k:round(al[k].get(t,lg[k]),2) for k in al}
    teams[t]['rk']={k:rk.get(t,{}).get(k,16) for k in al}
# pbp extras
pb=pd.read_csv('pbp_play_by_play_2026.csv',low_memory=False,usecols=['game_id','week','posteam','defteam','yardline_100','play_type','pass_attempt','rush_attempt','sack','qb_scramble','receiver_player_id','rusher_player_id','season_type','two_point_attempt','qb_kneel','qb_spike'])
pb=pb[(pb.season_type=='REG')&(pb.two_point_attempt!=1)]
pr=pb[(pb.pass_attempt==1)]; ru=pb[(pb.rush_attempt==1)&(pb.qb_kneel!=1)]
rzt=pr[pr.yardline_100<=20].groupby(['receiver_player_id','week']).size().to_dict()
rzc=ru[ru.yardline_100<=20].groupby(['rusher_player_id','week']).size().to_dict()
gzt=pr[pr.yardline_100<=5].groupby(['receiver_player_id','week']).size().to_dict()
gzc=ru[ru.yardline_100<=5].groupby(['rusher_player_id','week']).size().to_dict()
tpass=pr.groupby(['posteam','week']).size().to_dict()
trush=ru.groupby(['posteam','week']).size().to_dict()
trzt=pr[pr.yardline_100<=20].groupby(['posteam','week']).size().to_dict()
trzc=ru[ru.yardline_100<=20].groupby(['posteam','week']).size().to_dict()
for t in teams:
    wk=sorted({k[1] for k in tpass if k[0]==t})
    teams[t]['pass']=[tpass.get((t,x),0) for x in wk]
    teams[t]['rush']=[trush.get((t,x),0) for x in wk]
    teams[t]['rzt']=sum(trzt.get((t,x),0) for x in wk); teams[t]['rzc']=sum(trzc.get((t,x),0) for x in wk)
# players
slate={x['away'] for x in games}|{x['home'] for x in games}
gid=played.set_index('game_id')
players=[]
# latest roster: current team and status (drops IR/cut/retired and stale pre-trade team entries)
import os
RT={}
if os.path.exists('rw.csv'):
    _r=pd.read_csv('rw.csv',usecols=['gsis_id','team','week','status','game_type'],low_memory=False)
    _r=_r[_r.game_type=='REG'].sort_values('week').groupby('gsis_id').tail(1)
    RT={x.gsis_id:(x.team,x.status) for x in _r.itertuples()}
for (pid,name,pos,team),d in w.groupby(['player_id','player_display_name','position','team']):
    if team not in slate: continue
    if pid in RT and (RT[pid][0]!=team or RT[pid][1] in ('RES','CUT','RET','EXE')): continue
    d=d.sort_values('week')
    if len(d)<3: continue
    att=d.attempts.sum();car=d.carries.sum();tg=d.targets.sum()
    if pos=='QB' and att<80: continue
    if pos=='RB' and car+tg<35: continue
    if pos in('WR','TE') and tg<20: continue
    if pos=='QB' and att/len(d)<12: continue
    logs=[]
    for _,r in d.iterrows():
        gm=gid.loc[r.game_id] if r.game_id in gid.index else None
        home=1 if gm is not None and gm.home_team==team else 0
        pid_=pid;wk_=int(r.week)
        logs.append([int(r.week),r.opponent_team,home,float(r.passing_yards),float(r.passing_tds),float(r.completions),float(r.attempts),float(r.passing_interceptions),float(r.rushing_yards),float(r.carries),float(r.rushing_tds),float(r.receptions),float(r.receiving_yards),float(r.targets),float(r.receiving_tds),round(float(r.target_share),3),rzt.get((pid,wk_),0),rzc.get((pid,wk_),0),gzt.get((pid,wk_),0)+gzc.get((pid,wk_),0),round(float(r.air_yards_share) if pd.notna(r.air_yards_share) else 0,3),tpass.get((team,wk_),0),trush.get((team,wk_),0)])
    players.append(dict(n=name,t=team,pos=pos,gp=len(d),logs=logs))
out=dict(asof=f'Week {lastwk}',week=nextwk,games=games,teams=teams,lg=lg,players=players,
  cols=['wk','opp','home','py','ptd','cmp','att','int','ry','car','rtd','rec','rcy','tgt','rectd','tshare','rzt','rzc','gl','ays','tpass','trush'])
json.dump(out,open('nfldata.json','w'),separators=(',',':'))
print(len(players),len(games),nextwk,lastwk,len(json.dumps(out))//1024,'KB')
print(games[:2]); print({p['t'] for p in players}-slate)
