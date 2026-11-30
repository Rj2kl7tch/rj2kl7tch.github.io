import pandas as pd, numpy as np, json
N='../nbadata/'
p=pd.read_csv(N+'player_box_2027.csv'); t=pd.read_csv(N+'team_box_2027.csv'); s=pd.read_csv(N+'nba_schedule_2027.csv')
p=p[p.did_not_play!=True].copy(); p['min']=pd.to_numeric(p.minutes,errors='coerce'); p=p[p['min']>0]
p['pos']=p.athlete_position_abbreviation.fillna('F')
s['_t']=pd.to_datetime(s.start_date,utc=True); s['_et']=s._t.dt.tz_convert('America/New_York')
_now=pd.Timestamp.now(tz='UTC'); _up=s[s._t>_now].sort_values('_t')
_d0=_up._et.iloc[0].date() if len(_up) else s._et.iloc[-1].date()
st=s[s._et.dt.date==_d0].sort_values('_t')
TIP={'00:00':'7:00 PM','00:30':'7:30 PM','01:00':'8:00 PM','02:30':'9:30 PM','03:00':'10:00 PM'}
games=[dict(away=r.away_abbreviation,home=r.home_abbreviation,tip=r._et.strftime('%-I:%M %p')) for _,r in st.iterrows()]
teams_in=sorted({g['away'] for g in games}|{g['home'] for g in games})
STATS={'pts':'points','reb':'rebounds','ast':'assists','tpm':'three_point_field_goals_made','stl':'steals','blk':'blocks','tov':'turnovers'}
t=t.sort_values('game_date'); t['poss']=t.field_goals_attempted+0.44*t.free_throws_attempted-t.offensive_rebounds+t.turnovers
# opponent-allowed per game: from the opponent rows
t_idx=t.set_index(['game_id','team_abbreviation'])
rows=[]
for _,r in t.iterrows():
    rows.append(r)
allteams=sorted(t.team_abbreviation.unique())
lg={}
TEAM={}
def last(df,n): return df.tail(n)
league_pts=t.team_score.mean(); league_poss=t.poss.mean()
pa_all={k:p.groupby(['game_id','opponent_team_abbreviation'])[c].sum().reset_index() for k,c in STATS.items()}
for k in STATS: lg[k]=float(pa_all[k][STATS[k]].mean())
pos_all={}
for k,c in STATS.items():
    g=p.groupby(['game_id','opponent_team_abbreviation','pos'])[c].sum().reset_index()
    pos_all[k]=g
lgpos={k:{ps:float(pos_all[k][pos_all[k].pos==ps][STATS[k]].mean()) for ps in 'GFC'} for k in STATS}
for tm in allteams:
    d=t[t.team_abbreviation==tm]; l10=d.tail(10); sea=d
    o=l10.team_score.mean(); df=l10.opponent_team_score.mean()
    pace=l10.poss.mean()
    # opp-possessions for pace: use game poss avg of both teams
    TEAM[tm]=dict(gp=int(len(d)),off=round(float(o),1),dfn=round(float(df),1),offS=round(float(sea.team_score.mean()),1),dfnS=round(float(sea.opponent_team_score.mean()),1),pace=round(float(pace),1),
       last=d.game_date.max(),
       allowed={k:round(float(pa_all[k][pa_all[k].opponent_team_abbreviation==tm].tail(10)[STATS[k]].mean()),2) for k in STATS},
       pos={ps:{k:round(float(pos_all[k][(pos_all[k].opponent_team_abbreviation==tm)&(pos_all[k].pos==ps)][STATS[k]].mean()),2) for k in STATS} for ps in 'GFC'})
RK={}
for k in STATS:
    al={tm:TEAM[tm]['allowed'][k] for tm in TEAM}
    r=pd.Series(al).rank(method='min')
    for tm in TEAM: TEAM[tm].setdefault('rk',{})[k]=int(r[tm])
    for ps in 'GFC':
        pr=pd.Series({tm:TEAM[tm]['pos'][ps][k] for tm in TEAM}).rank(method='min')
        for tm in TEAM: TEAM[tm].setdefault('prk',{}).setdefault(ps,{})[k]=int(pr[tm])
for nm,key,asc in (('dfnRk','dfn',True),('paceRk','pace',False),('offRk','off',False)):
    r=pd.Series({tm:TEAM[tm][key] for tm in TEAM}).rank(method='min',ascending=asc)
    for tm in TEAM: TEAM[tm][nm]=int(r[tm])
# team stat for usage
tg=t.set_index(['game_id','team_abbreviation'])
PL=[]
for (name,team),d in p.groupby(['athlete_display_name','team_abbreviation']):
    if team not in teams_in or len(d)<4: continue
    d=d.sort_values('game_date')
    if d.game_date.max()<str((pd.to_datetime(p.game_date).max()-pd.Timedelta(days=9)).date()): continue
    if d['min'].mean()<12: continue
    ug=[]
    for _,r in d.iterrows():
        tr=tg.loc[(r.game_id,team)]
        tu=tr.field_goals_attempted+0.44*tr.free_throws_attempted+tr.turnovers
        pu=r.field_goals_attempted+0.44*r.free_throws_attempted+r.turnovers
        ug.append(100*pu*(240/5)/(max(r['min'],1)*tu))
    d=d.assign(usg=ug)
    lastg=d.tail(20)
    logs=[[round(float(r['min']),1)]+[float(r[c]) for c in STATS.values()]+[round(float(r.usg),1),r.opponent_team_abbreviation,1 if r.home_away=='home' else 0,r.game_date[5:10] if isinstance(r.game_date,str) else str(r.game_date)[5:10]] for _,r in lastg.iterrows()]
    PL.append(dict(n=name,t=team,pos=d.pos.mode()[0],gp=int(len(d)),mp=round(float(d['min'].mean()),1),usg=round(float(d.usg.mean()),1),
        sea={k:round(float(d[c].mean()),2) for k,c in STATS.items()},l10={k:round(float(d.tail(10)[c].mean()),2) for k,c in STATS.items()},l5={k:round(float(d.tail(5)[c].mean()),2) for k,c in STATS.items()},
        mp10=round(float(d.tail(10)['min'].mean()),1),mp5=round(float(d.tail(5)['min'].mean()),1),
        home=team in {g['home'] for g in games},logs=logs,lastd=d.game_date.max()))
PL.sort(key=lambda x:(x['t'],-x['mp']))

for P in PL: pass
# ---- context: with/without splits, opportunity proxies, missed-last-game
tgames=t.groupby('team_abbreviation').game_id.apply(list).to_dict()
tlast={tm:t[t.team_abbreviation==tm].sort_values('game_date').game_id.iloc[-1] for tm in teams_in}
played={}
for (name,team),d in p.groupby(['athlete_display_name','team_abbreviation']): played[(name,team)]=d
STK=['points','rebounds','assists','three_point_field_goals_made','minutes']
def means(df):
    return dict(g=int(len(df)),min=round(float(df['min'].mean()),1),pts=round(float(df.points.mean()),1),reb=round(float(df.rebounds.mean()),1),ast=round(float(df.assists.mean()),1),tpm=round(float(df.three_point_field_goals_made.mean()),1),usg=round(float(df.usg.mean()),1))
for P in PL:
    dd=played[(P['n'],P['t'])]; P['ml']=1 if (P['gp']>=5 and tlast[P['t']] not in set(dd.game_id)) else 0
byname={(x['n'],x['t']):x for x in PL}
for P in PL:
    d=played[(P['n'],P['t'])].sort_values('game_date').copy()
    ug=[];av=[];ao=[]
    for _,r in d.iterrows():
        tr=tg.loc[(r.game_id,P['t'])];orow=tg.loc[(r.game_id,r.opponent_team_abbreviation)]
        tu=tr.field_goals_attempted+0.44*tr.free_throws_attempted+tr.turnovers
        pu=r.field_goals_attempted+0.44*r.free_throws_attempted+r.turnovers
        ug.append(100*pu*48/(max(r['min'],1)*tu))
        sh=r['min']/48
        av.append(((tr.field_goals_attempted-tr.field_goals_made)+(orow.field_goals_attempted-orow.field_goals_made))*sh)
        ao.append((tr.field_goals_made-r.field_goals_made)*sh)
    d['usg']=ug;d['av']=av;d['ao']=ao
    ks=list(STATS.keys())
    lg_=[]
    for _,r in d.tail(20).iterrows():
        o=r.opponent_team_abbreviation
        rk=[TEAM[o]['rk'][k] if o in TEAM else 15 for k in ks]
        dv=[TEAM[o]['prk'][P['pos']][k] if o in TEAM else 15 for k in ks]
        lg_.append([round(float(r['min']),1)]+[float(r[c]) for c in STATS.values()]+[round(float(r.usg),1),o,1 if r.home_away=='home' else 0,str(r.game_date)[5:10],float(r.field_goals_attempted),float(r.three_point_field_goals_attempted),round(float(r.ao),1),round(float(r.av),1),rk,dv])
    P['logs']=lg_
    P['rebAvail']=round(float(np.mean(av)),1);P['rebPct']=round(float(d.rebounds.sum()/max(sum(av),1)*100),1)
    P['astOpp']=round(float(np.mean(ao)),1);P['astPct']=round(float(d.assists.sum()/max(sum(ao),1)*100),1)
    P['rebAvail10']=round(float(np.mean(av[-10:])),1);P['astOpp10']=round(float(np.mean(ao[-10:])),1)
    pg=set(d.game_id);sp=[]
    for T in PL:
        if T['t']!=P['t'] or T['n']==P['n'] or T['mp']<15: continue
        tp=set(played[(T['n'],T['t'])].game_id)
        wo=d[~d.game_id.isin(tp)];w=d[d.game_id.isin(tp)]
        if len(wo)>=2 and len(w)>=2:
            sp.append(dict(n=T['n'],mp=T['mp'],ml=T['ml'],w=means(w),wo=means(wo)))
    sp.sort(key=lambda x:-x['mp']*(1 if x['wo']['g']>=2 else 0)); P['sp']=sp[:5]

out=dict(day=str(_d0),games=games,teams={k:v for k,v in TEAM.items() if k in teams_in},players=PL,league=dict(pts=round(float(league_pts),1),poss=round(float(league_poss),1),allowed={k:round(v,2) for k,v in lg.items()},pos=lgpos),asof='Nov 18',lastgame=str(p.game_date.max()))
json.dump(out,open('simdata.json','w'),separators=(',',':'),default=float)
print(len(PL),len(teams_in),round(len(open('simdata.json').read())/1e3),'KB')
