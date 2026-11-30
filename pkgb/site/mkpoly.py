# Polymarket NHL game lines -> odds.json (runs after mkkalshi.py). Free public data (gamma-api.polymarket.com), no key.
# Polymarket has moneyline, totals and puck lines for NHL games (no player props). For each game the better of the
# Kalshi and Polymarket price is kept on each side, labelled with its source.
import json, urllib.request, gzip, datetime
def get(u):
    for i in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={'Accept-Encoding':'gzip','Accept':'application/json','User-Agent':'Mozilla/5.0'}),timeout=30);b=r.read()
            if r.headers.get('Content-Encoding')=='gzip':b=gzip.decompress(b)
            return json.loads(b)
        except Exception as e: err=e
    raise err
def am(p):
    if p is None or p<=0.01 or p>=0.99: return None
    return round(-100*p/(1-p)) if p>=0.5 else round(100*(1-p)/p)
f=lambda x:float(x) if x not in (None,'') else None
now=datetime.datetime.now(datetime.timezone.utc)
lo=(now-datetime.timedelta(hours=6)).strftime('%Y-%m-%dT%H:%M:%SZ');hi=(now+datetime.timedelta(days=3)).strftime('%Y-%m-%dT%H:%M:%SZ')
NICK={'Ducks':'Anaheim Ducks','Bruins':'Boston Bruins','Sabres':'Buffalo Sabres','Hurricanes':'Carolina Hurricanes','Blue Jackets':'Columbus Blue Jackets','Flames':'Calgary Flames','Blackhawks':'Chicago Blackhawks',
 'Avalanche':'Colorado Avalanche','Stars':'Dallas Stars','Red Wings':'Detroit Red Wings','Oilers':'Edmonton Oilers','Panthers':'Florida Panthers','Kings':'Los Angeles Kings','Wild':'Minnesota Wild','Canadiens':'Montreal Canadiens',
 'Devils':'New Jersey Devils','Predators':'Nashville Predators','Islanders':'New York Islanders','Rangers':'New York Rangers','Senators':'Ottawa Senators','Flyers':'Philadelphia Flyers','Penguins':'Pittsburgh Penguins',
 'Kraken':'Seattle Kraken','Sharks':'San Jose Sharks','Blues':'St Louis Blues','Lightning':'Tampa Bay Lightning','Maple Leafs':'Toronto Maple Leafs','Utah':'Utah Mammoth','Mammoth':'Utah Mammoth','Canucks':'Vancouver Canucks',
 'Golden Knights':'Vegas Golden Knights','Jets':'Winnipeg Jets','Capitals':'Washington Capitals'}
def buy(m,i):
    """price to buy outcome i of a two-outcome market: ask for outcome 0, 1-bid for outcome 1"""
    b,a=f(m.get('bestBid')),f(m.get('bestAsk'))
    if b is None or a is None or a-b>0.06: return None
    return a if i==0 else 1-b
def mid(m):
    b,a=f(m.get('bestBid')),f(m.get('bestAsk'));return None if b is None or a is None else (a+b)/2
better=lambda x,y: x if y is None else y if x is None else max(x,y)   # higher American odds = better price
O=json.load(open('odds.json'));G=O.setdefault('g',{}).setdefault('nhl',[]);n=0
ev=get(f'https://gamma-api.polymarket.com/events?tag_slug=nhl&closed=false&limit=200&end_date_min={lo}&end_date_max={hi}')
for e in ev:
    if not str(e.get('slug','')).startswith('nhl-') or ' vs. ' not in e.get('title',''):continue
    an,hn=[NICK.get(x.strip()) for x in e['title'].split(' vs. ')]
    if not an or not hn:continue
    g=next((x for x in G if x.get('a')==an and x.get('h')==hn),None)
    if g is None:
        g={'id':'p'+e['slug'],'a':an,'h':hn,'t':e.get('endDate')};G.append(g)
    M=e.get('markets',[]);n+=1
    ml=next((m for m in M if m.get('sportsMarketType')=='moneyline'),None)
    if ml:
        oc=json.loads(ml.get('outcomes') or '[]')
        for i,nm in enumerate(oc):
            side='a' if NICK.get(nm)==an else 'h' if NICK.get(nm)==hn else None;o=am(buy(ml,i))
            if side and o is not None:
                cur=(g.setdefault('ml',{}).get(side) or [None])[0]
                if cur is None or o>cur: g['ml'][side]=[o,'Polymarket']
    tots=[m for m in M if m.get('sportsMarketType')=='totals' and mid(m) is not None and m.get('line') is not None]
    if tots:
        t=min(tots,key=lambda m:abs(mid(m)-.5));ln=float(t['line']);o,u=am(buy(t,0)),am(buy(t,1))
        cur=g.get('tot')
        if o and u:
            if not cur: g['tot']={'o':[ln,o,'Polymarket',1],'u':[ln,u,'Polymarket',1]}
            elif abs(cur['o'][0]-ln)<.01:
                if o>cur['o'][1]: cur['o']=[ln,o,'Polymarket',1]
                if u>cur['u'][1]: cur['u']=[ln,u,'Polymarket',1]
    # puck line -1.5 for the favorite
    if g.get('ml') and g['ml'].get('a') and g['ml'].get('h'):
        fav='a' if g['ml']['a'][0]<g['ml']['h'][0] else 'h';fn=an if fav=='a' else hn;dog='h' if fav=='a' else 'a'
        pl=next((m for m in M if m.get('sportsMarketType')=='spreads' and float(m.get('line') or 0)==-1.5 and NICK.get(json.loads(m.get('outcomes') or '[""]')[0])==fn),None)
        if pl:
            o,u=am(buy(pl,0)),am(buy(pl,1));cur=g.get('sp')
            if o and u:
                if not cur or fav not in cur: g['sp']={fav:[-1.5,o,'Polymarket',1],dog:[1.5,u,'Polymarket',1]}
                elif abs(abs(cur[fav][0])-1.5)<.01:
                    if o>cur[fav][1]: cur[fav]=[-1.5,o,'Polymarket',1]
                    if u>cur[dog][1]: cur[dog]=[1.5,u,'Polymarket',1]
O['poly']=now.strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump(O,open('odds.json','w'),separators=(',',':'))
print('polymarket nhl games',n)
