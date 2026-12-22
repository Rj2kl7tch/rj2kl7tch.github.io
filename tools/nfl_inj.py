# NFL injury report from ESPN's public API -> data/nflinj.json, for the with/without teammate list on player pages.
# Same source and row shape the site already uses for NBA and NHL: [name, pos, status, short comment, date].
# Team codes are changed to the site's NFL codes (WSH -> WAS, LAR -> LA). If ESPN fails, the old file is kept.
import json, urllib.request, datetime, sys
UA={'User-Agent':'Mozilla/5.0','Accept':'application/json'}
FIX={'WSH':'WAS','LAR':'LA'}
try:
    with urllib.request.urlopen(urllib.request.Request('https://site.api.espn.com/apis/site/v2/sports/football/nfl/injuries',headers=UA),timeout=30) as r:
        d=json.loads(r.read().decode('utf-8','replace'))
except Exception as e:
    print('ESPN NFL injuries failed, keeping the old file:',e);sys.exit(0)
out={}
for T in d.get('injuries',[]):
    for i in T.get('injuries',[]):
        a=i.get('athlete') or {};tm=(a.get('team') or {}).get('abbreviation','');tm=FIX.get(tm,tm)
        if not tm:continue
        out.setdefault(tm,[]).append([a.get('displayName',''),(a.get('position') or {}).get('abbreviation',''),i.get('status',''),i.get('shortComment','') or '',(i.get('date') or '')[:10]])
n=sum(len(v) for v in out.values())
if n<20:
    print('Only',n,'rows from ESPN, keeping the old file');sys.exit(0)
json.dump({'src':'ESPN','ts':datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),'teams':out},open('data/nflinj.json','w'),separators=(',',':'))
print('NFL injuries',len(out),'teams',n,'rows')
