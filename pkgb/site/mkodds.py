#!/usr/bin/env python3
"""Pull book odds from The Odds API -> odds.json. Env: ODDS_API_KEY, ODDS_BUDGET (max requests this run, default 45)."""
import os,sys,json,re,unicodedata,urllib.request,urllib.parse,datetime as dt
from collections import Counter
KEY=os.environ.get('ODDS_API_KEY','').strip()
BUD=int(os.environ.get('ODDS_BUDGET','45'))
if not KEY: print('no ODDS_API_KEY; skipping');sys.exit(0)
if BUD<=0: print('ODDS_BUDGET=0: keeping the existing odds.json');sys.exit(0)
SPORTS={'nba':'basketball_nba','nfl':'americanfootball_nfl','nhl':'icehockey_nhl'}
PM={'nba':{'player_points':'pts','player_rebounds':'reb','player_assists':'ast','player_threes':'tpm'},
 'nfl':{'player_pass_yds':'py','player_rush_yds':'ry','player_reception_yds':'rcy','player_receptions':'rec'},
 'nhl':{'player_shots_on_goal':'sog','player_points':'pts'}}
CAPEV={'nba':6,'nfl':5,'nhl':3}
HOURS=30
left=[None]
def get(path,**q):
    q['apiKey']=KEY;q['oddsFormat']='american'
    u='https://api.the-odds-api.com/v4/'+path+'?'+urllib.parse.urlencode(q)
    with urllib.request.urlopen(u,timeout=30) as r:
        left[0]=r.headers.get('x-requests-remaining');return json.load(r)
def norm(n):
    n=unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode().lower()
    n=re.sub(r"[.'`]",'',n);n=re.sub(r'\b(jr|sr|ii|iii|iv)\b','',n);return re.sub(r'[^a-z ]',' ',n).split()and ' '.join(re.sub(r'[^a-z ]',' ',n).split())
now=dt.datetime.now(dt.timezone.utc)
def soon(t):
    d=dt.datetime.fromisoformat(t.replace('Z','+00:00'));return now-dt.timedelta(hours=1)<=d<=now+dt.timedelta(hours=HOURS)
out={'ts':now.isoformat(timespec='minutes'),'g':{},'p':{}}
used=0
def bestbook(lst,hi=True):
    return max(lst,key=lambda x:x[0]) if lst else None
# game lines
for sp,key in SPORTS.items():
    if used+3>BUD:break
    try:data=get('sports/%s/odds'%key,regions='us',markets='h2h,spreads,totals');used+=3
    except Exception as e:print(sp,'lines fail',e);continue
    gl=[]
    for g in data:
        if not soon(g['commence_time']):continue
        r={'id':g['id'],'a':g['away_team'],'h':g['home_team'],'t':g['commence_time'],'ml':{},'sp':{},'tot':{}}
        for b in g.get('bookmakers',[]):
            for m in b.get('markets',[]):
                for o in m['outcomes']:
                    if m['key']=='h2h':
                        s='a' if o['name']==g['away_team'] else 'h';r['ml'].setdefault(s,[]).append((o['price'],b['title']))
                    elif m['key']=='spreads':
                        s='a' if o['name']==g['away_team'] else 'h';r['sp'].setdefault(s,[]).append((o['point'],o['price'],b['title']))
                    elif m['key']=='totals':
                        r['tot'].setdefault(o['name'][0].lower(),[]).append((o['point'],o['price'],b['title']))
        def cons(lst):
            if not lst:return None
            pt=Counter(x[0] for x in lst).most_common(1)[0][0];c=[x for x in lst if x[0]==pt];b=max(c,key=lambda x:x[1]);return [pt,b[1],b[2],len(c)]
        r['ml']={s:(lambda b:[b[0],b[1]])(max(v)) for s,v in r['ml'].items()}
        r['sp']={s:cons(v) for s,v in r['sp'].items()};r['tot']={s:cons(v) for s,v in r['tot'].items()}
        gl.append(r)
    out['g'][sp]=gl;print(sp,'games',len(gl),'left',left[0])
# props
SHARE={'nba':.4,'nfl':.4,'nhl':.2};PB=BUD-used
for sp,key in SPORTS.items():
    mk=PM[sp];per=len(mk);cap=used+int(PB*SHARE[sp]) if PB<59 else BUD
    evs=[g for g in out['g'].get(sp,[])][:CAPEV[sp]]
    evs.sort(key=lambda g:g['t'])
    for g in evs:
        if used+per>min(BUD,cap):break
        try:d=get('sports/%s/events/%s/odds'%(key,g['id']),regions='us',markets=','.join(mk));used+=per
        except Exception as e:print(sp,g['id'],'props fail',e);continue
        acc={}
        for b in d.get('bookmakers',[]):
            for m in b.get('markets',[]):
                code=mk.get(m['key'])
                if not code:continue
                for o in m['outcomes']:
                    nm=norm(o.get('description',''));
                    if not nm or o['name'] not in('Over','Under'):continue
                    pt=o.get('point')
                    if pt is None:continue
                    e=acc.setdefault(nm+'|'+code,{}).setdefault(b['title'],{}).setdefault(pt,{});e[o['name'][0].lower()]=o['price']
        def imp(p):return 100/(p+100) if p>0 else -p/(-p+100)
        def pick(pts):
            # choose the posted line closest to a coin flip (main line, not an alternate)
            best=None
            for pt,v in pts.items():
                if 'o' in v and 'u' in v:sc=abs(imp(v['o'])+imp(v['u'])-1)*0+abs(imp(v['o'])-.5)
                else:sc=9
                if best is None or sc<best[0]:best=(sc,pt,v)
            return best
        flat={}
        for k,bks in acc.items():
            for bn,pts in bks.items():
                bp=pick(pts)
                if bp:flat.setdefault(k,{})[bn]=dict(l=bp[1],**bp[2])
        acc=flat
        for k,bks in acc.items():
            ln=Counter(v['l'] for v in bks.values() if v.get('l') is not None)
            if not ln:continue
            pt=ln.most_common(1)[0][0];rows=[[b,v.get('o'),v.get('u')] for b,v in bks.items() if v.get('l')==pt]
            ov=[(r[1],r[0]) for r in rows if r[1] is not None];un=[(r[2],r[0]) for r in rows if r[2] is not None]
            e={'l':pt,'n':len(rows),'bk':sorted(rows,key=lambda r:r[0])[:8],'x':g['id']}
            if ov:e['o'],e['ob']=max(ov)
            if un:e['u'],e['ub']=max(un)
            alts=sorted({v['l'] for v in bks.values() if v.get('l') is not None and v['l']!=pt})
            if alts:e['alt']=alts[:4]
            out['p'].setdefault(sp,{})[k]=e
        print(sp,g['a'],'@',g['h'],'props so far',len(out['p'].get(sp,{})),'left',left[0])
out['used']=used;out['left']=left[0]
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'odds.json'),'w'),separators=(',',':'))
print('used',used,'remaining',left[0])
