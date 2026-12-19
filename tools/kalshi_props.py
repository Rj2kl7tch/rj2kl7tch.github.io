#!/usr/bin/env python3
"""Kalshi player prop and game prices (public market data, no key) -> data/kalshi.json + data/kalshi.js.
Run with --probe to print what Kalshi lists, for debugging."""
import json, os, re, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone

API = 'https://api.elections.kalshi.com/trade-api/v2'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get(path, **q):
    url = API + path + ('?' + urllib.parse.urlencode(q) if q else '')
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'rjbetzhq-lines/1.0', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:
            if i == 2:
                raise
            time.sleep(2 + i * 3)


def sports_series():
    out, cur = [], None
    while True:
        q = {'category': 'Sports'}
        if cur:
            q['cursor'] = cur
        res = get('/series', **q)
        out += res.get('series') or []
        cur = res.get('cursor')
        if not cur:
            break
    return out


if __name__ == '__main__' and '--probe' in sys.argv:
    ss = sports_series()
    print('sports series', len(ss))
    for s in ss:
        t = s.get('ticker', '')
        if re.match(r'KX(NBA|NHL|NFL)', t):
            print('SERIES', t, '|', s.get('title'))
    for t in sys.argv[2:]:
        ev = get('/events', series_ticker=t, status='open', with_nested_markets='true', limit=3)
        for e in (ev.get('events') or [])[:2]:
            print('EVENT', json.dumps({k: e.get(k) for k in ('event_ticker', 'title', 'sub_title', 'strike_date')}))
            for m in (e.get('markets') or [])[:4]:
                print('  MARKET', json.dumps({k: m.get(k) for k in ('ticker', 'title', 'subtitle', 'yes_sub_title', 'no_sub_title', 'floor_strike', 'cap_strike', 'strike_type', 'custom_strike', 'yes_bid', 'yes_ask', 'no_bid', 'no_ask', 'yes_bid_dollars', 'yes_ask_dollars', 'last_price', 'status', 'close_time', 'expected_expiration_time')}))
    sys.exit(0)
