# Deep data > Secondary: where each defensive back lines up and who he is most likely on -> data/nfllineup.json
# Standard library only, no keys. Everything is from nflverse (free, open data):
#   depth_charts (ESPN's chart, saved daily), snap_counts, play_by_play, weekly rosters, schedules.
# WHAT THIS IS NOT: charted slot/outside snaps. Nobody publishes those free for the current season.
#   Defender's spot = his defensive snaps in each game, counted under the spot his team's depth chart had him at that day
#                     (LCB/RCB = outside, NB = slot, SS/FS = safety).
#   Receiver's slot score = an estimate from who tackled or defended him (slot corner or outside corner), how deep and how
#                     central his targets are, and his size. Weights were set once (Dec 27 2026) against published slot
#                     rates for 128 receivers (2025 and 2026); correlation about 0.6 to 0.75 on the season left out.
#   Most likely on  = estimate. Outside corners: the two outside receivers, more-targeted one first (which side each one
#                     takes could not be predicted better than a coin flip on 2025-26 games, so both are named).
#                     Slot: the top slot receiver, or two names when the slot scores are close. Safeties: the main tight end.
# Runs: `nfl_lineup.py` = full build (season-logs.yml, twice a day). `nfl_lineup.py quick` = only re-does the matchups with
#   the newest injury report, no downloads (nfl-injuries.yml, every 3 hours).
import csv,io,json,re,sys,os,gzip,datetime,unicodedata,urllib.request,urllib.error,tempfile,time
from zoneinfo import ZoneInfo
OUT='data/nfllineup.json';INJ='data/nflinj.json'
REL='https://github.com/nflverse/nflverse-data/releases/download/'
LOCAL=os.environ.get('LINEUP_LOCAL')            # tests: folder with saved copies
QUICK='quick' in sys.argv[1:]
NOW=datetime.datetime.now(ZoneInfo('America/New_York'));TODAY=NOW.date()
key=lambda n:re.sub(r'[^a-z]','',re.sub(r'\b(jr|sr|ii|iii|iv|v)\b','',unicodedata.normalize('NFKD',n or '').encode('ascii','ignore').decode().lower().replace('.','')))
def rows(path):
    n=path.split('/')[-1]
    if LOCAL:f=os.path.join(LOCAL,n)
    else:
        f=os.path.join(tempfile.gettempdir(),n)
        for i in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(REL+path,headers={'User-Agent':'rjbetz-lineup/1.0'}),timeout=120) as r,open(f,'wb') as o:
                    while b:=r.read(1<<20):o.write(b)
                break
            except (urllib.error.URLError,OSError):
                if i==2:raise
                time.sleep(5)
    with (gzip.open(f,'rt',encoding='utf-8',newline='') if n.endswith('.gz') else open(f,encoding='utf-8',newline='')) as h:yield from csv.DictReader(h)
fl=lambda x:float(x) if x not in('','NA',None) else None
SPOT=dict(LCB='o',RCB='o',NB='s',SS='f',FS='f')
MU=dict(nbs=(.269,.089,.049),adot=(10.869,3.078,-.047),mid=(.214,.067,.028),weight=(200.1,15.15,-.026),height=(72.85,2.22,-.037))
BASE=.365;CLEAR=.10                             # CLEAR: slot score gap that earns a single name (backtest: 27% vs 16% each)

def build():
    G=list(rows('schedules/games.csv'))
    season=max(int(r['season']) for r in G if r['result'] not in('','NA'))
    G=[r for r in G if int(r['season'])==season]
    done={r['game_id']:r for r in G if r['result'] not in('','NA') and r['game_type']=='REG'}
    thru=max(int(r['week']) for r in done.values())
    # rosters: newest week per player
    R={};wkmax=0
    for r in rows(f'weekly_rosters/roster_weekly_{season}.csv'):
        w=int(r['week']);wkmax=max(wkmax,w)
        if r['gsis_id'] and (r['gsis_id'] not in R or w>=R[r['gsis_id']]['w']):
            R[r['gsis_id']]=dict(w=w,n=r['full_name'],t=r['team'],p=r['position'],st=r['status'],h=fl(r['height']),kg=fl(r['weight']),pfr=r['pfr_id'])
    pfr={v['pfr']:k for k,v in R.items() if v['pfr']}
    # depth charts: defensive backs, one snapshot per team per day
    DC={}
    for r in rows(f'depth_charts/depth_charts_{season}.csv'):
        if r['pos_abb'] in SPOT and r['gsis_id']:
            DC.setdefault(r['team'],{}).setdefault(r['dt'],[]).append((int(float(r['pos_rank'])),r['gsis_id'],r['pos_abb']))
    if len(DC)<32:sys.exit('depth charts look short, keeping the old file')
    def chart(t,day):
        d=[x for x in DC.get(t,{}) if x[:10]<=day]
        return sorted(DC[t][max(d)]) if d else []
    at={}                                       # (game, player) -> spot that day
    for gid,g in done.items():
        for t in(g['home_team'],g['away_team']):
            for rk,p,s in chart(t,g['gameday']):at.setdefault((gid,p),s)
    # snaps
    ds={};rs={}
    for r in rows(f'snap_counts/snap_counts_{season}.csv'):
        p=pfr.get(r['pfr_player_id'])
        if not p or r['game_id'] not in done:continue
        dn,on=int(float(r['defense_snaps'] or 0)),int(float(r['offense_snaps'] or 0))
        if dn:ds.setdefault(p,[]).append((int(r['week']),r['team'],r['game_id'],dn,fl(r['defense_pct']) or 0,r['player']))
        if on and r['position'] in('WR','TE'):rs.setdefault(p,[]).append((int(r['week']),r['team'],on,fl(r['offense_pct']) or 0,r['player']))
    if len(ds)<500:sys.exit('snap counts look short, keeping the old file')
    # targets
    T={};ev=['pass_defense_1_player_id','interception_player_id','solo_tackle_1_player_id','tackle_with_assist_1_player_id','assist_tackle_1_player_id']
    for r in rows(f'pbp/play_by_play_{season}.csv.gz'):
        p=r['receiver_player_id'];loc=r['pass_location'];ay=fl(r['air_yards'])
        if r['season_type']!='REG' or p in('','NA') or loc not in('left','middle','right') or ay is None:continue
        x=T.setdefault(p,dict(n=0,mid=0,ay=0,c=0,nb=0));x['n']+=1;x['mid']+=loc=='middle';x['ay']+=ay
        for d in {r[k] for k in ev}-{'','NA'}:
            s=at.get((r['game_id'],d))
            if s in('LCB','RCB','NB'):x['c']+=1;x['nb']+=s=='NB'
    def slot(p):
        x=T.get(p);b=R[p]
        if not x:return BASE
        v=dict(nbs=(x['nb']+3)/(x['c']+12),adot=x['ay']/x['n'],mid=x['mid']/x['n'],weight=b['kg'],height=b['h'])
        z=sum((v[k]-m)/s*w for k,(m,s,w) in MU.items() if v[k])
        return min(.95,max(.02,BASE+x['n']/(x['n']+15)*z))
    base={}
    lastwk={}
    for g in done.values():
        for t in(g['home_team'],g['away_team']):lastwk.setdefault(t,[]).append(int(g['week']))
    for t in DC:
        lw=sorted(lastwk.get(t,[0]))
        db=[]
        for p,L in ds.items():
            b=R[p]
            if b['p'] not in('CB','DB','S','SS','FS') and not any((x[2],p) in at for x in L):continue
            if b['t']!=t and not any(x[1]==t for x in L):continue
            c=dict(o=0,s=0,f=0)
            for w,tm,gid,n,_,_n in L:
                s=at.get((gid,p))
                if s:c[SPOT[s]]+=n
            tot=sum(c.values())
            if tot<20:continue
            L.sort();rec=[x for x in L if x[1]==t and x[0] in lw[-3:]]
            db.append(dict(id=p,n=L[-1][5],g=int(b['t']==t),st=b['st'],c=[round(100*c[k]/tot) for k in'osf'],sn=tot,r=round(sum(x[4] for x in rec)/3,2)))
        rc=[]
        for p,L in rs.items():
            b=R[p];L.sort();M=[x for x in L if x[1]==t][-4:]
            if b['t']!=t or not M:continue
            rc.append(dict(n=b['n'],p=b['p'],st=b['st'],lw=M[-1][0],pc=round(sum(x[3] for x in M)/len(M),2),tg=round(T.get(p,{}).get('n',0)/len(L),1),s=round(slot(p),2) if b['p']=='WR' else 0))
        rc.sort(key=lambda x:-x['pc'])
        base[t]=dict(db=db,rc=rc[:14],ch=[[s,p,R.get(p,{}).get('n','')] for rk,p,s in chart(t,'9999')],lw=lw[-1])
    dc=max(max(v) for v in DC.values())[:10]
    wk=min((int(r['week']) for r in G if r['result'] in('','NA')),default=thru)
    up=[dict(k=r['away_team']+'@'+r['home_team'],wk=int(r['week']),day=r['gameday'],fin=int(r['result'] not in('','NA'))) for r in G if int(r['week'])in(wk,wk+1)]
    return dict(season=season,thru=thru,dc=dc,base=base,up=up)

def matchups(B,old):
    try:inj={t:{key(r[0]):r[2] for r in v} for t,v in json.load(open(INJ))['teams'].items()}
    except Exception as e:print('no injury file:',e);inj={}
    ini=lambda n:(lambda w:w[0][0]+key(w[-1]))(re.sub(r'\b(Jr|Sr|II|III|IV|V)\b\.?','',n).split())
    for t,b in B['base'].items():               # ESPN's nickname spellings (Dax/Daxton, JuJu/Julius): same initial + last name, only when one man fits
        v=inj.get(t,{});us={x['n'] for x in b['db']+b['rc']}|{n for _,_,n in b['ch'] if n};have={key(n) for n in us}
        raw={ini(r[0]):r[2] for r in (json.load(open(INJ))['teams'].get(t,[]) if v else []) if key(r[0]) not in have and r[1] in('CB','S','DB','WR','TE')}
        for n in us:
            if key(n) not in v and ini(n) in raw and len({key(m) for m in us if ini(m)==ini(n)})==1:v[key(n)]=raw[ini(n)]
    def gone(t,n,st):                           # '' = should play
        s=inj.get(t,{}).get(key(n))
        if s:
            if re.search('out|doubt|suspen',s,re.I):return 'out'
            if re.search('reserve|pup|physically|non-football',s,re.I):return 'ir'
            if s!='Active' or st!='DEV':return ''
        return '' if st in('ACT','INA') else 'ir' if st in('RES','PUP','NFI','SUS') else 'off'
    og=old.get('g') or {};g={}
    for u in B['up']:
        a,h=u['k'].split('@');o=og.get(u['k'])
        if u['fin'] and o and o.get('wk')==u['wk']:g[u['k']]=o;continue   # game over: keep what the page said before it
        m={}
        for d,off in((a,h),(h,a)):
            D,O=B['base'][d],B['base'][off]
            rc=[x for x in O['rc'] if not gone(off,x['n'],x['st']) and (x['lw']>=O['lw']-4 or key(x['n']) in inj.get(off,{}))]
            wr=[x for x in rc if x['p']=='WR'][:3];te=next((x for x in rc if x['p']=='TE'),None)
            sl=sorted(wr,key=lambda x:-x['s']);sw=[]
            if sl:sw=[sl[0]['n']] if len(sl)==1 or sl[0]['s']-sl[1]['s']>=CLEAR else [x['n'] for x in sl[:2]]
            ou=[x['n'] for x in sorted(sl[1:] or sl,key=lambda x:-x['tg'])]
            by={x['id']:x for x in D['db']};start={};used=set()
            for s,p,n in D['ch']:               # first healthy man at each spot
                x=by.get(p)
                if s not in start and p not in used and not gone(d,n,x['st'] if x else 'ACT'):start[s]=(p,n);used.add(p)
            cur={p:s for s,(p,n) in start.items()};listed={}
            for s,p,n in D['ch']:listed.setdefault(p,s)
            M={}
            for x in D['db']:
                k=key(x['n'])
                if not x['g']:M[k]=['x','off'];continue
                q=gone(d,x['n'],x['st'])
                if q:M[k]=['x',q];continue
                s=cur.get(x['id']);
                if not s:
                    s=listed.get(x['id']) or ('NB' if x['c'][1]>=max(x['c']) else 'LCB' if x['c'][0]>=max(x['c']) else 'SS')
                    if x['r']<.5:
                        f=start.get(s);M[k]=['b',f[1] if f else ''];continue
                z=SPOT[s]
                M[k]=[z]+(ou if z=='o' else sw if z=='s' else [te['n']] if te else [])
            m[d]=M
        g[u['k']]=dict(wk=u['wk'],m=m)
    return g

try:old=json.load(open(OUT))
except Exception:old={}
if QUICK:
    if not old.get('base'):print('nothing built yet');sys.exit(0)
    B={k:old[k] for k in('season','thru','dc','base','up')}
else:B=build()
new=dict(B,g=matchups(B,old))
new['sp']={t:{key(x['n']):x['c'] for x in v['db']} for t,v in B['base'].items()}
if {k:v for k,v in old.items() if k!='ts'}==json.loads(json.dumps(new)):print('No change');sys.exit(0)
new['ts']=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
os.makedirs('data',exist_ok=True);json.dump(new,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
print('Wrote',OUT,os.path.getsize(OUT),'season',new['season'],'through week',new['thru'],'charts',new['dc'],'games',len(new['g']))
