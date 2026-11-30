# Official NFL injury report (nflverse injuries) -> inj.json. Latest report week per team.
import pandas as pd, json, os
B=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))+'/'
d=pd.read_csv(B+'nfl/inj26.csv')
d=d[d.season_type=='REG'] if 'season_type' in d else d
wk=int(d.week.max());d=d[d.week==wk]
pr={'Did Not Participate In Practice':'DNP','Limited Participation in Practice':'Limited','Full Participation in Practice':'Full'}
out={}
for t,g in d.groupby('team'):
    rows=[]
    for r in g.itertuples():
        st=r.report_status if isinstance(r.report_status,str) else ''
        pc=pr.get(r.practice_status,'') if isinstance(r.practice_status,str) else ''
        inj=r.report_primary_injury if isinstance(r.report_primary_injury,str) else (r.practice_primary_injury if isinstance(r.practice_primary_injury,str) else '')
        if not st and pc in('','Full'):continue
        rows.append([r.full_name,r.position,st,inj,pc])
    out[t]=rows
# roster: players on injured reserve (RES) are out
rp=B+'nfl/rw.csv'
if os.path.exists(rp):
    r=pd.read_csv(rp,usecols=['team','full_name','position','week','status','game_type'],low_memory=False)
    r=r[r.game_type=='REG'].sort_values('week').groupby(['team','full_name']).tail(1);r=r[(r.week==r.week.max())&(r.status=='RES')]
    for x in r.itertuples():
        rows=out.setdefault(x.team,[])
        if x.position in('QB','RB','WR','TE','K'):
            rows[:]=[q for q in rows if q[0]!=x.full_name];rows.append([x.full_name,x.position,'Out','Injured reserve','DNP'])
# manual overrides (season-ending injuries etc.), kept across refreshes
mp=B+'site/inj_manual.json'
if os.path.exists(mp):
    for t,rows in json.load(open(mp)).items():
        have=out.setdefault(t,[]);names={r[0] for r in rows}
        out[t]=[r for r in have if r[0] not in names]+rows
json.dump({'wk':wk,'teams':out},open(B+'site/inj.json','w'),separators=(',',':'))
print('injuries wk',wk,sum(len(v) for v in out.values()))
