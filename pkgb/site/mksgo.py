# SportsGameOdds (free plan) NHL player props -> odds.json. Runs after mkkalshi.py / mkpoly.py.
# Needs env SGO_KEY (never store the key in a file). Free plan = 2,500 events a month, so only games starting
# in the next ~20 hours are pulled. Sportsbook lines (FanDuel, DraftKings, Caesars, ...) become the main line;
# a Kalshi price at the same line is added as one more book. Best over and best under are shown.
import json, os, sys, urllib.request, datetime
K=os.environ.get('SGO_KEY')
if not K: sys.exit('SGO_KEY not set: skipped')
now=datetime.datetime.now(datetime.timezone.utc)
def get(q):
    r=urllib.request.urlopen(urllib.request.Request('https://api.sportsgameodds.com/v2/events?'+q,headers={'x-api-key':K,'Accept':'application/json'}),timeout=40)
    return json.load(r)
iso=lambda t:t.strftime('%Y-%m-%dT%H:%M:%SZ')
ev=[];cur=''
for _ in range(5):
    d=get(f'leagueID=NHL&oddsAvailable=true&startsAfter={iso(now-datetime.timedelta(hours=1))}&startsBefore={iso(now+datetime.timedelta(hours=24))}&limit=25'+(f'&cursor={cur}' if cur else ''))
    ev+=d.get('data',[]);cur=d.get('nextCursor')
    if not cur:break
ST={'shots_onGoal':'sog','goals+assists':'pts','points':'g','assists':'a','blocks':'blk','hits':'hits'}
BN={'fanduel':'FanDuel','draftkings':'DraftKings','caesars':'Caesars','betmgm':'BetMGM','espnbet':'ESPN BET','bovada':'Bovada','unibet':'Unibet','pointsbet':'PointsBet','williamhill':'William Hill'}
ai=lambda s:int(str(s).replace('+','')) if s not in (None,'') else None
O=json.load(open('odds.json'));P=O.setdefault('p',{}).setdefault('nhl',{});n=0
for e in ev:
    pl=e.get('players',{});O_=e.get('odds',{})
    for k,o in O_.items():
        if o.get('periodID')!='game' or o.get('betTypeID')!='ou' or o.get('sideID')!='over' or o.get('statID') not in ST or not o.get('playerID'):continue
        u=O_.get(o.get('opposingOddID'),{});nm=(pl.get(o['playerID']) or {}).get('name')
        if not nm or o.get('bookOverUnder') is None:continue
        ln=float(o['bookOverUnder']);rows=[]
        for b,v in (o.get('byBookmaker') or {}).items():
            uv=(u.get('byBookmaker') or {}).get(b,{})
            if not v.get('available') or v.get('overUnder') is None or float(v['overUnder'])!=ln:continue
            if uv.get('overUnder') is not None and float(uv['overUnder'])!=ln: uv={}
            rows.append([BN.get(b,b.title()),ai(v.get('odds')),ai(uv.get('odds'))])
        if not rows:continue
        key=nm.lower().replace('.','')+'|'+ST[o['statID']];old=P.get(key)
        if old and old.get('bk') and abs(float(old.get('l',-1))-ln)<.01:
            rows+= [r for r in old['bk'] if r[0] not in [x[0] for x in rows]]
        os_=[r for r in rows if r[1] is not None];us=[r for r in rows if r[2] is not None]
        bo=max(os_,key=lambda r:r[1]) if os_ else None;bu=max(us,key=lambda r:r[2]) if us else None
        E={'l':ln,'n':len(rows),'bk':rows,'x':'s'+e.get('eventID',''),'t':(e.get('status') or {}).get('startsAt'),'o':bo[1] if bo else None,'ob':bo[0] if bo else '','u':bu[2] if bu else None,'ub':bu[0] if bu else ''}
        if old and old.get('lad'):
            E['lad']=old['lad'];E['alt']=sorted({float(x) for x in old['lad']}-{ln})
            r=old['lad'].get(str(ln))
            if r and not any(x[0]=='Kalshi' for x in rows):E['bk'].append(['Kalshi',r[0],r[1]]);E['n']+=1
        P[key]=E;n+=1
O['sgo']=iso(now)
json.dump(O,open('odds.json','w'),separators=(',',':'))
print('sportsgameodds nhl events',len(ev),'props',n)
