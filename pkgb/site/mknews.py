# News -> news.json: NBA + NHL injury reports (ESPN public API) and tonight's NHL starting goalies (DailyFaceoff).
# Runs with every odds check (2-hour task) and the daily refreshes. If a source fails, its previous data is kept.
import json, re, urllib.request, datetime
UA={'User-Agent':'Mozilla/5.0','Accept':'application/json,text/html'}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30) as r:return r.read().decode('utf-8','replace')
try: N=json.load(open('news.json'))
except Exception: N={}
N.setdefault('inj',{});NHLFIX={'TB':'TBL','NJ':'NJD','SJ':'SJS','LA':'LAK','UTAH':'UTA','VGS':'VGK','MON':'MTL'}
for sp,path in (('nba','basketball/nba'),('nhl','hockey/nhl')):
    try:
        d=json.loads(get(f'https://site.api.espn.com/apis/site/v2/sports/{path}/injuries'));out={}
        for T in d.get('injuries',[]):
            for i in T.get('injuries',[]):
                a=i.get('athlete') or {};tm=(a.get('team') or {}).get('abbreviation','');tm=NHLFIX.get(tm,tm) if sp=='nhl' else tm
                if not tm:continue
                out.setdefault(tm,[]).append([a.get('displayName',''),(a.get('position') or {}).get('abbreviation',''),i.get('status',''),i.get('shortComment','') or '',(i.get('date') or '')[:10]])
        N['inj'][sp]=out;print('injuries',sp,sum(len(v) for v in out.values()))
    except Exception as e: print('injuries',sp,'failed',e)
try:
    h=get('https://www.dailyfaceoff.com/starting-goalies')
    D=json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',h,re.S).group(1))['props']['pageProps']['data'];G={}
    for g in D:
        for s in ('away','home'):
            tm=g.get(s+'TeamAbbreviation');nm=g.get(s+'GoalieName')
            if tm and nm:G[NHLFIX.get(tm,tm)]={'n':nm,'sv':g.get(s+'GoalieSavePercentage'),'gaa':g.get(s+'GoalieGoalsAgainstAvg'),'st':g.get(s+'NewsStrengthName') or 'Projected','t':g.get('dateGmt')}
    N['nhlg']=G;print('goalies',len(G))
except Exception as e: print('goalies failed',e)
N['ts']=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump(N,open('news.json','w'),separators=(',',':'))
