# NBA and NHL injury reports from ESPN's public API -> data/inj.json, so the teammate list and alerts stay current
# between the morning data refresh (same source and row shape as the page's built-in report: [name, pos, status, short comment, date]).
# NHL team codes are changed to the site's codes. A sport that fails, or comes back with under 20 rows, keeps its old rows.
import json, urllib.request, datetime, os
UA={'User-Agent':'Mozilla/5.0','Accept':'application/json'}
FIX={'nba':{},'nhl':{'LA':'LAK','NJ':'NJD','SJ':'SJS','TB':'TBL','UTAH':'UTA'}}
URL={'nba':'basketball/nba','nhl':'hockey/nhl'}
P='data/inj.json'
try: old=json.load(open(P))
except Exception: old={}
out={'src':'ESPN','ts':old.get('ts'),'tss':old.get('tss',{}),'nba':old.get('nba',{}),'nhl':old.get('nhl',{})}
now=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ');ok=0
for sp in ('nba','nhl'):
    try:
        with urllib.request.urlopen(urllib.request.Request('https://site.api.espn.com/apis/site/v2/sports/%s/injuries'%URL[sp],headers=UA),timeout=30) as r:
            d=json.loads(r.read().decode('utf-8','replace'))
    except Exception as e:
        print(sp,'ESPN failed, keeping old rows:',e);continue
    t={}
    for T in d.get('injuries',[]):
        for i in T.get('injuries',[]):
            a=i.get('athlete') or {};tm=(a.get('team') or {}).get('abbreviation','');tm=FIX[sp].get(tm,tm)
            if not tm:continue
            t.setdefault(tm,[]).append([a.get('displayName',''),(a.get('position') or {}).get('abbreviation',''),i.get('status',''),i.get('shortComment','') or '',(i.get('date') or '')[:10]])
    n=sum(len(v) for v in t.values())
    if n<20: print(sp,'only',n,'rows, keeping old rows');continue
    out[sp]=t;out['tss'][sp]=now;ok+=1;print(sp,len(t),'teams',n,'rows')
if ok:
    out['ts']=now;os.makedirs('data',exist_ok=True);json.dump(out,open(P,'w'),separators=(',',':'))
