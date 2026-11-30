import json
D=open('simdata.json').read().replace('</','<\\/')
EH=open('../eh/out.json').read().replace('</','<\\/')
import os as _os
_nd=json.load(open('nfldata.json'))
# SEASON-ENDING: players marked Out in inj_manual.json are dropped from the NFL props lists
if _os.path.exists('inj_manual.json'):
    _gone={(t,r[0]) for t,rows in json.load(open('inj_manual.json')).items() for r in rows if r[2]=='Out'}
    _nd['players']=[p for p in _nd['players'] if (p['t'],p['n']) not in _gone]
_ij=json.load(open('inj.json'))['teams']
_nd['players']=[p for p in _nd['players'] if not any(r[0]==p['n'] and r[2]=='Out' for r in _ij.get(p['t'],[]))]
NFLD=json.dumps(_nd,separators=(',',':')).replace('</','<\\/'); NFLJS=open('nfl.js').read(); NHLJS=open('nhl.js').read(); FTJS=open('ft.js').read(); FNJS=open('finder.js').read(); TLJS=open('tools.js').read(); COVJS=open('cov.js').read(); ODJS=open('odds.js').read(); NEWS=(open('news.json').read() if __import__('os').path.exists('news.json') else '{}').replace('</','<\\/'); OHIST=(open('oddshist.json').read() if __import__('os').path.exists('oddshist.json') else '{}').replace('</','<\\/'); ODD=(open('odds.json').read() if __import__('os').path.exists('odds.json') else '{"g":{},"p":{}}').replace('</','<\\/'); LKJS=open('link.js').read(); CDJS=open('cards.js').read(); INJD=open('inj.json').read().replace('</','<\\/'); COVD=open('cov.json').read(); BLZD=open('blitz.json').read().replace('</','<\\/'); BLZJS=open('blitz.js').read(); SCD=(open('scores.json').read() if __import__('os').path.exists('scores.json') else '{"games":[]}').replace('</','<\\/'); SCJS=open('scores.js').read(); EVJS=open('ev.js').read(); BTJS=open('backtest.js').read(); MSJS=open('milestones.js').read(); TDJS=open('td.js').read();BETSJS=open('bets.js').read();GPJS=open('gp.js').read();NAV2JS=open('nav2.js').read(); DASHJS=open('dash.js').read(); S3JS=open('stage3.js').read(); S5JS=open('stage5.js').read(); PHOTOJS=open('photo.js').read();LIVEJS=open('live.js').read(); MVJS=open('moves.js').read(); ROIJS=open('roi.js').read(); NAV2B=None; SRCHJS=open('search.js').read();TEAMD=open('teamdata.json').read().replace('</','<\\/'); TDD=(open('tddata.json').read() if __import__('os').path.exists('tddata.json') else '{}').replace('</','<\\/'); MSD=(open('milestones.json').read() if __import__('os').path.exists('milestones.json') else '{}').replace('</','<\\/'); BTD=(open('backtest.json').read() if __import__('os').path.exists('backtest.json') else '{}').replace('</','<\\/'); RDJS=open('reorder.js').read(); DPD=open('deep.json').read().replace('</','<\\/'); DPJS=open('deep.js').read(); PH=(open('pickhist.json').read() if __import__('os').path.exists('pickhist.json') else '[]').replace('</','<\\/'); TRJS=open('track.js').read(); TOPD=open('topplays.json').read().replace('</','<\\/'); FBR=open('fbres.json').read().replace('</','<\\/'); ZJS=open('zones.js').read(); ZD=open('zones.json').read().replace('</','<\\/')
sim=open('sim.js').read(); app=open('app.js').read(); css=open('app.css').read(); XTJS=open('extras.js').read().replace('/*THEMES*/[]',open('themes.json').read()); RJ=open('rj.json').read().replace('</','<\\/'); REC=open('record.json').read().replace('</','<\\/')
def ico(p): return f'<svg viewBox="0 0 24 24" aria-hidden="true">{p}</svg>'
NAV=[('home','Home',ico('<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>')),
('props','Props',ico('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>')),
('matchups','Games',ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M3 12h4M17 12h4"/><circle cx="12" cy="12" r="2.5"/>')),
('milestones','Players',ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>')),
('parlay','My Parlay',ico('<path d="M6 3h12v18l-6-4-6 4z"/>'))]
NNAV=[('nhome','Home',NAV[0][2]),('nprops','Props',NAV[1][2]),('nmatch','Games',NAV[2][2]),('milestones','Players',NAV[3][2]),('parlay','My Parlay',NAV[4][2])]
HNAV=[('nhhome','Home',NAV[0][2]),('nhprops','Props',NAV[1][2]),('nhmatch','Games',NAV[2][2]),('milestones','Players',NAV[3][2]),('parlay','My Parlay',NAV[4][2])]
hnav=''.join(f'<button type="button" data-p="{k}" data-go="{k}" aria-label="{l}">{i}<span>{l}</span></button>' for k,l,i in HNAV)
nnav=''.join(f'<button type="button" data-p="{k}" data-go="{k}" aria-label="{l}">{i}<span>{l}</span></button>' for k,l,i in NNAV)
nav=''.join(f'<button type="button" data-p="{k}" data-go="{k}" aria-label="{l}">{i}<span>{l}</span></button>' for k,l,i in NAV)
def fig(k,c): return f'<figure><img src="img/{k}.jpg" alt="{c}" loading="lazy"><figcaption>{c}</figcaption></figure>'
html=f'''<title>RJ2KLTCH Sports Research</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800;900&family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Poppins:wght@500;700;800;900&family=Space+Grotesk:wght@500;700&family=Manrope:wght@500;700;800&family=Sora:wght@500;700;800&family=Outfit:wght@500;700;800;900&family=Rubik:wght@500;700;800;900&family=Montserrat:wght@500;700;800;900&family=Barlow+Condensed:wght@500;700;800;900&family=Oswald:wght@500;700&display=swap">
<style>{css}</style>
<div class="w">
<div class="top"><div class="tl"><button type="button" id="menubtn" class="menu" hidden aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><i class="pardot" id="pardot" hidden></i></button><div class="brand">RJ2KL7TCH</div></div><select id="sportsel" class="sportsel" aria-label="Sport"><option value="nba">NBA</option><option value="nfl">NFL</option><option value="nhl">NHL</option></select><div class="tr"><a class="cta" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Join <span class="lg">the </span>Discord</a><button type="button" class="gearbtn" data-go="settings" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></div></div>

<main id="pg-parlay" class="page" hidden>
<h1>My <span>Parlay</span></h1><p class="lead">Players you saved with the bookmark on any player card. Flip over or under, adjust the line and see the simulator's chance that every leg hits.</p>
<div id="parout"></div>
<p class="note">The hit chance multiplies each leg's simulator probability as if the legs were independent. Legs from the same game can be correlated. Research and entertainment only. 21+, please bet responsibly.</p>
</main>

<main id="pg-lines" class="page" hidden>
<h1>Paste <span>Lines</span></h1><p class="lead">Paste the real sportsbook prop lines and they replace the average-based lines on every player card, graph and simulator, for NBA and NFL. They stay saved in this browser.</p>
<div class="simbox"><label class="f" style="display:block"><span class="fl">One line per prop: Player, Market, Line</span><textarea id="pltext" rows="10" placeholder="James Cook, Rush Yds, 59.5&#10;Josh Allen, Pass Yds, 244.5&#10;Jalen Johnson, Points, 19.5" autocomplete="off" spellcheck="false"></textarea></label>
<div class="row2"><button class="btn alt" id="plex" type="button">Example</button><button class="btn alt" id="plclear" type="button">Clear</button><button class="btn" id="plsave" type="button">Save lines</button></div></div>
<div id="plmsg" aria-live="polite"></div><div id="plmiss"></div>
<p class="note">Markets I understand. NFL: pass yds, pass TDs, completions, rush yds, carries, rec yds, receptions, rush+rec, targets, anytime TD. NBA: points, rebounds, assists, threes, pts+reb+ast, pts+reb, pts+ast, reb+ast, steals, blocks, turnovers. Nicknames and "J. Cook" style names work when they match one player. Lines you change with the + and - buttons still override these for that player.</p>
</main>

<main id="pg-nhhome" class="page" hidden>
<h1>NHL <span>Research</span></h1><p class="sub">Skater props and matchups for <b id="nhday"></b>. Times are Eastern.</p><div class="scorebox"></div>
<div class="stat3" id="nhstats"></div>
<h2>Games</h2><p class="lead">Tap Props to see that game's skater props.</p><div class="slate" id="nhslate"></div>
</main>
<main id="pg-nhprops" class="page" hidden>
<div id="nhwrap">
<h1>NHL Skater <span>Props</span></h1><button class="btn alt fbtn" type="button" data-go="finder">Filter props ▾</button><p class="sub" id="nhcount"></p>
<div class="scroll" id="nhmseg"></div>
<div class="ctl" style="grid-template-columns:1fr 1fr"><select id="nhgame" aria-label="Game"></select><select id="nhsort" aria-label="Sort"></select><input id="nhsearch" class="srch" type="search" placeholder="Search player" aria-label="Search player" style="grid-column:1/-1"></div>
<div id="nhlist"></div><div class="row2"><button class="btn alt" id="nhmore" type="button" hidden>Show more</button></div>
<p class="note">Lines are Kalshi or sportsbook lines when posted, otherwise each player's blended average. Projections blend season, last-10 and last-5 form and adjust for how many shots, points, hits or blocks the opponent allows per game. Skaters only; goalies are not included yet.</p>
</div>
<div id="nhdetail" hidden></div>
</main>
<main id="pg-check" class="page" hidden>
<h1>My <span>5 Steps</span></h1><p class="lead">Props that pass 4 or 5 of your steps: matchup, role, hit rate, supporting cast and game total.</p>
<div id="ckout"></div>
<p class="note">Research and entertainment only. 21+, please bet responsibly.</p>
</main>

<main id="pg-roi" class="page" hidden>
<h1>Best <span>ROI</span></h1><p class="lead">Tonight's props ranked by expected return at the best posted price.</p>
<div id="roiout"></div>
<p class="note">Expected return is an estimate, not a promise. Research and entertainment only. 21+, please bet responsibly.</p>
</main>

<main id="pg-moves" class="page" hidden>
<h1>Line <span>Moves</span></h1><p class="lead">The props and games whose line or price moved most today, from the odds checks every 2 hours.</p>
<div id="mvout"></div>
</main>

<main id="pg-nhroi" class="page" hidden>
<h1>Best <span>ROI</span></h1><p class="lead">Tonight's NHL props ranked by expected return at the best FanDuel, DraftKings, Caesars or Kalshi price, plus which supporting stats back each play.</p>
<div id="nhroiout"></div>
<p class="note">Expected return is an estimate, not a promise. Research and entertainment only. 21+, please bet responsibly.</p>
</main>

<main id="pg-nhsim" class="page" hidden>
<h1>NHL <span>Simulator</span></h1><p class="lead">Simulate a game's score, total and puck line. Sportsbook lines fill in when they are loaded.</p>
<div class="simbox"><div class="form"><label class="f">Game<select id="hgame"></select></label><label class="f">Game total<input id="htot" type="text" inputmode="decimal" autocomplete="off"></label><label class="f"><span id="hlsp">Home puck line</span><input id="hsp" type="text" inputmode="decimal" autocomplete="off"></label></div>
<div class="row2"><div class="segs" id="hsn" role="group" aria-label="Simulations"></div><button class="btn" id="hrun" type="button">Run simulation</button></div><div id="hbk"></div><div id="hres" aria-live="polite"></div></div>
</main>

<main id="pg-nhmatch" class="page" hidden>
<h1>NHL <span>Matchups</span></h1><p class="lead">Softest and toughest defenses on tonight's slate, by what each allows to opposing skaters per game. Rank 1 = fewest allowed.</p>
<div class="scroll" id="nhmm"></div><div id="nhmmout"></div>
</main>
<main id="pg-wnhome" class="page" hidden>
<h1>WNBA <span>Research</span></h1><p class="lead">The WNBA is in its off-season. Props, matchups and the simulator come back for the 2027 season, which starts in May.</p>
<div class="empty">In the meantime, switch to NBA, NFL or NHL from the menu at the top.</div>
</main>
<main id="pg-finder" class="page" hidden>
<h1>Prop <span>Finder</span></h1><p class="lead">Filter every prop by market, game, over or under, matchup and hit rate to find the best spots.</p><div id="fnout"></div>
</main>
<main id="pg-mlhome" class="page" hidden>
<h1>MLB <span>Research</span></h1><p class="lead">Baseball is in its off-season. The 2027 season starts in late March, and MLB props, matchups and the simulator will be here then.</p>
<div class="empty">Switch to NBA, NFL or NHL from the menu at the top for tonight's props.</div>
</main>
<main id="pg-three" class="page" hidden>
<h1>Tonight's <span>3 to Watch</span></h1><p class="lead">The three highest-graded plays for the sport you picked, with last-10 form and simulator chance.</p><div id="thout"></div>
<div id="thtrk"></div>
</main>
<main id="pg-alerts" class="page" hidden><h1>Alerts <span>Center</span></h1><p class="lead">Plays that pass your steps, injury news on your players, streaks and line moves.</p><div id="alertout"></div></main>
<main id="pg-brief" class="page" hidden><h1>Daily <span>Briefing</span></h1><div id="briefout"></div></main>
<main id="pg-injimp" class="page" hidden><h1>Injury <span>Impact</span></h1><p class="lead">Who's out today and which teammates have produced more without them.</p><div id="injout"></div></main>
<main id="pg-watch" class="page" hidden><h1>My <span>Watchlist</span></h1><div id="watchout"></div></main>
<main id="pg-board" class="page" hidden><h1>Leader<span>board</span></h1><div id="boardout"></div></main>
<main id="pg-player" class="page" hidden><h1>Player <span>Profile</span></h1><div id="profout"></div></main>
<main id="pg-ptable" class="page" hidden><h1>Props <span>Table</span></h1><p class="lead">Every posted prop with L5/L10/L15 hit rates, home/away splits, break-even, model chance, EV and a value grade.</p><div id="ptout"></div></main>
<main id="pg-h2h" class="page" hidden><h1>Side <span>by Side</span></h1><p class="lead">Both teams' numbers next to each other, with the better side in green.</p><div id="h2hout"></div></main>
<main id="pg-evcalc" class="page" hidden><h1>EV <span>Calculator</span></h1><p class="lead">Break-even, no-vig price and expected value for any bet.</p><div id="evcout"></div></main>
<main id="pg-compare" class="page" hidden>
<h1>Player <span>Compare</span></h1><p class="lead">Pick a stat and two players to see them side by side.</p><div id="cmpout"></div>
</main>
<main id="pg-slate" class="page" hidden>
<h1>Slate <span>View</span></h1><p class="lead">Every game on one page: the best props in the game you pick.</p><div id="slout"></div>
</main>

<main id="pg-pod" class="page" hidden>
<h1>Prop of the <span>Day</span></h1><p class="sub" id="podsub"></p>
<p class="lead">The highest-graded play on the slate: simulator chance, last-10 hit rate and matchup, scored out of 100. Lines are model lines until you paste real ones.</p>
<div id="podout"></div>
<div id="podtrk"></div>
<p class="note">Research and entertainment only, not betting advice. 21+, please bet responsibly.</p>
</main>

<main id="pg-streaks" class="page" hidden>
<h1>Streak <span>Finder</span></h1><p class="lead">Players on a run over or under today's line.</p>
<div id="stkout"></div>
</main>

<main id="pg-teammate" class="page" hidden>
<h1>Teammate <span>Out Boost</span></h1><p class="lead">Who goes up when a teammate sits.</p>
<div id="tmout"></div>
</main>

<main id="pg-builder" class="page" hidden>
<h1>Parlay <span>Builder</span></h1><p class="lead">Pick the number of legs and get a suggested parlay.</p>
<div id="blout"></div>
</main>

<main id="pg-corr" class="page" hidden>
<h1>Correlated <span>Ideas</span></h1><p class="lead">Teammate props that tend to hit together.</p>
<div id="crout"></div>
</main>

<main id="pg-dvp" class="page" hidden>
<h1>Defense vs <span>Position</span></h1><p class="lead">Where each defense is soft or tough.</p>
<div id="dvout"></div>
</main>

<main id="pg-pace" class="page" hidden>
<h1>Pace & <span>Totals</span></h1><p class="lead">Projected score and total for every game.</p>
<div id="pcout"></div>
</main>

<main id="pg-role" class="page" hidden>
<h1>Minutes & <span>Usage</span></h1><p class="lead">Roles growing or shrinking.</p>
<div id="rlout"></div>
</main>

<main id="pg-psplit" class="page" hidden>
<h1>Player <span>Splits</span></h1><p class="lead">Home, away, rest and head-to-head.</p>
<div id="spout"></div>
</main>

<main id="pg-ev" class="page" hidden>
<h1>+EV <span>Props</span></h1><p class="lead">Every prop with a posted book line, scored by the 1,500-game simulator at that exact line against the best price on the board. Projections are estimates, not guarantees.</p><div id="evout" aria-live="polite"></div>
</main>
<main id="pg-td" class="page" hidden>
<h1><span>TD Finder</span></h1><p class="lead">Who is most likely to score an NFL touchdown this week, built from red zone and goal-line looks, what the defense gives up to his position, and his team's expected points.</p><div id="tdout" aria-live="polite"></div><script type="application/json" id="tddata">{TDD}</script>
</main>
<main id="pg-live" class="page" hidden><h1>Live <span>Signals</span></h1><p class="lead">Games in progress, and the players and totals running well ahead of or behind their line.</p><div id="liveout"></div></main>
<main id="pg-milestones" class="page" hidden>
<h1><span>Milestones</span></h1><p class="lead">Players closing in on round-number marks: career catches, yards, points, goals, and 1,000-yard seasons. Updated every day.</p><div id="msout" aria-live="polite"></div><script type="application/json" id="msdata">{MSD}</script>
</main>
<main id="pg-backtest" class="page" hidden>
<h1><span>Backtest</span></h1><p class="lead">How the simulator's probabilities held up on this season's past games, and how my posted picks have done.</p><div id="btout" aria-live="polite"></div><script type="application/json" id="btdata">{BTD}</script>
</main>
<main id="pg-topplays" class="page" hidden>
<h1>My <span>Top Plays</span></h1><p class="lead">My best play each day, with my record and the Discord post.</p><div id="topout"></div><script type="application/json" id="topdata">{TOPD}</script>
</main>
<main id="pg-plays" class="page" hidden>
<h1>My <span>Bets</span></h1><p class="lead">Save any bet: player props, touchdowns, spreads, over/unders, moneylines and parlays. Mark each one Win, Loss or Push and your record and profit update.</p>
<div id="plout"></div>
</main>

<main id="pg-settings" class="page" hidden>
<h1><span>Settings</span></h1><p class="lead">Pick a color theme and a graph style. They apply to the whole site and are remembered on this device.</p>
<div id="setout"></div>
</main>

<main id="pg-record" class="page" hidden>
<h1>My <span>Record</span></h1><p class="lead">Every play I post, win or lose, at one unit ($10) each.</p>
<div id="recout"></div>
<script type="application/json" id="recdata">{REC}</script>
<p class="note">Profit uses the odds posted with each play. Past results do not predict future ones.</p>
</main>

<main id="pg-nhome" class="page" hidden>
<h1>NFL <span>Research</span></h1><p class="sub">Player props, matchups and simulations for <b id="nweek"></b>. Times are Eastern.</p><div class="scorebox"></div>
<div class="rjnote" id="rjnoteN"><div class="rjh"><img class="rjav" alt="RJ" src="data:image/jpeg;base64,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"><b>A note from RJ</b></div><p></p><a class="btn alt" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Rj2kl7tch</a></div><div class="stat3" id="nstats"></div>
<h2>Games</h2><p class="lead">Tap Props or Sim on a game. Spreads and totals come from a public schedule feed and can differ from your sportsbook.</p><div class="slate" id="nslate"></div>
<div class="row2" style="margin-top:12px"><button class="btn alt" type="button" data-go="nmatch">See matchups</button><button class="btn" type="button" data-go="nprops">Open player props</button></div>
</main>

<main id="pg-nprops" class="page" hidden>
<div id="nwrap">
<h1>NFL Player <span>Props</span></h1><button class="btn alt fbtn" type="button" data-go="finder">Filter props ▾</button><p class="sub" id="ncount"></p>
<div class="scroll" id="nmseg"></div>
<div class="ctl" style="grid-template-columns:1fr 1fr"><select id="ngame" aria-label="Game"></select><select id="nsort" aria-label="Sort"></select><input id="nsearch" class="srch" type="search" placeholder="Search player" aria-label="Search player" style="grid-column:1/-1"></div>
<div id="nlist"></div><div class="row2"><button class="btn alt" id="nmore" type="button" hidden>Show more</button></div>
<p class="note">Lines default to each player's blended average and no sportsbook lines are shown. Projections use the player's season, last-5 and last-3 form, the opponent's rank against his position and a small game-script adjustment from the spread and total. Season data through the latest completed week.</p>
</div>
<div id="ndetail" hidden></div>
</main>

<main id="pg-nmatch" class="page" hidden>
<h1>NFL <span>Matchups</span></h1><p class="lead">Softest and toughest defenses on this week's slate, by what each defense allows per game to a position. Rank 1 = toughest of 32.</p>
<div class="scroll" id="mmseg"></div><div id="mmout"></div>
</main>

<main id="pg-ntrend" class="page" hidden>
<h1>NFL Trending <span>Up</span></h1><p class="lead">Players whose recent usage and production are up or down against their season average.</p>
<div class="segs" id="ttw" role="group" aria-label="Window"></div>
<div class="ctl" style="grid-template-columns:1fr 1fr;margin-top:10px"><select id="ttsort" aria-label="Stat"></select><select id="ttdir" aria-label="Direction"><option value="up">Trending up</option><option value="down">Trending down</option></select></div>
<div id="ttout"></div>
</main>

<main id="pg-nsim" class="page" hidden>
<h1>NFL <span>Simulator</span></h1><p class="lead">Simulate a game's score, total and spread. For a player prop, open him in Player Props and tap Simulate.</p>
<div class="simbox"><div class="form"><label class="f">Game<select id="sgame"></select></label><label class="f">Total<input id="stot" type="text" inputmode="decimal" autocomplete="off"></label><label class="f">Home spread<input id="ssp" type="text" inputmode="decimal" autocomplete="off"></label></div>
<div class="row2"><div class="segs" id="ssn" role="group" aria-label="Simulations"></div><button class="btn" id="srun" type="button">Run simulation</button></div><div id="sres" aria-live="polite"></div></div>
</main>

<main id="pg-home" class="page">
<h1>RJ2KLTCH <span>Sports</span> Research</h1><p class="sub">NBA matchup data, player props and 10,000-game simulations.</p><div class="scorebox"></div>
<div class="rjnote" id="rjnote"><div class="rjh"><img class="rjav" alt="RJ" src="data:image/jpeg;base64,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"><b>A note from RJ</b></div><p></p><a class="btn alt" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Rj2kl7tch</a></div><div class="stat3" id="hstats"></div>
<h2>Tonight's slate</h2><p class="lead">Tap a game to see its player props. Times are Eastern.</p><div class="slate" id="slate"></div>
<h2>Best and worst spot by stat</h2><p class="lead">The single easiest and hardest matchup for each market.</p><div id="htop"></div>
<div class="row2" style="margin-top:12px"><button class="btn alt" type="button" data-go="matchups">See all matchups</button><button class="btn" type="button" data-go="props">Open player props</button></div>
</main>

<main id="pg-props" class="page" hidden>
<div id="phead"><h1>Player <span>Props</span></h1><p class="sub" id="pcount"></p><button class="btn alt fbtn" type="button" data-go="finder">Filter props ▾</button></div>
<div id="pctl"><div class="scroll" id="mkts"></div>
<div class="ctl"><select id="pgame" aria-label="Game"></select><select id="psort" aria-label="Sort"></select><input id="psearch" class="srch" type="search" placeholder="Search player" aria-label="Search player"></div></div>
<div id="plist"></div><div id="pdetail" hidden></div>
</main>

<main id="pg-trends" class="page" hidden>
<h1>Trending <span>Up</span></h1><p class="lead">Players whose usage, shots, rebound chances, potential assists and stats are up over their recent games versus their season average (through Nov 18).</p>
<div class="segs" id="tw" role="group" aria-label="Recent games window"></div>
<div class="ctl" style="grid-template-columns:1fr 1fr;margin-top:10px"><select id="tsort" aria-label="Sort by"></select><select id="tdir" aria-label="Direction"><option value="up">Trending up</option><option value="down">Trending down</option></select></div>
<div id="tout" aria-live="polite"></div>
<p class="note">Compares each player's average over his last N games with his season average. Rebound chances and potential assists are box-score estimates (true tracking data isn't available). Tiny gaps are noise, so a player needs more games than the window and at least 20 minutes a night to show.</p>
</main>

<main id="pg-splits" class="page" hidden>
<h1>Matchup <span>Splits</span></h1><p class="lead">How a player does against defenses like tonight's, at tonight's minutes, and how similar players have done against this team.</p>
<div class="ctl" style="grid-template-columns:1fr 1fr"><select id="spgame" aria-label="Game"></select><select id="spplayer" aria-label="Player"></select></div>
<div id="spout" aria-live="polite"></div>
<p class="note">Defense type uses the opponent's rank in the stat: toughest 1-10, middle 11-20, softest 21-30 (ranks at the time of each game). The small number under each average is how many games it is based on. "~min" means games within 4 minutes of his projected minutes. Small samples swing a lot, so check the game counts. Season data through Nov 18.</p>
</main>


<main id="pg-ndeep" class="page" hidden>
<h1>Deep <span>Data</span></h1><p class="lead">Everything beyond the box score for each game: snaps and depth, QB pressure, drops and rushing extras, and secondary coverage. 2026 season to date.</p>
<div class="ctl" style="grid-template-columns:1fr"><select id="dpgame" aria-label="Game"></select></div>
<div class="segs" id="dptabs" role="group" aria-label="Section" style="margin-bottom:10px"></div>
<div id="ndeepout" aria-live="polite"></div>
<p class="note">Sources: nflverse snap counts, depth charts and PFR advanced stats, plus the nflverse schedule file. Through the latest completed week. Small samples early in a player's season swing a lot.</p>
</main>

<main id="pg-nblitz" class="page" hidden>
<h1>Blitz <span>Splits</span></h1><p class="lead">How often each defense sends 5 or more rushers, how that works for them, and which QBs and receivers do better against it. 2026 season to date.</p>
<div class="ctl" style="grid-template-columns:1fr"><select id="blgame" aria-label="Game"></select></div>
<div id="nblitzout" aria-live="polite"></div>
<p class="note">Built from every charted 2026 dropback through the latest completed week (FTN charting pass-rusher counts). Blitz means 5 or more pass rushers. Yds/tgt compares a receiver's blitzed targets to his other targets; samples are small, so treat big swings with care. Passer rating is the NFL formula.</p>
</main>

<main id="pg-fb" class="page" hidden>
<h1>First <span>Basket</span></h1><p class="lead">Who wins the tip, who scores first and how, for each game. From every play of the season so far (through Nov 18).</p>
<div class="ctl" style="grid-template-columns:1fr 1fr"><select id="fbgame" aria-label="Game"></select><select id="fbout" aria-label="Starter out: only games he missed"></select></div>
<div class="scroll" id="fbwin"></div><div id="fbbody"></div>
<div id="fbres"></div><script type="application/json" id="fbresdata">{FBR}</script>
</main>

<main id="pg-matchups" class="page" hidden>
<h1>Easiest &amp; <span>Hardest</span></h1><p class="lead">Top 3 best and worst by stat. Grade = 60% what the defense allowed over its last 10 + 40% what it allows to that position. Rank 1 = toughest defense, 30 = softest.</p>
<div class="scroll" id="ehtabs"></div><div id="ehbody"></div>
<p class="note">Small samples (10–16 games a player). Check injuries before game time. Source: ESPN box scores via sportsdataverse.</p>
</main>

<main id="pg-sim" class="page" hidden>
<h1>Game <span>Simulator</span></h1><p class="lead">Simulate any game 100, 1,000, 5,000 or 10,000 times: win chance, spread, game total and each team's total. For one player's stat, open Props and tap a player.</p>
<div class="simbox"><div class="form"><label class="f">Game<select id="ggame"></select></label><label class="f">Game total<input id="gtot" type="number" step="0.5" inputmode="decimal"></label><label class="f"><span id="lsp">Spread</span><input id="gspr" type="number" step="0.5" inputmode="decimal"></label><label class="f"><span id="lta">Away total</span><input id="gta" type="number" step="0.5" inputmode="decimal"></label><label class="f"><span id="lth">Home total</span><input id="gth" type="number" step="0.5" inputmode="decimal"></label></div>
<div class="row2"><div class="segs" id="gseg" role="group" aria-label="Number of simulations"></div><button class="btn" id="grun" type="button">Run simulation</button></div><div id="gout" aria-live="polite"></div></div>
<div class="row2"><button class="btn alt" id="simp" type="button">Simulate a player prop</button></div>
<p class="note">Probabilities from a model built on box scores through Nov 18, not guarantees. "Fair" odds are the no-vig price implied by the sims; compare them with real lines yourself. 100 sims is rough (±10%); 10,000 is tight (±1%).</p>
</main>

<main id="pg-cards" class="page" hidden>
<h1>Cards &amp; <span>Videos</span></h1><p class="lead">Fresh cards built from today's data, ready to save and post.</p>
<div id="cardsauto"></div>
<details class="old"><summary class="mu">Earlier cards and videos (Nov 18)</summary>
<div class="swipe" data-swipe><div class="swt">{fig('eh_cover','Easiest &amp; Hardest')}{fig('eh_points','Points matchups')}{fig('eh_assists','Assists matchups')}{fig('eh_rebounds','Rebounds matchups')}{fig('eh_threes','Threes matchups')}{fig('t_cover','Three to Watch')}{fig('t_luka','Luka Doncic vs SAC')}{fig('t_sga','SGA vs NO')}{fig('t_booker','Booker vs UTAH')}{fig('soft','Softest defenses')}{fig('hot','Hot hands')}{fig('glass','Glass &amp; dimes')}{fig('form','Team form')}</div><div class="sw-ft"><button type="button" class="sw-b" data-d="-1" aria-label="Previous">‹</button><span class="sw-n" aria-live="polite"></span><button type="button" class="sw-b" data-d="1" aria-label="Next">›</button></div></div>
<h2>10,000-game sims</h2><div class="swipe" data-swipe><div class="swt vids"><figure><video controls playsinline preload="metadata" src="img/hou_den_sim10k.mp4"></video><figcaption>Rockets @ Nuggets</figcaption></figure><figure><video controls playsinline preload="metadata" src="img/was_chi_sim10k.mp4"></video><figcaption>Wizards @ Bulls</figcaption></figure></div><div class="sw-ft"><button type="button" class="sw-b" data-d="-1" aria-label="Previous">‹</button><span class="sw-n" aria-live="polite"></span><button type="button" class="sw-b" data-d="1" aria-label="Next">›</button></div></div>
</details>
</main>

<footer>Research and entertainment only, not betting advice. 21+, please bet responsibly. <a href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Join the Discord</a>.</footer>
</div>
<div id="scrim" class="scrim" hidden></div>
<aside id="drawer" class="drawer" aria-label="Menu" aria-hidden="true" inert>
<div class="dhd"><b>Menu</b><button type="button" id="menuclose" class="menu" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="dlist">


<button type="button" class="ditem" data-go="milestones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg><span><b>Milestones</b><small>Who is about to hit a big number</small></span></button>
<button type="button" class="ditem" data-go="settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg><span><b>Settings</b><small>20 color themes</small></span></button>
</div>
<a class="dfoot" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Join the Discord</a>
</aside>
<nav class="bar" id="nav-nba" aria-label="Pages"><div class="in">{nav}</div></nav>
<nav class="bar" id="nav-nhl" aria-label="NHL pages" hidden><div class="in">{hnav}</div></nav>
<nav class="bar" id="nav-nfl" aria-label="NFL pages" hidden><div class="in">{nnav}</div></nav>
<script type="application/json" id="rjdata">{RJ}</script>
<script type="application/json" id="nhldata">{open("nhldata.json").read().replace("</","<\\/")}</script>
<script type="application/json" id="simdata">{D}</script>
<script type="application/json" id="fbdata">{open('fbdata.json').read()}</script>
<script type="application/json" id="nfldata">{NFLD}</script>
<script type="application/json" id="ehdata">{EH}</script>
<script>{sim}</script>
<script>{XTJS}</script>
<script type="application/json" id="deepdata">{DPD}</script>
<script>{DPJS}</script>
<script type="application/json" id="blitzdata">{BLZD}</script>
<script type="application/json" id="scoresdata">{SCD}</script>
<script>{SCJS}</script>
<script>{BLZJS}</script>
<script>{EVJS}</script>
<script>{BTJS}</script>
<script>{MSJS}</script>
<script>{TDJS}</script>
<script>{BETSJS}</script>
<script type="application/json" id="teamdata">{TEAMD}</script>
<script>{GPJS}</script>
<script>{LIVEJS}</script>
<script>{MVJS}</script>
<script>{ROIJS}</script>
<script>{SRCHJS}</script>
<script>{NAV2JS}</script>
<script>{DASHJS}</script>
<script>{S3JS}</script>
<script>{S5JS}</script>
<script>{PHOTOJS}</script>
<script>{RDJS}</script>
<script type="application/json" id="oddshist">{OHIST}</script>
<script type="application/json" id="newsdata">{NEWS}</script>
<script type="application/json" id="oddsdata">{ODD}</script>
<script>{ODJS}</script>
<script>{app}</script>
<script>{NFLJS}</script>
<script>{NHLJS}</script>
<script>{FTJS}</script>
<script>{FNJS}</script>
<script type="application/json" id="zonedata">{ZD}</script>
<script>{ZJS}</script>
<script type="application/json" id="pickhist">{PH}</script>
<script>{TRJS}</script>
<script>{TLJS}</script>
<script type="application/json" id="injdata">{INJD}</script>
<script>{LKJS}</script>
<script>{CDJS}</script>
<script>XT.init()</script>
'''
open('index.html','w').write(html); print(len(html)//1000,'KB')
