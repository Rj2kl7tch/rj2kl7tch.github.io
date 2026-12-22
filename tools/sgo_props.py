#!/usr/bin/env python3
"""Pull tonight's NBA / NFL / NHL player prop lines from SportsGameOdds and save them to data/sgoprops.json.

Runs from the "Live prop lines" GitHub Action. The API key comes only from the repo secret
SPORTSGAMEODDS_API_KEY (never stored in the repo). If the key is missing or the API fails,
the last saved file is left alone so the site keeps showing the last good lines.

Free (Amateur) plan: 2,500 objects a month, 1 object = 1 game (event). Each run only asks for
games starting in the next HOURS hours, caps itself at MAX_EVENTS games, and keeps a monthly
tally in data/sgousage.json so it stops before the monthly cap.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'sgoprops.json')
USAGE = os.path.join(ROOT, 'data', 'sgousage.json')
API = 'https://api.sportsgameodds.com/v2/events'
LEAGUES = ['NBA', 'NHL', 'NFL']
ALL_BOOKS = {'draftkings': 'dk', 'fanatics': 'fn'}
# Fanatics isn't on the free plan (API says "unavailable at your current subscription tier").
# Add it with SGO_BOOKS=draftkings,fanatics after an upgrade.
BOOKS = {b: ALL_BOOKS[b] for b in os.environ.get('SGO_BOOKS', 'draftkings').split(',') if b in ALL_BOOKS}
HOURS = float(os.environ.get('SGO_HOURS', '16'))
KEEP_HOURS = float(os.environ.get('SGO_KEEP_HOURS', '10'))
MAX_EVENTS = int(os.environ.get('SGO_MAX_EVENTS', '40'))   # hard cap per run
MONTH_CAP = int(os.environ.get('SGO_MONTH_CAP', '2200'))   # stop before the 2,500 plan limit

# Plain names. NBA/NFL names match what the site's "Paste lines" reader understands.
LABELS = {
    'points': 'Points', 'rebounds': 'Rebounds', 'assists': 'Assists', 'threePointersMade': 'Threes',
    'steals': 'Steals', 'blocks': 'Blocks', 'turnovers': 'Turnovers',
    'points+rebounds+assists': 'Pts+Reb+Ast', 'points+rebounds': 'Pts+Reb', 'points+assists': 'Pts+Ast',
    'rebounds+assists': 'Reb+Ast', 'blocks+steals': 'Stl+Blk', 'steals+blocks': 'Stl+Blk',
    'passing_yards': 'Pass Yds', 'passing_touchdowns': 'Pass TDs', 'passing_completions': 'Completions',
    'passing_attempts': 'Pass Att', 'passing_interceptions': 'Interceptions', 'rushing_yards': 'Rush Yds',
    'rushing_attempts': 'Carries', 'receiving_yards': 'Rec Yds', 'receiving_receptions': 'Receptions',
    'rushing+receiving_yards': 'Rush+Rec Yds', 'passing+rushing_yards': 'Pass+Rush Yds',
    'shots_onGoal': 'Shots on Goal', 'goalie_saves': 'Saves', 'powerPlay_points': 'PP Points',
    'goals': 'Goals', 'hits': 'Hits', 'blockedShots': 'Blocked Shots', 'goals+assists': 'Points',
}


def label(stat, league):
    if league == 'NHL' and stat == 'points':
        return 'Goals'   # SportsGameOdds NHL "points" is the goal scorer market; real Points = goals+assists
    if stat in LABELS:
        return LABELS[stat]
    s = stat.replace('_', ' ').replace('+', ' + ')
    out = ''.join(' ' + c if c.isupper() else c for c in s)
    return ' '.join(w.capitalize() for w in out.split())


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def price(x):
    try:
        return int(round(float(str(x).replace('+', ''))))
    except (TypeError, ValueError):
        return None


def nice_name(pid):
    parts = (pid or '').split('_')
    parts = parts[:-2] if len(parts) > 2 else parts
    return ' '.join(p.capitalize() for p in parts) or 'Unknown'


def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return default


def get(params, key):
    url = API + '?' + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={'x-api-key': key, 'User-Agent': 'rjbetzhq-props/1.0'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)


def team_short(t):
    n = (t or {}).get('names') or {}
    return n.get('short') or n.get('medium') or n.get('long') or ''


def parse_event(ev, league):
    teams = ev.get('teams') or {}
    home, away = teams.get('home') or {}, teams.get('away') or {}
    tmap = {home.get('teamID'): team_short(home), away.get('teamID'): team_short(away)}
    players = ev.get('players') or {}
    props = {}
    gl = {}
    for odd in (ev.get('odds') or {}).values():
        ent = odd.get('statEntityID')
        if odd.get('periodID') == 'game' and odd.get('statID') == 'points' and ent in ('home', 'away', 'all'):
            game_line(odd, gl)
            continue
        if odd.get('periodID') != 'game' or odd.get('betTypeID') != 'ou':
            continue
        side = odd.get('sideID')
        pid = odd.get('playerID') or odd.get('statEntityID')
        if side not in ('over', 'under') or not pid or pid in ('all', 'home', 'away'):
            continue
        stat = odd.get('statID') or ''
        for bk, short in BOOKS.items():
            b = (odd.get('byBookmaker') or {}).get(bk)
            if not b or b.get('available') is False:
                continue
            line = num(b.get('overUnder'))
            if line is None:
                continue
            k = (pid, stat)
            p = props.setdefault(k, {})
            cur = p.setdefault(short, [line, None, None])
            if cur[0] != line:          # keep one main line per book
                continue
            cur[1 if side == 'over' else 2] = price(b.get('odds'))
            link = b.get('deeplink')
            if link and isinstance(link, str) and link.startswith('https://') and (
                    'draftkings.com' in link.split('/')[2] or 'fanatics' in link.split('/')[2]):
                p.setdefault('lk', {})[short] = link
    out = []
    for (pid, stat), books in props.items():
        pl = players.get(pid) or {}
        row = {'n': pl.get('name') or nice_name(pid), 'tm': tmap.get(pl.get('teamID'), ''),
               'm': label(stat, league), 's': 'goals' if (league == 'NHL' and stat == 'points') else stat}
        for short in BOOKS.values():
            if short in books:
                row[short] = books[short]
        if 'lk' in books:
            row['lk'] = books['lk']
        if 'dk' in row or 'fn' in row:
            out.append(row)
    out.sort(key=lambda r: (r['n'], r['m']))
    starts = ((ev.get('status') or {}).get('startsAt')) or ''
    return {'id': ev.get('eventID'), 'a': team_short(away), 'h': team_short(home),
            'al': ((away.get('names') or {}).get('long') or ''),
            'hl': ((home.get('names') or {}).get('long') or ''), 't': starts, 'p': out, 'gl': gl}


def game_line(odd, gl):
    """DraftKings moneyline, spread and total for the game.
    gl = {'ml': {'a': price, 'h': price}, 'sp': {'a': [line, price], 'h': [line, price]}, 'tot': {'o': [line, price], 'u': [line, price]}}"""
    bt, side = odd.get('betTypeID'), odd.get('sideID')
    for bk in BOOKS:
        b = (odd.get('byBookmaker') or {}).get(bk)
        if not b or b.get('available') is False:
            continue
        pr = price(b.get('odds'))
        if pr is None:
            continue
        if bt == 'ml' and side in ('home', 'away'):
            gl.setdefault('ml', {})[side[0]] = pr
        elif bt == 'sp' and side in ('home', 'away'):
            ln = num(b.get('spread'))
            if ln is not None:
                gl.setdefault('sp', {})[side[0]] = [ln, pr]
        elif bt == 'ou' and side in ('over', 'under') and odd.get('statEntityID') == 'all':
            ln = num(b.get('overUnder'))
            if ln is not None:
                gl.setdefault('tot', {})[side[0]] = [ln, pr]
        break   # first book in BOOKS wins (DraftKings)


def write_js(data):
    """Same data as a script the site loads before it draws the player cards."""
    txt = json.dumps(data, separators=(',', ':')).replace('</', '<\\/')
    with open(OUT[:-5] + '.js', 'w') as f:
        f.write('window.SGO=' + txt + ';\n')


def main():
    key = os.environ.get('SPORTSGAMEODDS_API_KEY', '').strip()
    if not key:
        print('No SPORTSGAMEODDS_API_KEY secret yet. Keeping the last saved lines.')
        return 0
    now = datetime.now(timezone.utc)
    month = now.strftime('%Y-%m')
    usage = load(USAGE, {})
    if usage.get('month') != month:
        usage = {'month': month, 'events': 0, 'runs': 0}
    gap = float(os.environ.get('SGO_MIN_GAP_MIN', '90'))
    try:
        since = (now - datetime.strptime(usage.get('last', ''), '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)).total_seconds() / 60
    except ValueError:
        since = 1e9
    if since < gap and os.environ.get('SGO_FORCE', '') not in ('1', 'true'):
        print(f'Last pull was {since:.0f} min ago (under {gap:.0f}). Skipping to save the monthly budget.')
        return 0
    room = min(MAX_EVENTS, MONTH_CAP - usage['events'])
    if room <= 0:
        print(f"Monthly safety cap reached ({usage['events']} games this month). Skipping.")
        return 0
    base = {
        'leagueID': ','.join(LEAGUES), 'bookmakerID': ','.join(BOOKS), 'oddsAvailable': 'true',
        'started': 'false', 'startsAfter': now.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'startsBefore': (now + timedelta(hours=HOURS)).strftime('%Y-%m-%dT%H:%M:%SZ'),
    }
    events, cursor = [], None
    try:
        while room - len(events) > 0:
            params = dict(base, limit=str(min(50, room - len(events))))
            if cursor:
                params['cursor'] = cursor
            res = get(params, key)
            if not res.get('success', True):
                raise RuntimeError(str(res.get('error'))[:200])
            events += res.get('data') or []
            cursor = res.get('nextCursor')
            if not cursor:
                break
            time.sleep(7)   # stay well under 10 requests a minute
    except urllib.error.HTTPError as e:   # keep last good file
        try:
            body = e.read().decode('utf-8', 'replace')[:400]
        except Exception:
            body = ''
        print('SportsGameOdds request failed, keeping last saved lines:', e.code, body.replace(key, '***'))
        return 0
    except Exception as e:
        print('SportsGameOdds request failed, keeping last saved lines:', str(e)[:200])
        return 0
    usage['events'] += len(events)
    usage['runs'] = usage.get('runs', 0) + 1
    usage['last'] = now.strftime('%Y-%m-%dT%H:%M:%SZ')
    games = {'nba': [], 'nfl': [], 'nhl': []}
    for ev in events:
        lg = (ev.get('leagueID') or '').upper()
        if lg.lower() in games:
            g = parse_event(ev, lg)
            if g['p'] or g['gl']:
                games[lg.lower()].append(g)
    n = sum(len(g['p']) for v in games.values() for g in v)
    fresh = n + sum(1 for v in games.values() for g in v if g['gl'])
    # Keep the last lines for games this pull didn't return (already started, or DK pulled the market),
    # until 10 hours after their start, so nothing disappears at tip-off.
    old = load(OUT, {})
    keep_after = now - timedelta(hours=KEEP_HOURS)
    kept = 0
    for sp, v in (old.get('g') or {}).items():
        have = {g['id'] for g in games.get(sp, [])}
        for g in v:
            try:
                t = datetime.fromisoformat(g['t'].replace('Z', '+00:00'))
            except (KeyError, ValueError):
                continue
            if g.get('id') not in have and t > keep_after and sp in games:
                g.setdefault('gl', {})
                games[sp].append(g)
                kept += 1
    for v in games.values():
        v.sort(key=lambda g: g['t'])
    if fresh == 0 and old.get('g') and not kept:
        print(f'{len(events)} games pulled, nothing posted yet. Keeping last saved lines.')
    else:
        print(f'Kept last lines for {kept} games this pull did not return.')
        data = {'ts': usage['last'], 'src': 'SportsGameOdds', 'books': {'dk': 'DraftKings', 'fn': 'Fanatics'},
                'g': games}
        with open(OUT, 'w') as f:
            json.dump(data, f, separators=(',', ':'))
        write_js(data)
        print(f'Saved {n} props from {len(events)} games.')
    with open(USAGE, 'w') as f:
        json.dump(usage, f, indent=1)
    print(f"Games used this month: {usage['events']} of 2,500.")
    return 0


if __name__ == '__main__':
    sys.exit(main())
