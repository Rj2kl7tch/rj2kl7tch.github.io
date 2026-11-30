# NFL anytime-TD predictor -> tddata.json
# Expected TDs (lambda) per player = his red-zone / goal-line / open-field looks per game x league TD rate for each kind of look,
# blended with his own TD rate, then scaled by how many TDs the opponent allows to his position and by his team's implied points.
# P(anytime TD) = 1 - exp(-lambda). Includes a walk-forward backtest over 2026 (each week predicted only from earlier weeks).
import pandas as pd, numpy as np, json, math
R='../nfl/'
pb=pd.read_csv(R+'pbp_play_by_play_2026.csv',low_memory=False,usecols=['game_id','season_type','week','posteam','defteam','yardline_100','play_type','qb_scramble','td_player_id','rush_attempt','pass_attempt','sack','touchdown','pass_touchdown','rush_touchdown','two_point_attempt','receiver_player_id','rusher_player_id','passer_player_id'])
pb=pb[(pb.season_type=='REG')&(pb.two_point_attempt!=1)]
w=pd.read_csv(R+'w.csv',low_memory=False);w=w[(w.season_type=='REG')]
pos=w.sort_values('week').groupby('player_id').agg(name=('player_display_name','last'),team=('team','last'),pos=('position','last'))
pos['pos']=pos.pos.replace({'FB':'RB'})
g=pd.read_csv(R+'games.csv');g=g[(g.season==2026)&(g.game_type=='REG')]
today=pd.Timestamp.now(tz='America/New_York').date().isoformat()
# ---------- every opportunity (target or carry) with its zone ----------
def zone(y):
    return np.where(y<=5,'g5',np.where(y<=10,'i10',np.where(y<=20,'rz','open')))
tg=pb[(pb.pass_attempt==1)&pb.receiver_player_id.notna()&(pb.sack!=1)].copy();tg['pid']=tg.receiver_player_id;tg['kind']='tgt'
ru=pb[(pb.rush_attempt==1)&pb.rusher_player_id.notna()].copy();ru['pid']=ru.rusher_player_id;ru['kind']='car'
op=pd.concat([tg,ru]);op['zone']=zone(op.yardline_100.fillna(50))
op['td']=((op.touchdown==1)&(op.td_player_id==op.pid)).astype(int)
op=op[op.pid.isin(pos.index)]
op['ppos']=op.pid.map(pos.pos)
op=op[op.ppos.isin(['QB','RB','WR','TE'])]
# ---------- helpers ----------
def rates(o):
    r=o.groupby(['kind','zone']).td.mean()
    return r
LAMBDA_CAP=1.6
def model(upto, target_week=None, games=None):
    """build predictions using plays with week < upto"""
    o=op[op.week<upto]
    if o.empty: return {}
    rt=rates(o)
    # player games played (any opportunity or any box-score row)
    ww=w[w.week<upto]
    gp=ww.groupby('player_id').week.nunique()
    last=ww.groupby('player_id').week.max()
    tw=ww.groupby('team').week.max()
    # opponent TDs allowed per game to each position (offensive TDs scored by that position)
    tdp=o[o.td==1].groupby(['defteam','ppos']).td.sum()
    dg=o.groupby('defteam').game_id.nunique()
    lg=tdp.groupby(level=1).sum()/dg.sum()           # league TDs per team-game by position
    out={}
    for pid,d in o.groupby('pid'):
        if pid not in pos.index: continue
        n=gp.get(pid,0)
        if n<3: continue
        t=pos.team[pid]
        if last.get(pid,-1)<tw.get(t,99)-1: continue      # must have played in one of his team's last 2 weeks
        recent=d[d.week>=upto-6];nr=max(1,ww[(ww.player_id==pid)&(ww.week>=upto-6)].week.nunique())
        lam_look=0.0;looks={}
        for (k,z),c in recent.groupby(['kind','zone']).size().items():
            pg=c/nr;looks[k+'_'+z]=pg;lam_look+=pg*rt.get((k,z),0)
        own=d.td.sum()/max(n,1)
        lam=0.75*lam_look+0.25*own
        out[pid]=dict(lam0=lam,nn=n,pp=pos.pos[pid],looks=looks,own=own,n=int(n),tds=int(d.td.sum()),
                      rz=sum(v for k,v in looks.items() if not k.endswith('open')),
                      i10=sum(v for k,v in looks.items() if k.endswith('i10') or k.endswith('g5')),
                      g5=sum(v for k,v in looks.items() if k.endswith('g5')))
    pm={}
    for v in out.values(): pm.setdefault(v['pp'],[]).append(v['lam0'])
    pm={k:float(np.median(x)) for k,x in pm.items()}
    for v in out.values(): v['lam0']=(v['nn']*v['lam0']+3*pm[v['pp']])/(v['nn']+3)
    return out,tdp,dg,lg
def adjust(pred,tdp,dg,lg,team,opp,ppos,implied,avg_implied):
    a=tdp.get((opp,ppos),0)/max(dg.get(opp,1),1);l=lg.get(ppos,0.5)
    dmul=1+0.5*((a/l if l else 1)-1)                     # shrink halfway to league average
    smul=1+0.8*((implied/avg_implied)-1) if implied else 1
    return pred*max(0.5,min(1.7,dmul))*max(0.6,min(1.5,smul)),a,dmul,smul
def implied_pts(r,team):
    if pd.isna(r.total_line) or pd.isna(r.spread_line): return None
    home=r.home_team==team;sp=r.spread_line   # nflverse: positive = home team favored
    return (r.total_line+sp)/2 if home else (r.total_line-sp)/2
# ---------- this week's predictions ----------
up=g[(g.result.isna())&(g.gameday>=today)]
WK=int(up.week.min());up=up[up.week==WK]
pred,tdp,dg,lg=model(int(op.week.max())+1)
imp={};gm={}
for r in up.itertuples():
    for t,o_,h in ((r.home_team,r.away_team,1),(r.away_team,r.home_team,0)):
        imp[t]=implied_pts(r,t);gm[t]=dict(opp=o_,home=h,day=r.gameday,time=r.gametime,total=r.total_line,spread=r.spread_line)
avg_imp=np.nanmean([v for v in imp.values() if v]) if imp else 22
# defense rank of TDs allowed by position (1 = fewest allowed = toughest)
rk={}
for p in ['QB','RB','WR','TE']:
    s=pd.Series({d:tdp.get((d,p),0)/dg[d] for d in dg.index});rk[p]=s.rank(method='min').astype(int).to_dict();rk[p+'_v']=s.to_dict()
rows=[]
for pid,v in pred.items():
    t=pos.team[pid]
    if t not in gm: continue
    pp=pos.pos[pid];G=gm[t]
    lam,a,dm,sm=adjust(v['lam0'],tdp,dg,lg,t,G['opp'],pp,imp.get(t),avg_imp)
    lam=min(lam,LAMBDA_CAP);p=1-math.exp(-lam)
    fair=round(-100*p/(1-p)) if p>=0.5 else round(100*(1-p)/p)
    rows.append(dict(id=pid,n=pos.name[pid],t=t,pos=pp,opp=G['opp'],home=G['home'],day=G['day'],time=G['time'],p=round(p,3),fair=fair,
        rz=round(v['rz'],2),i10=round(v['i10'],2),g5=round(v['g5'],2),tds=v['tds'],gp=v['n'],tdg=round(v['own'],2),
        oppa=round(a,2),opprk=rk[pp].get(G['opp']),dmul=round(dm,2),imp=round(imp.get(t) or 0,1),total=G['total'],
        rzt=round(v['looks'].get('tgt_rz',0)+v['looks'].get('tgt_i10',0)+v['looks'].get('tgt_g5',0),2),
        rzc=round(v['looks'].get('car_rz',0)+v['looks'].get('car_i10',0)+v['looks'].get('car_g5',0),2)))
rows.sort(key=lambda r:-r['p'])
# ---------- walk-forward backtest ----------
bt=[];maxw=int(op.week.max())
for wk in range(5,maxw+1):
    pr,tdp_,dg_,lg_=model(wk)
    gw=g[g.week==wk];im={};om={}
    for r in gw.itertuples():
        for t,o_ in ((r.home_team,r.away_team),(r.away_team,r.home_team)): im[t]=implied_pts(r,t);om[t]=o_
    av=np.nanmean([x for x in im.values() if x])
    played=set(w[w.week==wk].player_id)
    scored=set(op[(op.week==wk)&(op.td==1)].pid)
    for pid,v in pr.items():
        if pid not in played: continue
        t=pos.team[pid]
        if t not in om: continue
        lam,*_=adjust(v['lam0'],tdp_,dg_,lg_,t,om[t],pos.pos[pid],im.get(t),av)
        p=1-math.exp(-min(lam,LAMBDA_CAP))
        bt.append((wk,p,int(pid in scored)))
B=pd.DataFrame(bt,columns=['wk','p','y'])
lg_=lambda p:np.log(np.clip(p,1e-4,1-1e-4)/(1-np.clip(p,1e-4,1-1e-4)))
X=lg_(B.p.values);Y=B.y.values;a,b=0.0,1.0
for _ in range(50):
    z=a+b*X;q=1/(1+np.exp(-z));gA=np.sum(q-Y);gB=np.sum((q-Y)*X);h=q*(1-q);H=np.array([[h.sum(),(h*X).sum()],[(h*X).sum(),(h*X*X).sum()]])
    st=np.linalg.solve(H,[gA,gB]);a-=st[0];b-=st[1]
CAL=lambda p:float(1/(1+np.exp(-(a+b*lg_(p)))))
B['raw']=B.p;B['p']=[CAL(p) for p in B.p]
for r in rows:
    r['p']=round(CAL(r['p']),3);p=r['p'];r['fair']=round(-100*p/(1-p)) if p>=0.5 else round(100*(1-p)/p)
rows.sort(key=lambda r:-r['p'])
print('calibration a,b',round(a,3),round(b,3))
bins=[0,.1,.2,.3,.4,.5,1];B['b']=pd.cut(B.p,bins)
cal=[dict(lo=float(i.left),hi=float(i.right),n=int(len(x)),pred=round(x.p.mean(),3),act=round(x.y.mean(),3)) for i,x in B.groupby('b',observed=True)]
brier=float(((B.p-B.y)**2).mean());base=float(((B.y.mean()-B.y)**2).mean())
top=B.sort_values('p',ascending=False).groupby('wk').head(10)
rows=[r for r in rows if r['p']>=0.08]
out=dict(week=WK,asof=today,thru=int(op.week.max()),avg_imp=round(float(avg_imp),1),cal=[round(a,3),round(b,3)],rows=rows[:160],
         bt=dict(weeks=f"{int(B.wk.min())}-{int(B.wk.max())}",n=int(len(B)),cal=cal,brier=round(brier,4),base=round(base,4),
                 top10=round(float(top.y.mean()),3),top10n=int(len(top)),top10pred=round(float(top.p.mean()),3)),
         rates={f'{k}_{z}':round(float(v),3) for (k,z),v in rates(op).items()})
json.dump(out,open('tddata.json','w'),separators=(',',':'))
print('week',WK,'players',len(rows),'backtest',out['bt'])
for r in rows[:12]: print(r['n'],r['t'],r['pos'],'vs' if r['home'] else '@',r['opp'],r['p'],r['fair'],'rz',r['rz'],'i10',r['i10'],'tdg',r['tdg'],'opp',r['oppa'],r['opprk'],'imp',r['imp'])
