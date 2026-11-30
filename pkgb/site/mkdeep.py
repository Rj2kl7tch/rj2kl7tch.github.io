# NFL deep data, 2026 season to date: snaps, depth charts, QB pressure, receiver/rusher extras, defender coverage, game info.
import pandas as pd, numpy as np, json, os, re
B=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))+'/nfl/'
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__)))+'/deep.json'
def nn(s):return re.sub(r'(jr|sr|ii|iii|iv)$','',re.sub(r'[^a-z ]','',str(s).lower())).strip()
FIX={'LA':'LA','LAR':'LA'}
rd=lambda f,**k:pd.read_csv(B+f,low_memory=False,**k)
# ---- snaps (offense) and defense snaps for position lookup
sn=rd('snaps.csv');sn=sn[sn.game_type=='REG']
wkmax=int(sn.week.max())
off=sn[sn.offense_snaps>0]
snaps={}
for (t,p),d in off.groupby(['team','player']):
    d=d.sort_values('week');pos=d.position.iloc[-1]
    if pos not in('QB','RB','WR','TE','FB'):continue
    L=d.tail(4)
    if d.week.max()<wkmax-2:continue
    snaps.setdefault(t,[]).append({'n':p,'pos':'RB' if pos=='FB' else pos,'w':[int(x) for x in L.week],'s':[round(float(x)*100) for x in L.offense_pct],'av':round(float(d.offense_pct.mean())*100),'g':int(len(d))})
for t in snaps:snaps[t].sort(key=lambda x:-x['av'])
posof={(r.team,nn(r.player)):r.position for r in sn[sn.defense_snaps>0].itertuples()}
# ---- depth chart (latest snapshot per team)
dc=rd('depth.csv',usecols=['dt','team','player_name','pos_grp','pos_abb','pos_slot','pos_rank'])
dc=dc.dropna(subset=['player_name']);dc=dc[dc.dt==dc.dt.max()];dc=dc[dc.pos_grp.str.contains('WR',na=False)&dc.pos_abb.isin(['QB','RB','WR','TE'])]
depth={}
for t,d in dc.groupby('team'):
    d=d.drop_duplicates(['pos_abb','pos_slot','pos_rank','player_name']).sort_values(['pos_abb','pos_slot','pos_rank'])
    depth[t]=[[r.pos_abb,int(r.pos_slot),int(r.pos_rank),r.player_name] for r in d.itertuples()]
# ---- QB pressure
pp=rd('pf_pass.csv');pp=pp[pp.game_type=='REG']
pp=pp[pp.times_pressured_pct.fillna(0)>0].copy();pp['db']=pp.times_pressured/pp.times_pressured_pct
pp['att']=np.where(pp.passing_bad_throw_pct>0,pp.passing_bad_throws/pp.passing_bad_throw_pct.replace(0,np.nan),np.nan)
qbp={}
for (t,n),d in pp.groupby(['team','pfr_player_name']):
    db=d.db.sum()
    if db<60:continue
    qbp[n]={'t':t,'g':int(len(d)),'db':round(float(db)),'pr':round(float(d.times_pressured.sum()/db*100),1),'bl':round(float(d.times_blitzed.sum()/db*100),1),'hu':int(d.times_hurried.sum()),'hit':int(d.times_hit.sum()),'sk':int(d.times_sacked.sum()),'dr':int(d.passing_drops.sum()),'bad':round(float(d.passing_bad_throws.sum()/max(d.att.sum(),1)*100),1)}
# ---- receivers / rushers
w=rd('w.csv',usecols=['player_display_name','team','week','targets','receptions','receiving_yards','carries','season_type']);w=w[w.season_type=='REG'];w['k']=w.player_display_name.map(nn)
rc=rd('pf_rec.csv');rc=rc[rc.game_type=='REG'].copy();rc['k']=rc.pfr_player_name.map(nn)
rc=rc.merge(w[['k','team','week','targets']],on=['k','team','week'],how='left')
rec={}
for (t,n),d in rc.groupby(['team','pfr_player_name']):
    tg=d.targets.fillna(0).sum()
    if tg<20:continue
    ww=d.targets.fillna(0);rr=d.receiving_rat.fillna(0)
    rec[n]={'t':t,'tg':int(tg),'dr':int(d.receiving_drop.sum()),'drp':round(float(d.receiving_drop.sum()/tg*100),1),'bt':int(d.receiving_broken_tackles.sum()),'rat':round(float((rr*ww).sum()/ww.sum()),1) if ww.sum()>0 else None}
ru=rd('pf_rush.csv');ru=ru[ru.game_type=='REG']
rush={}
for (t,n),d in ru.groupby(['team','pfr_player_name']):
    c=d.carries.sum()
    if c<30:continue
    rush[n]={'t':t,'c':int(c),'ybc':round(float(d.rushing_yards_before_contact.sum()/c),1),'yac':round(float(d.rushing_yards_after_contact.sum()/c),1),'bt':int(d.rushing_broken_tackles.sum())}
# ---- defenders / secondaries
df=rd('pf_def.csv');df=df[df.game_type=='REG']
def rating(a,c,y,td,i):
    if a<=0:return None
    f=lambda v:max(0,min(2.375,v));return round((f((c/a-.3)*5)+f((y/a-3)*.25)+f(td/a*20)+f(2.375-i/a*25))/6*100,1)
secs={};dfp={}
for t,d in df.groupby('team'):
    a=d.def_targets.sum();secs[t]={'tg':int(a),'cmp':int(d.def_completions_allowed.sum()),'yds':int(d.def_yards_allowed.sum()),'td':int(d.def_receiving_td_allowed.sum()),'int':int(d.def_ints.sum()),'sk':round(float(d.def_sacks.sum()),1),'pr':int(d.def_pressures.sum()),'ypt':round(float(d.def_yards_allowed.sum()/a),2) if a else None,'rt':rating(a,d.def_completions_allowed.sum(),d.def_yards_allowed.sum(),d.def_receiving_td_allowed.sum(),d.def_ints.sum())}
    L=[]
    for n,x in d.groupby('pfr_player_name'):
        tg=x.def_targets.sum()
        if tg<15:continue
        pos=posof.get((t,nn(n)),'')
        L.append({'n':n,'pos':pos,'tg':int(tg),'cmp':int(x.def_completions_allowed.sum()),'yds':int(x.def_yards_allowed.sum()),'td':int(x.def_receiving_td_allowed.sum()),'int':int(x.def_ints.sum()),'ypt':round(float(x.def_yards_allowed.sum()/tg),1),'rt':rating(tg,x.def_completions_allowed.sum(),x.def_yards_allowed.sum(),x.def_receiving_td_allowed.sum(),x.def_ints.sum()),'adot':round(float((x.def_adot*x.def_targets).sum()/tg),1),'pr':int(x.def_pressures.sum()),'mt':int(x.def_missed_tackles.sum())})
    L.sort(key=lambda z:-z['tg']);dfp[t]=L[:8]
lg=df;la=lg.def_targets.sum()
league={'ypt':round(float(lg.def_yards_allowed.sum()/la),2),'cmp':round(float(lg.def_completions_allowed.sum()/la*100),1)}
# ---- game info
g=pd.read_csv(B+'games.csv');g=g[(g.season==2026)]
info={}
for r in g.itertuples():
    info[f'{r.away_team}@{r.home_team}']={'wk':int(r.week),'day':r.gameday,'time':r.gametime,'ar':None if pd.isna(r.away_rest) else int(r.away_rest),'hr':None if pd.isna(r.home_rest) else int(r.home_rest),'roof':None if pd.isna(r.roof) else r.roof,'surf':None if pd.isna(r.surface) else r.surface,'stad':None if pd.isna(r.stadium) else r.stadium,'ref':None if pd.isna(r.referee) else r.referee,'sp':None if pd.isna(r.spread_line) else float(r.spread_line),'tot':None if pd.isna(r.total_line) else float(r.total_line),'aco':None if pd.isna(r.away_coach) else r.away_coach,'hco':None if pd.isna(r.home_coach) else r.home_coach,'div':bool(r.div_game) if not pd.isna(r.div_game) else False,'aml':None if pd.isna(r.away_moneyline) else int(r.away_moneyline),'hml':None if pd.isna(r.home_moneyline) else int(r.home_moneyline)}

# ---- referee tendencies (all games since 1999, window splits)
g_=pd.read_csv(f'{ROOT}/games.csv') if 'ROOT' in globals() else pd.read_csv('../nfl/games.csv')
g_=g_[g_.game_type.isin(['REG','WC','DIV','CON','SB'])&g_.home_score.notna()&g_.referee.notna()&g_.total_line.notna()&g_.spread_line.notna()].copy()
g_['tot']=g_.home_score+g_.away_score;g_['mg']=g_.home_score-g_.away_score
def rstat(x):
    n=len(x)
    if n==0:return None
    ov=int((x.tot>x.total_line).sum());un=int((x.tot<x.total_line).sum())
    hc=int((x.mg>x.spread_line).sum());ac=int((x.mg<x.spread_line).sum())
    fav=x[x.spread_line!=0];fc=int((((fav.spread_line>0)&(fav.mg>fav.spread_line))|((fav.spread_line<0)&(fav.mg<fav.spread_line))).sum())
    fl=int((((fav.spread_line>0)&(fav.mg<fav.spread_line))|((fav.spread_line<0)&(fav.mg>fav.spread_line))).sum())
    return {'g':n,'ov':ov,'un':un,'hc':hc,'ac':ac,'fc':fc,'fl':fl,'tot':round(float(x.tot.mean()),1),'ln':round(float(x.total_line.mean()),1),'hw':round(float((x.mg>0).mean()*100),1),'mg':round(float(x.mg.mean()),1),'ot':int((x.overtime==1).sum())}
WIN={'all':0,'r5':2022,'cur':2026}
refs={'lg':{k:rstat(g_[g_.season>=y]) for k,y in WIN.items()},'r':{}}
for r,x in g_.groupby('referee'):
    if x.season.max()<2023:continue
    d={k:rstat(x[x.season>=y]) for k,y in WIN.items()}
    d['first']=int(x.season.min())
    d['ssn']={int(se):round(float((y.tot>y.total_line).sum()/ (len(y)-int((y.tot==y.total_line).sum()) or 1)*100),0) for se,y in x[x.season>=2021].groupby('season')}
    refs['r'][r]=d
import os
if os.path.exists('ref_manual.json'):
    for k,v in json.load(open('ref_manual.json')).items():
        if k in info and not info[k].get('ref'):info[k]['ref']=v
json.dump({'refs':refs,'wk':wkmax,'snaps':snaps,'depth':depth,'qbp':qbp,'rec':rec,'rush':rush,'secs':secs,'dfp':dfp,'lg':league,'info':info},open(OUT,'w'),separators=(',',':'))
print('deep',os.path.getsize(OUT),wkmax,len(snaps),len(qbp),len(rec),len(rush),len(dfp))
