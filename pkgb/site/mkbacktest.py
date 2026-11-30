# Model backtest on this season's games: for each player-game, use only earlier games to build the simulator-style
# probability at a stand-in line (the median of the player's last 10, the kind of number a book also posts), pick the likelier side, grade it on what happened.
import pandas as pd,numpy as np,json
R='../'
rows=[]
def run(sp,df,key,date,mk,minavg,decay):
    for (pid),g in df.sort_values(date).groupby(key):
        for m,col in mk.items():
            v=g[col].astype(float).values;d=g[date].values
            for k in range(8,len(v)):
                prior=v[max(0,k-20):k]
                if prior.mean()<minavg[m]:continue
                med=float(np.median(prior[-10:]));line=np.floor(med)+.5 if med==int(med) else np.round(med*2)/2
                if line==int(line):line+=.5
                if line<=0:continue
                w=decay**np.arange(len(prior))[::-1];w/=w.sum()
                po=float((w*(prior>line)).sum());pu=float((w*(prior<line)).sum());
                if po+pu==0:continue
                po,pu=po/(po+pu),pu/(po+pu)
                side='Over' if po>=pu else 'Under';p=max(po,pu)
                hit=(v[k]>line) if side=='Over' else (v[k]<line)
                rows.append((sp,m,str(d[k])[:10],p,side,int(hit)))
b=pd.read_csv(R+'nbadata/player_box_2027.csv');b=b[(b.season_type==2)&(b.did_not_play!=True)&(b.minutes>=15)] if 'season_type' in b else b
b=b[b.minutes.notna()&(b.minutes>=15)].copy();b['pra']=b.points+b.rebounds+b.assists
run('nba',b,'athlete_id','game_date',{'pts':'points','reb':'rebounds','ast':'assists','tpm':'three_point_field_goals_made'},{'pts':8,'reb':2.5,'ast':2.5,'tpm':1.2},.9)
w=pd.read_csv(R+'nfl/w.csv');w=w[w.season_type=='REG'].copy();w['position']=w['position'].replace({'FB':'RB','HB':'RB'})
w['d']=w.week
for m,col,pos,mn in [('py','passing_yards',['QB'],60),('ry','rushing_yards',['RB','QB'],15),('rcy','receiving_yards',['WR','TE','RB'],15),('rec','receptions',['WR','TE','RB'],2)]:
    x=w[w.position.isin(pos)].copy();x['d']=x.week.astype(int)
    run('nfl',x,'player_id','d',{m:col},{m:mn},.9)
n=pd.read_csv(R+'nhl/pb.csv');n=n[n.position.isin(['C','L','R','D','LW','RW','F'])|n.position.notna()];n=n[n.shots_on_goal.notna()&(n.position!='G')]
run('nhl',n,'player_id','game_date',{'sog':'shots_on_goal','pts':'points'},{'sog':1.5,'pts':.4},.92)
d=pd.DataFrame(rows,columns=['sp','m','d','p','side','hit'])
# NFL dates are week numbers: label with week
d.loc[d.sp=='nfl','d']='wk'+d.loc[d.sp=='nfl','d']
def summ(x):
    n=len(x);h=int(x.hit.sum())
    return {'n':n,'h':h,'r':round(h/n*100,1) if n else None,'u':round((h*(100/110)-(n-h))/n*100,1) if n else None,'p':round(float(x.p.mean())*100,1) if n else None}
bk=[(0.5,.55),(.55,.6),(.6,.65),(.65,.7),(.7,.8),(.8,1.01)]
out={'all':summ(d),'sp':{}}
for sp,x in d.groupby('sp'):
    out['sp'][sp]={'all':summ(x),'buckets':[dict(lo=int(a*100),hi=int(min(b,1)*100),**summ(x[(x.p>=a)&(x.p<b)])) for a,b in bk if len(x[(x.p>=a)&(x.p<b)])>=15],
      'mk':{m:summ(y) for m,y in x.groupby('m')},'top':summ(x[x.p>=x.p.quantile(.9)]),'over':summ(x[x.side=='Over']),'under':summ(x[x.side=='Under'])}
out['all_b']=[dict(lo=int(a*100),hi=int(min(b,1)*100),**summ(d[(d.p>=a)&(d.p<b)])) for a,b in bk if len(d[(d.p>=a)&(d.p<b)])>=15]
out['top']=summ(d[d.p>=d.p.quantile(.9)])
json.dump(out,open('backtest.json','w'),separators=(',',':'))
print(json.dumps(out['all']),out['top']);
for sp in out['sp']:print(sp,out['sp'][sp]['all'],[ (b['lo'],b['n'],b['r']) for b in out['sp'][sp]['buckets']])
