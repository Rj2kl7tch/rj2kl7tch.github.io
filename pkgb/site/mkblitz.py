# NFL blitz splits, 2026 season to date: nflverse pbp + FTN charting (n_pass_rushers). Output blitz.json (blitz = 5+ pass rushers).
import pandas as pd, numpy as np, json, os
B=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))+'/'
w=pd.read_csv(B+'nfl/w.csv',usecols=['player_id','player_display_name']);nm=dict(zip(w.player_id,w.player_display_name))
f=pd.read_csv(B+'nfl/ftn26.csv',usecols=['nflverse_game_id','nflverse_play_id','n_pass_rushers'])
p=pd.read_csv(B+'nfl/pbp_play_by_play_2026.csv',usecols=['game_id','play_id','week','season_type','pass_attempt','sack','qb_spike','two_point_attempt','defteam','posteam','passer_player_id','receiver_player_id','complete_pass','yards_gained','pass_touchdown','interception'],low_memory=False)
p=p[(p.season_type=='REG')&((p.pass_attempt==1)|(p.sack==1))&(p.qb_spike!=1)&(p.two_point_attempt!=1)]
p=p.merge(f,left_on=['game_id','play_id'],right_on=['nflverse_game_id','nflverse_play_id'],how='inner')
p=p[p.n_pass_rushers>=3].copy();p['bz']=p.n_pass_rushers>=5
p['att']=(p.pass_attempt==1).astype(int);p['cmp']=(p.complete_pass==1).astype(int);p['yds']=np.where(p.cmp==1,p.yards_gained,0);p['sk']=(p.sack==1).astype(int)
def cnt(d):return [int(len(d)),int(d.att.sum()),int(d.cmp.sum()),int(d.yds.sum()),int(d.pass_touchdown.sum()),int(d.interception.sum()),int(d.sk.sum())]
dfn={}
for t,d in p.groupby('defteam'):dfn[t]={'b':cnt(d[d.bz]),'n':cnt(d[~d.bz])}
lg={'b':cnt(p[p.bz]),'n':cnt(p[~p.bz])}
qb={}
for pid,d in p.dropna(subset=['passer_player_id']).groupby('passer_player_id'):
    n=nm.get(pid)
    if not n or d.att.sum()<60:continue
    qb[n]={'t':d.posteam.mode().iat[0],'b':cnt(d[d.bz]),'n':cnt(d[~d.bz])}
a=p[p.att==1].dropna(subset=['receiver_player_id'])
def c2(x):return [int(len(x)),int(x.cmp.sum()),int(x.yds.sum()),int(x.pass_touchdown.sum())]
tt={t:[int(d.bz.sum()),int((~d.bz).sum())] for t,d in a.groupby('posteam')}
rec={}
for pid,d in a.groupby('receiver_player_id'):
    n=nm.get(pid)
    if not n or len(d)<15:continue
    t=d.posteam.mode().iat[0];d=d[d.posteam==t]
    rec[n]={'t':t,'b':c2(d[d.bz]),'n':c2(d[~d.bz]),'T':tt[t]}
wk=int(pd.read_csv(B+'nfl/pbp_play_by_play_2026.csv',usecols=['week','season_type'])['week'].max())
json.dump({'wk':wk,'plays':int(len(p)),'def':dfn,'lg':lg,'qb':qb,'rec':rec},open(B+'site/blitz.json','w'),separators=(',',':'))
print('blitz',os.path.getsize(B+'site/blitz.json'),len(p),len(dfn),len(qb),len(rec),lg['b'][0]/(lg['b'][0]+lg['n'][0]))
