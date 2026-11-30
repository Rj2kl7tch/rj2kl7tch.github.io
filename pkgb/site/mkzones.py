import pandas as pd, numpy as np, json, math
B='../'
out={}

# ---------------- NFL ----------------
w=pd.read_csv(B+'nfl/w.csv',usecols=['player_id','player_display_name'])
nm=dict(zip(w.player_id,w.player_display_name))
p=pd.read_csv(B+'nfl/pbp_play_by_play_2026.csv',low_memory=False,usecols=['game_id','play_id','week','pass_attempt','sack','qb_spike','two_point_attempt','pass_location','air_yards','passer_player_id','receiver_player_id','posteam','defteam','complete_pass','yards_gained','season_type','pass_touchdown','interception'])
q=p[(p.season_type=='REG')&(p.pass_attempt==1)&(p.sack==0)&(p.qb_spike!=1)&(p.two_point_attempt!=1)].copy()
p=q.dropna(subset=['pass_location','air_yards'])
row=np.select([p.air_yards>=20,p.air_yards>=10,p.air_yards>=0],[0,1,2],3)
col=p.pass_location.map({'left':0,'middle':1,'right':2})
p=p.assign(z=row*3+col).dropna(subset=['z']); p['z']=p.z.astype(int)
p['yds']=np.where(p.complete_pass==1,p.yards_gained,0)
def agg(g,key,N=None):
    r={}
    for k,d in g.groupby(key):
        n=nm.get(k)
        if not n: continue
        if N:
            wk=sorted(d.week.unique())[-N:]; d=d[d.week.isin(wk)]
        a=[0]*12;c=[0]*12;y=[0]*12
        for z,dd in d.groupby('z'):
            a[z]=int(len(dd));c[z]=int(dd.complete_pass.sum());y[z]=int(dd.yds.sum())
        if n in r:
            for i in range(12): r[n][0][i]+=a[i];r[n][1][i]+=c[i];r[n][2][i]+=y[i]
        else: r[n]=[a,c,y]
    return r
def win(g,key): return {'a':agg(g,key),'l10':agg(g,key,10),'l5':agg(g,key,5)}
def inv(W):
    o={}
    for k,d in W.items():
        for n,v in d.items(): o.setdefault(n,{})[k]=v
    return o
passing=inv(win(p,'passer_player_id'))
receiving=inv(win(p.dropna(subset=['receiver_player_id']),'receiver_player_id'))
# defense: yards per attempt allowed per zone, shrunk to league avg, rank 32 = softest
la=[0]*12;ly=[0]*12
for z,d in p.groupby('z'): la[z]=len(d);ly[z]=d.yds.sum()
lg=[ly[i]/max(1,la[i]) for i in range(12)]
dfn={};K=15
for t,d in p.groupby('defteam'):
    a=[0]*12;y=[0]*12
    for z,dd in d.groupby('z'): a[z]=len(dd);y[z]=int(dd.yds.sum())
    dfn[t]={'a':a,'v':[round((y[i]+K*lg[i])/(a[i]+K),2) for i in range(12)]}
n=len(dfn)
for z in range(12):
    order=sorted(dfn,key=lambda t:dfn[t]['v'][z])   # lowest ypa = toughest -> rank 1
    for i,t in enumerate(order): dfn[t].setdefault('rk',[0]*12)[z]=i+1

# situations (FTN charting): blitz / play action splits
f=pd.read_csv(B+'nfl/ftn26.csv',usecols=['nflverse_game_id','nflverse_play_id','is_play_action','n_blitzers'])
f['is_play_action']=f.is_play_action.astype(str).str.upper()=='TRUE'
q=q.merge(f,left_on=['game_id','play_id'],right_on=['nflverse_game_id','nflverse_play_id'],how='left')
q=q.dropna(subset=['n_blitzers'])
q['bl']=q.n_blitzers>=1; q['pa']=q.is_play_action.astype(bool)
q['yds']=np.where(q.complete_pass==1,q.yards_gained,0)
SK=['bl','nb','pa','np']
def sflags(d): return [d.bl,~d.bl,d.pa,~d.pa]
def sagg(g,key):
    r={}
    for k,d in g.groupby(key):
        n=nm.get(k)
        if not n: continue
        row=[]
        for m in sflags(d):
            dd=d[m];row.append([int(len(dd)),int(dd.complete_pass.sum()),int(dd.yds.sum())])
        if n in r: r[n]=[[x+y for x,y in zip(a,b)] for a,b in zip(r[n],row)]
        else: r[n]=row
    return r
psit=sagg(q,'passer_player_id'); rsit=sagg(q.dropna(subset=['receiver_player_id']),'receiver_player_id')
lgy=q.yds.sum()/len(q)
dsit={}
for t,d in q.groupby('defteam'):
    row=[]
    for m in sflags(d):
        dd=d[m]; row.append([int(len(dd)),int(dd.yds.sum())])
    dsit[t]=row
def shr(a): return (a[1]+15*lgy)/(a[0]+15)
for j in range(4):
    order=sorted(dsit,key=lambda t:shr(dsit[t][j]))
    for i,t in enumerate(order): dsit[t][j]=dsit[t][j]+[i+1]
D2={}
for t,d in dsit.items():
    D2[t]={'s':d,'br':round(d[0][0]/max(1,d[0][0]+d[1][0]),3),'pr':round(d[2][0]/max(1,d[2][0]+d[3][0]),3)}
for key,rk in (('br','brk'),('pr','prk')):
    for i,t in enumerate(sorted(D2,key=lambda t:-D2[t][key])): D2[t][rk]=i+1
dsit=D2

out['nfl']={'pass':passing,'rec':receiving,'def':dfn,'n':n,'psit':psit,'rsit':rsit,'dsit':dsit}

# ---------------- NBA ----------------
d=pd.read_csv(B+'nbadata/pbp_2027.csv',low_memory=False,usecols=['shooting_play','scoring_play','score_value','points_attempted','athlete_id_1','athlete_id_2','athlete_id_3','athlete_name_1','athlete_name_2','athlete_name_3','text','type_text','team_id','home_team_id','home_team_abbrev','away_team_abbrev','game_id','game_date','coordinate_x_raw','coordinate_y_raw','season_type'])
d=d[d.season_type==2]
# games played per player (appears anywhere in a game)
gp={}
for c in ['athlete_name_1','athlete_name_2','athlete_name_3']:
    for (nme,gid) in d[[c,'game_id']].dropna().drop_duplicates().itertuples(index=False): gp.setdefault(nme,set()).add(gid)
s=d[(d.shooting_play==True)&(~d.type_text.str.contains('Free Throw',na=False))&(d.points_attempted.isin([2,3]))&(d.coordinate_x_raw>=0)&(d.coordinate_x_raw<=50)].copy()
X=s.coordinate_x_raw-25.0; Y=s.coordinate_y_raw.astype(float)
dist=np.hypot(X,Y)
three=s.points_attempted==3
z=np.where(three,
   np.where((X.abs()>=21)&(Y<=9.2),np.where(X<0,5,6),np.where(X<-8,7,np.where(X>8,9,8))),
   np.where(dist<=4,0,np.where((X.abs()<=8)&(Y<=13.75),1,np.where(X<-8,2,np.where(X>8,4,3)))))
s['z']=z.astype(int)
s['made']=s.scoring_play.astype(bool)
s['pts']=np.where(s.made,s.points_attempted,0)
s['def']=np.where(s.team_id==s.home_team_id,s.away_team_abbrev,s.home_team_abbrev)
# game order per player
dt=d[['game_id','game_date']].drop_duplicates().set_index('game_id').game_date.to_dict()
def lastN(nme,N):
    g=sorted(gp.get(nme,()),key=lambda x:(dt.get(x,''),x))
    return set(g[-N:]) if N else None
def zagg(df,nme,N):
    ids=lastN(nme,N)
    if ids is not None: df=df[df.game_id.isin(ids)]
    fa=[0]*10;fm=[0]*10
    for zz,dd in df.groupby('z'): fa[zz]=len(dd);fm[zz]=int(dd.made.sum())
    return [len(ids) if ids is not None else len(gp.get(nme,())),fa,fm]
shots={};ast={}
for nme,g in s.groupby('athlete_name_1'):
    shots[nme]={'a':zagg(g,nme,None),'l10':zagg(g,nme,10),'l5':zagg(g,nme,5)}
a=s[s.made&s.text.str.contains('assists',na=False)&s.athlete_name_2.notna()]
for nme,g in a.groupby('athlete_name_2'):
    ast[nme]={k:zagg(g,nme,N)[:2] for k,N in (('a',None),('l10',10),('l5',5))}
lga=[0]*10;lgp=[0]*10
for zz,dd in s.groupby('z'): lga[zz]=len(dd);lgp[zz]=int(dd.pts.sum())
lgv=[lgp[i]/max(1,lga[i]) for i in range(10)]
ndef={};K=40
for t,g in s.groupby('def'):
    fa=[0]*10;pt=[0]*10
    for zz,dd in g.groupby('z'): fa[zz]=len(dd);pt[zz]=int(dd.pts.sum())
    ndef[t]={'a':fa,'v':[round((pt[i]+K*lgv[i])/(fa[i]+K),3) for i in range(10)]}
for zz in range(10):
    order=sorted(ndef,key=lambda t:ndef[t]['v'][zz])
    for i,t in enumerate(order): ndef[t].setdefault('rk',[0]*10)[zz]=i+1
out['nba']={'shots':shots,'ast':ast,'def':ndef,'n':len(ndef)}
json.dump(out,open(B+'site/zones.json','w'),separators=(',',':'))
import os;print(os.path.getsize(B+'site/zones.json'),len(passing),len(receiving),len(shots),len(ast),sorted(ndef))
print(passing.get('Baker Mayfield'),shots.get('Jalen Brunson'))
