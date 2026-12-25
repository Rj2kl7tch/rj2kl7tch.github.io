# NFL referees -> data/nflrefs.json: who works each coming game, and every referee's record. Standard library only, no keys.
# Records: nflverse games.csv (scores, lines) with the referee from games.csv, or from nflverse officials.csv where that column
#   is empty (nflverse stopped filling it after Week 4 of 2026, which is why the page froze at 4 games a referee).
# Coming games: 1) ESPN's game page officials (only shown close to kickoff, so this catches late swaps)
#               2) Football Zebras' weekly assignments post (Tuesday or so)
#   A name counts only if it's an official in nflverse's list. No name found = no entry, and the page says "Not named yet".
# If a source fails, what the old file already had is kept. The file is only written when something changed.
import csv,io,json,re,html,sys,urllib.request,datetime,os,unicodedata
from zoneinfo import ZoneInfo
ASSIGN=os.environ.get('REFS_ASSIGN')=='1'  # look up coming games' refs; off = only the records, and names already in the file stay
OUT=sys.argv[1] if len(sys.argv)>1 else 'data/nflrefs.json'
UA={'User-Agent':'Mozilla/5.0 (compatible; rjbetz-refs/1.0)'}
REL='https://github.com/nflverse/nflverse-data/releases/download/'
ZF='https://www.footballzebras.com/category/assignments/feed/'
ET=ZoneInfo('America/New_York')
now=datetime.datetime.now(ET);today=now.date()
def get(u,t=40):
    f=os.environ.get('REFS_LOCAL')          # tests: read saved copies instead of the network
    if f:return open(os.path.join(f,re.sub(r'\W+','_',u)[-60:]),encoding='utf-8').read()
    with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t) as r:return r.read().decode('utf-8','replace')
def rows(u):return list(csv.DictReader(io.StringIO(get(u))))
num=lambda x:float(x) if x not in('','NA',None) else None
try:old=json.load(open(OUT))
except Exception:old={}

G=rows(REL+'schedules/games.csv')
O=rows(REL+'officials/officials.csv')
if len(G)<7000 or len(O)<40000:sys.exit('nflverse files look short, keeping the old file')
off={r['game_id']:r['official_name'] for r in O if r['position']=='Referee'}
key=lambda n:re.sub(r'[^a-z]','',unicodedata.normalize('NFKD',re.sub(r'\b(jr|sr|i{2,3})\b\.?','',n.lower())).encode('ascii','ignore').decode())
for r in G:r['ref']=(r['referee'] or off.get(r['game_id']) or '').strip()
season=max(int(r['season']) for r in G if r['result']!='')
# one spelling per person: officials.csv has a steady id, games.csv has the name the site already uses (Ron, not Ronald, Torbert)
bycol={r['game_id']:r['referee'] for r in G if r['referee']}
votes={}
for r in O:
    if r['position']=='Referee' and r['game_id'] in bycol:
        v=votes.setdefault(r['official_id'],{});c=bycol[r['game_id']];v[c]=v.get(c,0)+1
best={i:max(v,key=v.get) for i,v in votes.items()}
best={i:n for i,n in best.items() if votes[i][n]>=3}
names={};refid={r['official_name'] for r in O if r['position']=='Referee' and int(r['season'])>=season-1}
for r in O:
    if int(r['season'])>=season-1 and r['position']!='Replay Official':
        n=best.get(r['official_id'],r['official_name']) if r['official_name'] in refid else r['official_name']
        names[key(r['official_name'])]=n;names[key(n)]=n
oid={(r['game_id']):r['official_id'] for r in O if r['position']=='Referee'}
for r in G:
    if not r['referee'] and r['ref']:r['ref']=best.get(oid[r['game_id']],r['ref'])
og=old.get('games') or {}
for r in G:                                 # a game that just ended: ESPN's game-day referee until nflverse has it
    e=og.get(r['away_team']+'@'+r['home_team']) or {}
    if int(r['season'])==season and r['result']!='' and not r['ref'] and e.get('src')=='ESPN' and e.get('day')==r['gameday']:r['ref']=e['ref']

def agg(L):
    x=dict(g=len(L),ov=0,un=0,hc=0,ac=0,fc=0,fl=0,ot=0);T=[];N=[];M=[];W=0
    for r in L:
        res,tot,sp,ln=num(r['result']),num(r['total']),num(r['spread_line']),num(r['total_line'])
        T.append(tot);M.append(res);W+=res>0;x['ot']+=r['overtime']=='1'
        if ln is not None:
            N.append(ln);x['ov']+=tot>ln;x['un']+=tot<ln
        if sp is not None:
            x['hc']+=res>sp;x['ac']+=res<sp
            if sp>0:x['fc']+=res>sp;x['fl']+=res<sp
            if sp<0:x['fc']+=res<sp;x['fl']+=res>sp
    a=lambda v:round(sum(v)/len(v),1) if v else 0
    x.update(tot=a(T),ln=a(N),hw=round(W/len(L)*100,1) if L else 0,mg=a(M));return x
done=[r for r in G if r['result']!='' and r['ref']]
win=dict(all=lambda s:True,r5=lambda s:s>=2022,cur=lambda s:s==season)
def wins(L):return {k:agg([r for r in L if f(int(r['season']))]) for k,f in win.items()}
by={}
for r in done:by.setdefault(r['ref'],[]).append(r)
R={}
for n,L in sorted(by.items()):
    S=sorted({int(r['season']) for r in L})
    if S[-1]<season-1:continue
    w=wins(L);w['first']=S[0];w['ssn']={}
    for y in S:
        if y>season-6:
            a=agg([r for r in L if int(r['season'])==y])
            if a['ov']+a['un']:w['ssn'][str(y)]=float(round(a['ov']/(a['ov']+a['un'])*100))
    R[n]=w
fin=[r for r in G if r['result']!='' and int(r['season'])==season]
thru=max((int(r['week']) for r in fin),default=0)
missing=len([r for r in fin if not r['ref']])

# ---------- coming games ----------
TEAM=dict(cardinals='ARI',falcons='ATL',ravens='BAL',bills='BUF',panthers='CAR',bears='CHI',bengals='CIN',browns='CLE',cowboys='DAL',broncos='DEN',lions='DET',packers='GB',texans='HOU',colts='IND',jaguars='JAX',chiefs='KC',rams='LA',chargers='LAC',raiders='LV',dolphins='MIA',vikings='MIN',patriots='NE',saints='NO',giants='NYG',jets='NYJ',eagles='PHI',steelers='PIT',seahawks='SEA',buccaneers='TB',titans='TEN',commanders='WAS')
TEAM['49ers']='SF'
day=lambda r:datetime.date.fromisoformat(r['gameday'])
up=[r for r in G if r['result']=='' and r['gameday'] and -1<=(day(r)-today).days<=8]
games={}
def known(n):return names.get(key(n or ''))
zeb={}
try:
    if up and ASSIGN:
        posts=[]
        for it in re.findall(r'<item>.*?</item>',get(ZF),re.S):
            t=html.unescape(re.search(r'<title>(.*?)</title>',it,re.S).group(1));u=re.search(r'<link>(https://www\.footballzebras\.com/\d{4}/\d\d/[\w-]+/)</link>',it)
            d=datetime.datetime.strptime(re.search(r'<pubDate>(.*?)</pubDate>',it).group(1),'%a, %d %b %Y %H:%M:%S %z').astimezone(ET)
            if u and (now-d).days<=8 and not re.search(r'bowl|college|cfp|xfl|ufl',t,re.I):posts.append((d,t,u.group(1)))
        pat=r'\b('+'|'.join(TEAM)+r')\s+(?:at|vs\.?|v\.?)\s+('+'|'.join(TEAM)+r')\b'
        who=r'\b('+'|'.join(re.escape(n) for n in sorted({r['official_name'] for r in O if int(r['season'])>=season-1 and r['position']!='Replay Official'}|set(names.values()),key=len,reverse=True))+r')\b'
        for d,t,u in sorted(posts)[-3:]:            # newest post last, so it wins
            p=get(u);m=re.search(r'<article.*?</article>',p,re.S);p=m.group(0) if m else p
            p=re.split(r'id="comments"',p)[0]
            p=re.sub(r'<(script|style).*?</\1>',' ',p,flags=re.S)
            p=re.sub(r'<(s|del|strike)\b[^>]*>.*?</\1>',' ',p,flags=re.S)   # crossed-out names are swaps
            x=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',p)))
            hits=list(re.finditer(pat,x,re.I))
            for j,m in enumerate(hits):
                rest=x[m.end():min(hits[j+1].start() if j+1<len(hits) else len(x),m.end()+90)]
                f=re.search(who,rest)
                if f:zeb[(TEAM[m.group(1).lower()],TEAM[m.group(2).lower()])]=known(f.group(1))
except Exception as e:print('Football Zebras not read:',e)
espn=0
for r in up:
    k=r['away_team']+'@'+r['home_team'];prev=og.get(k) or {}
    if prev.get('day')!=r['gameday'] and prev.get('wk')!=int(r['week']):prev={}
    n=src=None
    if ASSIGN and r['espn'] and -1<=(day(r)-today).days<=2:
        try:
            d=json.loads(get('https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event='+r['espn'],20))
            n=next((known(o.get('fullName')) for o in (d.get('gameInfo') or {}).get('officials') or [] if (o.get('position') or {}).get('name')=='Referee'),None)
            if n:src='ESPN';espn+=1
        except Exception as e:print('ESPN not read for',k,e)
    if not n and prev.get('src')=='ESPN':n,src=prev['ref'],'ESPN'
    if not n:n=zeb.get((r['away_team'],r['home_team']));src='Football Zebras' if n else None
    if not n and prev:n,src=prev['ref'],prev['src']
    if n:games[k]=dict(wk=int(r['week']),day=r['gameday'],ref=n,src=src)
# finished or running games of this season that nflverse has named, so an older week still shows its ref
for r in G:
    if int(r['season'])==season and r['ref'] and int(r['week'])>=thru-1:
        k=r['away_team']+'@'+r['home_team']
        if k not in games:games[k]=dict(wk=int(r['week']),day=r['gameday'],ref=r['ref'],src='nflverse')
new=dict(season=season,thru=thru,refs=dict(lg=wins(done),r=R),games=games)
print('Season',season,'through week',thru,'| finished games without a ref:',missing,'| refs:',len(R),'| coming games:',len(up),'named:',sum((r['away_team']+'@'+r['home_team']) in games for r in up),'(ESPN %d, Zebras %d)'%(espn,len(zeb)))
if missing>20 and old.get('refs'):          # nflverse gap: don't replace good numbers with short ones
    new['refs'],new['thru']=old['refs'],old['thru'];print('Too many finished games without a ref, keeping the old records')
if {k:v for k,v in old.items() if k!='ts'}==json.loads(json.dumps(new)):print('No change');sys.exit(0)
new['ts']=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump(new,open(OUT,'w'),separators=(',',':'));print('Wrote',OUT)
