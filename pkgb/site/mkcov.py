# Coverage splits (2025 regular season: nflverse pbp + pbp_participation). Output cov.json. Static: 2026 coverage data is not published.
import pandas as pd, numpy as np, json, os
B=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))+'/'
w=pd.read_csv(B+'nfl/w.csv',usecols=['player_id','player_display_name']);nm=dict(zip(w.player_id,w.player_display_name))
p=pd.read_csv(B+'nfl/pbp25.csv',usecols=['game_id','play_id','season_type','pass_attempt','sack','qb_spike','two_point_attempt','passer_player_id','receiver_player_id','defteam','posteam','complete_pass','yards_gained','pass_touchdown','interception'],low_memory=False)
q=pd.read_csv(B+'nfl/part25.csv',usecols=['nflverse_game_id','play_id','defense_man_zone_type','defense_coverage_type','number_of_pass_rushers'])
p=p[(p.season_type=='REG')&((p.pass_attempt==1)|(p.sack==1))&(p.qb_spike!=1)&(p.two_point_attempt!=1)]
p=p.merge(q,left_on=['game_id','play_id'],right_on=['nflverse_game_id','play_id'],how='inner')
p=p[p.defense_man_zone_type.notna()&p.number_of_pass_rushers.notna()]
p['bz']=(p.number_of_pass_rushers>=5)
G=['man','zone','c0','c1','c2','c3','c4','c6','m2']
cm={'COVER_0':'c0','COVER_1':'c1','COVER_2':'c2','COVER_3':'c3','COVER_4':'c4','COVER_6':'c6','2_MAN':'m2'}
def flags(d):
    f={'man':d.defense_man_zone_type=='MAN_COVERAGE','zone':d.defense_man_zone_type=='ZONE_COVERAGE'}
    for k,g in cm.items(): f[g]=d.defense_coverage_type==k
    return f
# defense usage (dropbacks)
dfn={}
for t,d in p.groupby('defteam'):
    n=len(d);f=flags(d);dfn[t]={'n':n,'u':[round(float(f[g].mean()),4) for g in G],'ba':round(float(d.bz.mean()),4),'b':[(round(float(d.bz[f[g]].mean()),4) if f[g].sum()>=15 else None) for g in G],'bn':[int(f[g].sum()) for g in G]}
ln=len(p);f=flags(p);lg={'n':ln,'u':[round(float(f[g].mean()),4) for g in G],'ba':round(float(p.bz.mean()),4),'b':[round(float(p.bz[f[g]].mean()),4) for g in G]}
a=p[(p.pass_attempt==1)].copy();a['yds']=np.where(a.complete_pass==1,a.yards_gained,0)
def cnt(d):return [int(len(d)),int(d.complete_pass.sum()),int(d.yds.sum()),int(d.pass_touchdown.sum()),int(d.interception.sum())]
qb={}
for pid,d in a.dropna(subset=['passer_player_id']).groupby('passer_player_id'):
    n=nm.get(pid)
    if not n or len(d)<80:continue
    f=flags(d);qb[n]={'t':d.posteam.mode().iat[0],'s':{'all':cnt(d),**{g:cnt(d[f[g]]) for g in G}},'bs':{g:[cnt(d[f[g]&d.bz]),cnt(d[f[g]&~d.bz])] for g in G},'ba':[cnt(d[d.bz]),cnt(d[~d.bz])]}
# receivers: targets share vs coverage
r=a.dropna(subset=['receiver_player_id'])
team_tg={}
for t,d in r.groupby('posteam'):
    f=flags(d);team_tg[t]={'all':len(d),**{g:int(f[g].sum()) for g in G}}
rec={}
for pid,d in r.groupby('receiver_player_id'):
    n=nm.get(pid)
    if not n or len(d)<20:continue
    t=d.posteam.mode().iat[0];d=d[d.posteam==t];f=flags(d)
    def c2(x):return [int(len(x)),int(x.complete_pass.sum()),int(x.yds.sum()),int(x.pass_touchdown.sum())]
    rec[n]={'t':t,'s':{'all':c2(d),**{g:c2(d[f[g]]) for g in G}},'T':team_tg[t],'ba':[c2(d[d.bz]),c2(d[~d.bz])],'bs':{g:[c2(d[f[g]&d.bz]),c2(d[f[g]&~d.bz])] for g in G}}
out={'g':G,'def':dfn,'lg':lg,'qb':qb,'rec':rec,'plays':ln}
json.dump(out,open(B+'site/cov.json','w'),separators=(',',':'))
print(os.path.getsize(B+'site/cov.json'),ln,len(dfn),len(qb),len(rec));print(dfn.get('BUF'),lg)
