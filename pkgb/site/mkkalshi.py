# Kalshi prices -> odds.json (free public market data, no key). Runs after mkodds.py.
# Kalshi prices are probabilities (0.62 = 62%). Over/Yes uses the ask (what it costs to buy), Under/No uses 1 - bid.
# Converted to American odds and stored in the same shape the site reads from The Odds API, with book "Kalshi".
import json, urllib.request, time, datetime, sys
API='https://api.elections.kalshi.com/trade-api/v2/'
def get(path):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(API+path,headers={'Accept':'application/json'}),timeout=25) as r: return json.load(r)
        except Exception as e:
            err=e;time.sleep(1.5)
    raise err
def markets(series):
    out=[];cur=''
    for _ in range(20):
        d=get(f'markets?series_ticker={series}&status=open&limit=1000'+(f'&cursor={cur}' if cur else ''))
        out+=d.get('markets',[]);cur=d.get('cursor') or ''
        if not cur:break
    return out
def am(p):
    if p is None or p<=0.01 or p>=0.99: return None
    return round(-100*p/(1-p)) if p>=0.5 else round(100*(1-p)/p)
f=lambda x:float(x) if x not in (None,'') else None
NBA={'ATL':('ATL','Atlanta Hawks'),'BOS':('BOS','Boston Celtics'),'BKN':('BKN','Brooklyn Nets'),'CHA':('CHA','Charlotte Hornets'),'CHI':('CHI','Chicago Bulls'),'CLE':('CLE','Cleveland Cavaliers'),
 'DAL':('DAL','Dallas Mavericks'),'DEN':('DEN','Denver Nuggets'),'DET':('DET','Detroit Pistons'),'GSW':('GS','Golden State Warriors'),'HOU':('HOU','Houston Rockets'),'IND':('IND','Indiana Pacers'),
 'LAC':('LAC','LA Clippers'),'LAL':('LAL','Los Angeles Lakers'),'MEM':('MEM','Memphis Grizzlies'),'MIA':('MIA','Miami Heat'),'MIL':('MIL','Milwaukee Bucks'),'MIN':('MIN','Minnesota Timberwolves'),
 'NOP':('NO','New Orleans Pelicans'),'NYK':('NY','New York Knicks'),'OKC':('OKC','Oklahoma City Thunder'),'ORL':('ORL','Orlando Magic'),'PHI':('PHI','Philadelphia 76ers'),'PHX':('PHX','Phoenix Suns'),
 'POR':('POR','Portland Trail Blazers'),'SAC':('SAC','Sacramento Kings'),'SAS':('SA','San Antonio Spurs'),'TOR':('TOR','Toronto Raptors'),'UTA':('UTAH','Utah Jazz'),'WAS':('WSH','Washington Wizards')}
NFL={'ARI':'Arizona Cardinals','ATL':'Atlanta Falcons','BAL':'Baltimore Ravens','BUF':'Buffalo Bills','CAR':'Carolina Panthers','CHI':'Chicago Bears','CIN':'Cincinnati Bengals','CLE':'Cleveland Browns',
 'DAL':'Dallas Cowboys','DEN':'Denver Broncos','DET':'Detroit Lions','GB':'Green Bay Packers','HOU':'Houston Texans','IND':'Indianapolis Colts','JAC':'Jacksonville Jaguars','JAX':'Jacksonville Jaguars',
 'KC':'Kansas City Chiefs','LV':'Las Vegas Raiders','LAC':'Los Angeles Chargers','LAR':'Los Angeles Rams','LA':'Los Angeles Rams','MIA':'Miami Dolphins','MIN':'Minnesota Vikings','NE':'New England Patriots',
 'NO':'New Orleans Saints','NYG':'New York Giants','NYJ':'New York Jets','PHI':'Philadelphia Eagles','PIT':'Pittsburgh Steelers','SEA':'Seattle Seahawks','SF':'San Francisco 49ers','TB':'Tampa Bay Buccaneers',
 'TEN':'Tennessee Titans','WAS':'Washington Commanders'}
NHL={'ANA':'Anaheim Ducks','BOS':'Boston Bruins','BUF':'Buffalo Sabres','CAR':'Carolina Hurricanes','CBJ':'Columbus Blue Jackets','CGY':'Calgary Flames','CHI':'Chicago Blackhawks','COL':'Colorado Avalanche',
 'DAL':'Dallas Stars','DET':'Detroit Red Wings','EDM':'Edmonton Oilers','FLA':'Florida Panthers','LA':'Los Angeles Kings','MIN':'Minnesota Wild','MTL':'Montreal Canadiens','NJ':'New Jersey Devils',
 'NSH':'Nashville Predators','NYI':'New York Islanders','NYR':'New York Rangers','OTT':'Ottawa Senators','PHI':'Philadelphia Flyers','PIT':'Pittsburgh Penguins','SEA':'Seattle Kraken','SJ':'San Jose Sharks',
 'STL':'St Louis Blues','TB':'Tampa Bay Lightning','TOR':'Toronto Maple Leafs','UTA':'Utah Mammoth','VAN':'Vancouver Canucks','VGK':'Vegas Golden Knights','WPG':'Winnipeg Jets','WSH':'Washington Capitals'}
TEAMS={'nba':{k:v[1] for k,v in NBA.items()},'nfl':NFL,'nhl':NHL}
PROPS={'nba':{'KXNBAPTS':'pts','KXNBAREB':'reb','KXNBAAST':'ast','KXNBA3PT':'tpm','KXNBAPRA':'pra'},
       'nfl':{'KXNFLRECYDS':'rcy','KXNFLRSHYDS':'ry','KXNFLPASSYDS':'py','KXNFLREC':'rec'},
       'nhl':{'KXNHLGOAL':'g','KXNHLPTS':'pts','KXNHLAST':'a'}}
GAME={'nba':('KXNBAGAME','KXNBASPREAD','KXNBATOTAL'),'nfl':('KXNFLGAME','KXNFLSPREAD','KXNFLTOTAL'),'nhl':('KXNHLGAME','KXNHLSPREAD','KXNHLTOTAL')}
now=datetime.datetime.now(datetime.timezone.utc)
def split_codes(sp,ev):
    """'KXNBAGAME-26NOV30LALHOU' -> ('LAL','HOU'): away then home"""
    s=ev.split('-')[1][7:];T=TEAMS[sp]
    for i in range(2,5):
        a,h=s[:i],s[i:]
        if a in T and h in T: return a,h
    return None,None
def build(sp):
    g={};p={}
    gs,ss,ts=GAME[sp]
    try: M=markets(gs)
    except Exception as e: print('kalshi',gs,'failed',e);M=[]
    for m in M:
        ev=m['event_ticker'];a,h=split_codes(sp,ev)
        if not a:continue
        t=m.get('occurrence_datetime') or m.get('expected_expiration_time')
        try: tt=datetime.datetime.fromisoformat(t.replace('Z','+00:00'))-datetime.timedelta(hours=3)
        except Exception: continue
        if tt<now-datetime.timedelta(hours=4) or tt>now+datetime.timedelta(days=3):continue
        G=g.setdefault(ev.split('-')[1],{'id':'k'+ev.split('-')[1],'a':TEAMS[sp][a],'h':TEAMS[sp][h],'t':tt.strftime('%Y-%m-%dT%H:%M:%SZ'),'ac':a,'hc':h})
        side='a' if m['ticker'].endswith('-'+a) else 'h' if m['ticker'].endswith('-'+h) else None
        o=am(f(m.get('yes_ask_dollars')))
        if side and o is not None: G.setdefault('ml',{})[side]=[o,'Kalshi']
    for series,kind in ((ss,'sp'),(ts,'tot')):
        try: M=markets(series)
        except Exception as e: print('kalshi',series,'failed',e);continue
        by={}
        for m in M: by.setdefault(m['event_ticker'].split('-')[1],[]).append(m)
        for key,L in by.items():
            G=g.get(key)
            if not G:continue
            def mid(m):
                b,a_=f(m.get('yes_bid_dollars')),f(m.get('yes_ask_dollars'))
                return None if b is None or a_ is None else (b+a_)/2
            L=[m for m in L if mid(m) is not None and m.get('floor_strike') is not None]
            if kind=='tot':
                if not L:continue
                m=min(L,key=lambda m:abs(mid(m)-.5));ln=m['floor_strike']
                o,u=am(f(m['yes_ask_dollars'])),am(1-f(m['yes_bid_dollars']))
                if o and u: G['tot']={'o':[ln,o,'Kalshi',1],'u':[ln,u,'Kalshi',1]}
            else:
                # spread ladders are per team ("X wins by over N.5"); use the favorite's ladder near 50%
                fav=None
                if G.get('ml'):
                    fav='a' if (G['ml'].get('a',[0])[0] or 0)<(G['ml'].get('h',[0])[0] or 0) else 'h'
                code=G['ac'] if fav=='a' else G['hc']
                LL=[m for m in L if m['ticker'].split('-')[-1].rstrip('0123456789')==code]
                if not LL:continue
                m=min(LL,key=lambda m:abs(mid(m)-.5));ln=m['floor_strike']
                o,u=am(f(m['yes_ask_dollars'])),am(1-f(m['yes_bid_dollars']))
                if not(o and u):continue
                other='h' if fav=='a' else 'a'
                G['sp']={fav:[-ln,o,'Kalshi',1],other:[ln,u,'Kalshi',1]}
    # player props: ladders "Name: N+"; main line = the rung closest to 50%
    for series,mk in PROPS[sp].items():
        try: M=markets(series)
        except Exception as e: print('kalshi',series,'failed',e);continue
        by={}
        for m in M:
            nm=(m.get('title') or '').split(':')[0].strip()
            if not nm or m.get('floor_strike') is None:continue
            by.setdefault(nm,[]).append(m)
        for nm,L in by.items():
            def mid(m):
                b,a_=f(m.get('yes_bid_dollars')),f(m.get('yes_ask_dollars'))
                return None if b is None or a_ is None or a_-b>0.10 else (b+a_)/2   # skip rungs without a real two-sided market (bid-ask gap over 10 cents)
            LL=[m for m in L if mid(m) is not None]
            if not LL:continue
            if sp=='nhl':
                # hockey props are mostly "1+" (anytime goal / point / assist): use the 0.5 rung when it trades
                m=next((x for x in LL if x['floor_strike']==0.5),None) or min(LL,key=lambda m:abs(mid(m)-.5));ln=m['floor_strike']
                if not .04<=mid(m)<=.96:continue
            else:
                m=min(LL,key=lambda m:abs(mid(m)-.5));ln=m['floor_strike']
                if not .25<=mid(m)<=.75:continue          # no rung near even money: no usable main line
            o,u=am(f(m['yes_ask_dollars'])),am(1-f(m['yes_bid_dollars']))
            if o is None or u is None:continue
            ev=m['event_ticker'].split('-')[1]
            p[nm.lower()+'|'+mk]={'l':ln,'n':1,'bk':[['Kalshi',o,u]],'x':g.get(ev,{}).get('id',''),'o':o,'ob':'Kalshi','u':u,'ub':'Kalshi',
                'alt':sorted(x['floor_strike'] for x in LL if x['floor_strike']!=ln),
                'lad':{str(x['floor_strike']):[am(f(x['yes_ask_dollars'])),am(1-f(x['yes_bid_dollars']))] for x in LL}}
    for G in g.values(): G.pop('ac',None);G.pop('hc',None)
    return list(g.values()),p
try: O=json.load(open('odds.json'))
except Exception: O={'g':{},'p':{}}
O.setdefault('g',{});O.setdefault('p',{})
# The Odds API data is kept when it's fresh (under 12 h old); otherwise Kalshi replaces it. Kalshi always fills gaps.
def fresh():
    if O.get('ts') and O.get('ts')==O.get('kalshi'): return False   # last data was Kalshi itself: replace it with the new prices
    try: return (now-datetime.datetime.fromisoformat(str(O.get('ts')).replace('Z','+00:00'))).total_seconds()<12*3600
    except Exception: return False
FR=fresh();tot=0
# keep sportsbook NHL props from SportsGameOdds (mksgo.py, 2-hour task) for 26 h; mksgo.py refreshes them nightly
KEEP={}
try:
    if (now-datetime.datetime.fromisoformat(str(O.get('sgo')).replace('Z','+00:00'))).total_seconds()<26*3600:
        KEEP={k:v for k,v in O['p'].get('nhl',{}).items() if str(v.get('x','')).startswith('s')}
except Exception: pass
if not FR:
    for k in list(O['g']):O['g'][k]=[]
    for k in list(O['p']):O['p'][k]={}
for sp in ('nba','nfl','nhl'):
    try: G,P=build(sp)
    except Exception as e: print('kalshi',sp,'failed',e);continue
    if FR:
        O['p'][sp]={**P,**O['p'].get(sp,{})}
        have=O['g'].get(sp,[]);O['g'][sp]=have+[x for x in G if not any(y.get('h')==x['h'] and y.get('a')==x['a'] for y in have)]
    else:
        O['g'][sp]=G;O['p'][sp]=P
    tot+=len(P);print('kalshi',sp,'games',len(G),'props',len(P))
O['p'].setdefault('nhl',{}).update(KEEP)
O['kalshi']=now.strftime('%Y-%m-%dT%H:%M:%SZ')
if not FR: O['ts']=O['kalshi']
json.dump(O,open('odds.json','w'),separators=(',',':'))
