# Daily milestone watch -> milestones.json
# career = career_base.json (through last season, built by mkcareer.py) + this season's box scores
import pandas as pd, numpy as np, json, datetime, math
R='../'
B=json.load(open('career_base.json'))
now=pd.Timestamp.now(tz='America/New_York')
today=now.date().isoformat()
def nxt(v,step,first=None):
    """next round number above v for this step"""
    t=(math.floor(v/step)+1)*step
    if first and t<first: t=first
    return t
def big(t,steps):
    """how notable a mark is: higher = rounder"""
    for i,s in enumerate(sorted(steps,reverse=True)):
        if t%s==0: return len(steps)-i
    return 0
out={'asof':today,'nba':[],'nfl':[],'nhl':[]}
def add(sp,row,kind,lab,cur,target,pg,games_left=None,extra=None):
    rem=target-cur
    if rem<=0 or pg<=0: return
    g=rem/pg
    e={'sp':sp,'kind':kind,'lab':lab,'cur':round(cur,1) if isinstance(cur,float) else int(cur),'target':int(target),'rem':round(rem,1) if isinstance(rem,float) else int(rem),'pg':round(pg,1),'g':round(g,1),**row}
    if games_left is not None: e['gl']=int(games_left);e['pace']=round(cur+pg*games_left,0)
    if extra: e.update(extra)
    out[sp].append(e)

# ---------------- NBA ----------------
nb=pd.read_csv(R+'nbadata/player_box_2027.csv',low_memory=False)
nb=nb[nb.season_type==2].copy()
nb['mp']=pd.to_numeric(nb.minutes,errors='coerce').fillna(0)
play=nb[(nb.did_not_play!=True)&(nb.mp>0)]
sch=pd.read_csv(R+'nbadata/nba_schedule_2027.csv',low_memory=False)
sch['t']=pd.to_datetime(sch.date,utc=True)
fut=sch[(sch.t>pd.Timestamp.now(tz='UTC')-pd.Timedelta(hours=3))&(sch.status_type_completed!=True)].sort_values('t')
def nbnext(t):
    f=fut[(fut.home_abbreviation==t)|(fut.away_abbreviation==t)]
    if not len(f): return None
    r=f.iloc[0];h=r.home_abbreviation==t
    return {'opp':r.away_abbreviation if h else r.home_abbreviation,'home':bool(h),'when':r.t.tz_convert('America/New_York').strftime('%a %b %-d, %-I:%M %p ET'),'nd':r.t.tz_convert('America/New_York').date().isoformat()}
NB={'points':('pts','points',[1000,5000,10000]),'rebounds':('reb','rebounds',[500,1000,5000]),'assists':('ast','assists',[500,1000,5000]),'three_point_field_goals_made':('tpm','3-pointers',[100,500,1000]),'steals':('stl','steals',[100,500,1000]),'blocks':('blk','blocks',[100,500,1000])}
last=play.sort_values('game_date').groupby('athlete_id').tail(1).set_index('athlete_id')
for aid,d in play.groupby('athlete_id'):
    if len(d)<3: continue
    L=last.loc[aid];t=L.team_abbreviation
    # only players who played in their team's most recent game
    tg=play[play.team_abbreviation==t].game_date.max()
    if d.game_date.max()<tg: continue
    base=B['nba'].get(str(int(aid)),{})
    row={'name':L.athlete_display_name,'team':t,'pos':str(L.athlete_position_abbreviation),'id':str(int(aid)),'next':nbnext(t)}
    l10=d.sort_values('game_date').tail(10)
    for k,(c,lab,steps) in NB.items():
        sv=float(pd.to_numeric(d[k],errors='coerce').fillna(0).sum());pg=float(pd.to_numeric(l10[k],errors='coerce').fillna(0).mean())
        car=base.get(c,0)+sv
        step=min(steps);tgt=nxt(car,step)
        if car<step*0.5: continue
        add('nba',row,'career',f'career {lab}',car,tgt,pg,extra={'rk':big(tgt,steps)})
    gp=base.get('gp',0)+len(d)
    for gstep in (100,):
        tgt=nxt(gp,gstep)
        if gp>=300 and tgt-gp<=3: add('nba',row,'career','career games',gp,tgt,1.0,extra={'rk':big(tgt,[100,500,1000])})

# ---------------- NFL ----------------
w=pd.read_csv(R+'nfl/w.csv',low_memory=False);w=w[w.season_type=='REG']
gm=pd.read_csv(R+'nfl/games.csv',low_memory=False);gm=gm[(gm.season==2026)&(gm.game_type=='REG')]
played=gm[gm.result.notna()]
tgp={t:int(((played.home_team==t)|(played.away_team==t)).sum()) for t in set(gm.home_team)|set(gm.away_team)}
upc=gm[gm.result.isna()].copy();upc['kt']=pd.to_datetime(upc.gameday+' '+upc.gametime.fillna('13:00'))
upc=upc.sort_values('kt')
def nfnext(t):
    f=upc[(upc.home_team==t)|(upc.away_team==t)]
    if not len(f): return None
    r=f.iloc[0];h=r.home_team==t;dt=r.kt
    return {'opp':r.away_team if h else r.home_team,'home':bool(h),'when':dt.strftime('%a %b %-d, %-I:%M %p ET'),'nd':dt.date().isoformat(),'wk':int(r.week)}
NF={'receptions':('rec','catches',[100,500,1000]),'receiving_yards':('rcy','receiving yards',[1000,5000,10000]),'rushing_yards':('ry','rushing yards',[1000,5000,10000]),'passing_yards':('py','passing yards',[5000,10000,25000]),'passing_tds':('ptd','passing TDs',[25,100,250]),'receiving_tds':('rctd','receiving TDs',[25,50,100]),'rushing_tds':('rtd','rushing TDs',[25,50,100])}
SEAS={'receiving_yards':(1000,'receiving yards'),'rushing_yards':(1000,'rushing yards'),'passing_yards':(4000,'passing yards'),'receptions':(100,'catches'),'passing_tds':(30,'passing TDs')}
lastw=int(w.week.max())
for pid,d in w.groupby('player_id'):
    if len(d)<3: continue
    d=d.sort_values('week');L=d.iloc[-1];t=L.team
    if pd.isna(t): continue
    # active: played in one of his team's last 2 games
    tw=sorted(w[w.team==t].week.unique())[-2:]
    if not (d.week.isin(tw)).any(): continue
    nx=nfnext(t)
    if nx is None: continue
    left=17-tgp.get(t,0)
    row={'name':L.player_display_name,'team':t,'pos':str(L.position),'id':pid,'next':nx}
    base=B['nfl'].get(pid,{})
    l6=d.tail(6)
    for k,(c,lab,steps) in NF.items():
        sv=float(d[k].fillna(0).sum());pg=float(l6[k].fillna(0).mean())
        if pg<=0: continue
        car=base.get(c,0)+sv;step=min(steps)
        if car<step*0.6: continue
        tgt=nxt(car,step)
        add('nfl',row,'career',f'career {lab}',car,tgt,pg,extra={'rk':big(tgt,steps)})
    for k,(tgt,lab) in SEAS.items():
        sv=float(d[k].fillna(0).sum());pg=float(d[k].fillna(0).mean())
        if sv<tgt*0.35 or sv>=tgt: continue
        # only if he's on pace or close (within 15%) to get there
        if sv+pg*left<tgt*0.85: continue
        add('nfl',row,'season',f'{lab} this season',sv,tgt,float(l6[k].fillna(0).mean()) or pg,games_left=left,extra={'rk':3})

# ---------------- NHL ----------------
nh=pd.read_csv(R+'nhl/pb.csv',low_memory=False)
nh=nh[nh.game_id.astype(str).str[4:6]=='02']
def tm(x):
    try:a,b=str(x).split(':');return int(a)+int(b)/60
    except:return 0
nh=nh[nh.toi.map(tm)>0]
hs=pd.read_csv(R+'nhl/sch.csv',low_memory=False);hs['t']=pd.to_datetime(hs.game_time,utc=True)
hf=hs[(hs.game_state=='FUT')&(hs.t>pd.Timestamp.now(tz='UTC')-pd.Timedelta(hours=3))].sort_values('t')
def nhnext(t):
    f=hf[(hf.home_team_abbr==t)|(hf.away_team_abbr==t)]
    if not len(f): return None
    r=f.iloc[0];h=r.home_team_abbr==t
    return {'opp':r.away_team_abbr if h else r.home_team_abbr,'home':bool(h),'when':r.t.tz_convert('America/New_York').strftime('%a %b %-d, %-I:%M %p ET'),'nd':r.t.tz_convert('America/New_York').date().isoformat()}
NH={'goals':('g','goals',[50,100,500]),'assists':('a','assists',[100,500,1000]),'points':('pts','points',[100,500,1000])}
for pid,d in nh.groupby('player_id'):
    if len(d)<5: continue
    d=d.sort_values('game_date');L=d.iloc[-1];t=L.team_abbrev
    if d.game_date.max()<nh[nh.team_abbrev==t].game_date.max(): continue
    base=B['nhl'].get(str(int(pid)),{})
    if base.get('pre'): continue   # career started before our data (2010-11): totals would be wrong
    row={'name':L.player_name,'team':t,'pos':str(L.position),'id':str(int(pid)),'next':nhnext(t)}
    l15=d.tail(15)
    for k,(c,lab,steps) in NH.items():
        sv=float(d[k].fillna(0).sum());pg=float(l15[k].fillna(0).mean())
        car=base.get(c,0)+sv;step=min(steps)
        if car<step*0.8: continue
        tgt=nxt(car,step)
        add('nhl',row,'career',f'career {lab}',car,tgt,pg,extra={'rk':big(tgt,steps)})
    gp=base.get('gp',0)+len(d);tgt=nxt(gp,100)
    if gp>=400 and tgt-gp<=5: add('nhl',row,'career','career games',gp,tgt,1.0,extra={'rk':big(tgt,[100,500,1000])})



# NBA defense vs position ranks for every team (1 = allows the least), from this season's box scores
try:
    pp=play.copy();pp['pg']=pp.athlete_position_abbreviation.astype(str).map(lambda x:'C' if 'C' in x else 'G' if 'G' in x else 'F')
    gm=pp[['game_id','team_abbreviation']].drop_duplicates();opp=gm.merge(gm,on='game_id');opp=opp[opp.team_abbreviation_x!=opp.team_abbreviation_y].rename(columns={'team_abbreviation_x':'team_abbreviation','team_abbreviation_y':'dteam'})
    pp=pp.merge(opp,on=['game_id','team_abbreviation'])
    dv={}
    for k,c in {'points':'pts','rebounds':'reb','assists':'ast','three_point_field_goals_made':'tpm','steals':'stl','blocks':'blk'}.items():
        pp[c]=pd.to_numeric(pp[k],errors='coerce').fillna(0)
        a=pp.groupby(['dteam','pg','game_id'])[c].sum().groupby(['dteam','pg']).mean().reset_index()
        for g,x in a.groupby('pg'):
            x=x.assign(r=x[c].rank(method='min').astype(int))
            for r in x.itertuples(): dv.setdefault(r.dteam,{}).setdefault(g,{})[c]=int(r.r)
    out['nbadvp']=dv
except Exception as ex: print('nba dvp skipped',ex)

# ---------------- NFL contract incentives (curated list in incentives.json) ----------------
try:
    IC=json.load(open('incentives.json'))
    LAB={'rec':'catches','rcy':'receiving yards','rctd':'receiving TDs','sacks':'sacks','scrim':'scrimmage yards','kpts':'kicking points','fgpct':'FG %'}
    def sv(d,k):
        f=lambda c:pd.to_numeric(d[c],errors='coerce').fillna(0) if c in d else 0
        if k=='rec':return f('receptions')
        if k=='rcy':return f('receiving_yards')
        if k=='rctd':return f('receiving_tds')
        if k=='sacks':return f('def_sacks')
        if k=='scrim':return f('rushing_yards')+f('receiving_yards')
        if k=='kpts':return f('fg_made')*3+f('pat_made')
    inc=[]
    for it in IC['list']:
        d=w[w.player_display_name==it['n']].sort_values('week')
        if not len(d):continue
        L=d.iloc[-1];t=L.team;left=17-tgp.get(t,0)
        tw=sorted(w[w.team==t].week.unique())[-2:];active=bool(d.week.isin(tw).any())
        if it['s']=='fgpct':
            mk=float(pd.to_numeric(d.fg_made,errors='coerce').fillna(0).sum());at=float(pd.to_numeric(d.fg_att,errors='coerce').fillna(0).sum())
            cur=round(mk/at*100,1) if at else 0;pg=None;pace=None;extra={'fgm':int(mk),'fga':int(at)}
        else:
            v=sv(d,it['s']);cur=float(v.sum());pg=round(float(v.tail(6).mean()),2);pace=round(cur+pg*left);extra={}
        tiers=[{'at':a,'amt':m,'hit':cur>=a} for a,m in it['tiers']]
        nx=next((x for x in tiers if not x['hit']),None)
        e={'name':it['n'],'team':t,'pos':str(L.position),'stat':LAB[it['s']],'s':it['s'],'cur':round(cur,1),'pg':pg,'gl':int(left),'pace':pace,'tiers':tiers,
           'rem':round(nx['at']-cur,1) if nx else 0,'g':round((nx['at']-cur)/pg,1) if nx and pg else None,'active':active,'src':IC['src'][it['src']],'x':it.get('x',''),'next':nfnext(t),**extra}
        inc.append(e)
    inc.sort(key=lambda e:(not e['active'],e['g'] if e['g'] is not None else 99))
    out['inc']=inc;print('incentives',len(inc))
except Exception as ex:
    print('incentives skipped',ex)

# keep what's close: career marks within ~6 games at his current pace, season marks on pace
for sp in ('nba','nfl','nhl'):
    L=[e for e in out[sp] if (e['kind']=='season') or e['g']<=6]
    L=[e for e in L if e.get('next')]
    L.sort(key=lambda e:(e['g'],-e['rk']))
    out[sp]=L[:150]
    print(sp,len(L))
json.dump(out,open('milestones.json','w'),separators=(',',':'))
