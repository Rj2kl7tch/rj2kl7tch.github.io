# Odds history: every odds refresh appends the current main line + best prices for every prop and game to oddshist.json
# (only when something changed). Used for the closing-line tracker (Top Plays) and the Line moves page. Keeps 3 days.
import json, datetime
now=datetime.datetime.now(datetime.timezone.utc);ts=now.strftime('%Y-%m-%dT%H:%M:%SZ')
O=json.load(open('odds.json'))
try: H=json.load(open('oddshist.json'))
except Exception: H={}
H.setdefault('s',[]);H.setdefault('p',{});H.setdefault('g',{});H.setdefault('t',{})
cut=(now-datetime.timedelta(days=3)).strftime('%Y-%m-%dT%H:%M:%SZ')
# drop old snapshots: keep index map
keep=[i for i,t in enumerate(H['s']) if t>=cut];remap={o:n for n,o in enumerate(keep)};H['s']=[H['s'][i] for i in keep]
def trim(D):
    for sp in list(D):
        for k in list(D[sp]):
            L=[[remap[r[0]]]+r[1:] for r in D[sp][k] if r[0] in remap]
            if L: D[sp][k]=L
            else: del D[sp][k]
trim(H['p']);trim(H['g'])
si=len(H['s']);H['s'].append(ts)
gt={}
for sp,G in O.get('g',{}).items():
    for g in G:
        if g.get('id'):gt[g['id']]=g.get('t')
def add(D,sp,k,row):
    L=D.setdefault(sp,{}).setdefault(k,[])
    if not L or L[-1][1:]!=row: L.append([si]+row)
n=0
for sp,P in O.get('p',{}).items():
    for k,e in P.items():
        if e.get('l') is None:continue
        add(H['p'],sp,k,[e['l'],e.get('o'),e.get('u'),(e.get('ob') or '')[:10]]);n+=1
        t=e.get('t') or gt.get(e.get('x'))
        if t:H['t'][sp+'|'+k]=t
for sp,G in O.get('g',{}).items():
    for g in G:
        k=(g.get('a','')+' @ '+g.get('h',''));ml=g.get('ml') or {};s=g.get('sp') or {};tt=g.get('tot') or {}
        row=[(ml.get('a') or [None])[0],(ml.get('h') or [None])[0],(s.get('h') or [None])[0],(s.get('h') or [None,None])[1],(tt.get('o') or [None])[0],(tt.get('o') or [None,None])[1],(tt.get('u') or [None,None])[1]]
        add(H['g'],sp,k,row);H['t'][sp+'|g|'+k]=g.get('t')
# forget start times of games that are long gone
H['t']={k:v for k,v in H['t'].items() if not v or v>=cut}
json.dump(H,open('oddshist.json','w'),separators=(',',':'))
print('odds history: snapshot',si+1,'of',len(H['s']),'props',n)
