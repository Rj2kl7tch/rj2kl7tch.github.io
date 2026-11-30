# Scoreboard data: today's and recent games with live/final scores from The Odds API scores endpoint (2 credits per sport).
import os,json,urllib.request,datetime as dt,zoneinfo
K=os.environ.get('ODDS_API_KEY','');OUT='scores.json'
ET=zoneinfo.ZoneInfo('America/New_York')
NBA={'Atlanta Hawks':'ATL','Boston Celtics':'BOS','Brooklyn Nets':'BKN','Charlotte Hornets':'CHA','Chicago Bulls':'CHI','Cleveland Cavaliers':'CLE','Dallas Mavericks':'DAL','Denver Nuggets':'DEN','Detroit Pistons':'DET','Golden State Warriors':'GS','Houston Rockets':'HOU','Indiana Pacers':'IND','Los Angeles Clippers':'LAC','Los Angeles Lakers':'LAL','Memphis Grizzlies':'MEM','Miami Heat':'MIA','Milwaukee Bucks':'MIL','Minnesota Timberwolves':'MIN','New Orleans Pelicans':'NO','New York Knicks':'NY','Oklahoma City Thunder':'OKC','Orlando Magic':'ORL','Philadelphia 76ers':'PHI','Phoenix Suns':'PHX','Portland Trail Blazers':'POR','Sacramento Kings':'SAC','San Antonio Spurs':'SA','Toronto Raptors':'TOR','Utah Jazz':'UTAH','Washington Wizards':'WSH'}
NFL={'Arizona Cardinals':'ARI','Atlanta Falcons':'ATL','Baltimore Ravens':'BAL','Buffalo Bills':'BUF','Carolina Panthers':'CAR','Chicago Bears':'CHI','Cincinnati Bengals':'CIN','Cleveland Browns':'CLE','Dallas Cowboys':'DAL','Denver Broncos':'DEN','Detroit Lions':'DET','Green Bay Packers':'GB','Houston Texans':'HOU','Indianapolis Colts':'IND','Jacksonville Jaguars':'JAX','Kansas City Chiefs':'KC','Las Vegas Raiders':'LV','Los Angeles Chargers':'LAC','Los Angeles Rams':'LA','Miami Dolphins':'MIA','Minnesota Vikings':'MIN','New England Patriots':'NE','New Orleans Saints':'NO','New York Giants':'NYG','New York Jets':'NYJ','Philadelphia Eagles':'PHI','Pittsburgh Steelers':'PIT','San Francisco 49ers':'SF','Seattle Seahawks':'SEA','Tampa Bay Buccaneers':'TB','Tennessee Titans':'TEN','Washington Commanders':'WAS'}
NHL={'Anaheim Ducks':'ANA','Boston Bruins':'BOS','Buffalo Sabres':'BUF','Calgary Flames':'CGY','Carolina Hurricanes':'CAR','Chicago Blackhawks':'CHI','Colorado Avalanche':'COL','Columbus Blue Jackets':'CBJ','Dallas Stars':'DAL','Detroit Red Wings':'DET','Edmonton Oilers':'EDM','Florida Panthers':'FLA','Los Angeles Kings':'LAK','Minnesota Wild':'MIN','Montréal Canadiens':'MTL','Montreal Canadiens':'MTL','Nashville Predators':'NSH','New Jersey Devils':'NJ','New York Islanders':'NYI','New York Rangers':'NYR','Ottawa Senators':'OTT','Philadelphia Flyers':'PHI','Pittsburgh Penguins':'PIT','San Jose Sharks':'SJ','Seattle Kraken':'SEA','St Louis Blues':'STL','St. Louis Blues':'STL','Tampa Bay Lightning':'TB','Toronto Maple Leafs':'TOR','Utah Mammoth':'UTAH','Utah Hockey Club':'UTAH','Vancouver Canucks':'VAN','Vegas Golden Knights':'VGK','Washington Capitals':'WSH','Winnipeg Jets':'WPG'}
SPORTS=[('nba','basketball_nba',NBA),('nfl','americanfootball_nfl',NFL),('nhl','icehockey_nhl',NHL)]
old={}
if os.path.exists(OUT):
    try:old={g['id']:g for g in json.load(open(OUT))['games']}
    except Exception:pass
new={}
for sp,key,M in SPORTS:
    try:
        d=json.load(urllib.request.urlopen(f'https://api.the-odds-api.com/v4/sports/{key}/scores/?daysFrom=3&apiKey={K}',timeout=40))
    except Exception as e:
        print('scores failed',sp,e);continue
    for g in d:
        t=dt.datetime.fromisoformat(g['commence_time'].replace('Z','+00:00')).astimezone(ET)
        a,h=g['away_team'],g['home_team'];sc={x['name']:x['score'] for x in (g.get('scores') or [])}
        st='final' if g.get('completed') else ('live' if sc else 'up')
        new[g['id']]={'id':g['id'],'sp':sp,'d':t.strftime('%Y-%m-%d'),'t':t.strftime('%H:%M'),'a':M.get(a,a[:3].upper()),'h':M.get(h,h[:3].upper()),'an':a,'hn':h,'as':int(sc[a]) if a in sc else None,'hs':int(sc[h]) if h in sc else None,'st':st}
old.update(new)
cut=(dt.datetime.now(ET)-dt.timedelta(days=8)).strftime('%Y-%m-%d')
games=sorted([g for g in old.values() if g['d']>=cut],key=lambda g:(g['d'],g['t'],g['sp']))
json.dump({'asof':dt.datetime.now(ET).strftime('%Y-%m-%d %H:%M'),'games':games},open(OUT,'w'),separators=(',',':'))
print('scores',len(games),'games',sum(g['st']=='final' for g in games),'final')
