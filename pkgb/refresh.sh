#!/bin/bash
# Rebuilds the Daily Sports Research page from fresh public data. Run from this folder. Output: site/index.html
set -e
cd "$(dirname "$0")"
SDV=https://github.com/sportsdataverse/sportsdataverse-data/releases/download
NV=https://github.com/nflverse/nflverse-data/releases/download
dl(){ for i in 1 2 3; do curl -sSL --fail -o "$2" "$1" && return 0; sleep 3; done; echo "FAILED $1"; return 1; }
echo "== NBA data"
dl $SDV/espn_nba_player_boxscores/player_box_2027.csv nbadata/player_box_2027.csv
dl $SDV/espn_nba_schedules/nba_schedule_2027.csv nbadata/nba_schedule_2027.csv
dl $SDV/espn_nba_team_boxscores/team_box_2027.csv nbadata/team_box_2027.csv
dl $SDV/espn_nba_pbp/play_by_play_2027.csv nbadata/pbp_2027.csv
python3 - <<'PYFIX'
# upstream files are sometimes cut off mid-line; drop a trailing partial row so pandas can read them
import glob,os
for f in glob.glob('nbadata/*.csv')+glob.glob('nhl/*.csv'):
    with open(f,'rb+') as h:
        h.seek(0,2);n=h.tell()
        if n==0: continue
        h.seek(max(0,n-1));
        if h.read(1)==b'\n': continue
        h.seek(max(0,n-200000));t=h.read();i=t.rfind(b'\n')
        if i>=0: h.truncate(max(0,n-200000)+i+1);print('trimmed partial last row',f)
PYFIX
echo "== NFL data"
dl $NV/stats_player/stats_player_week_2026.csv nfl/w.csv
dl $NV/schedules/games.csv nfl/games.csv
dl $NV/pbp/play_by_play_2026.csv nfl/pbp_play_by_play_2026.csv
dl $NV/ftn_charting/ftn_charting_2026.csv nfl/ftn26.csv
dl $NV/weekly_rosters/roster_weekly_2026.csv nfl/rw.csv
dl $NV/injuries/injuries_2026.csv nfl/inj26.csv || echo 'injury download failed, keeping previous'
echo "== NHL data"
dl $SDV/nhl_player_boxscores/player_box_2027.csv nhl/pb.csv
dl $SDV/nhl_schedules/nhl_schedule_2027.csv nhl/sch.csv
echo "== build"
(cd nfl && python3 mknfl.py && cp nfldata.json ../site/nfldata.json)
(cd nhl && python3 mknhl.py && cp nhldata.json ../site/nhldata.json)
cd site
python3 mkdata.py
python3 mkfb.py
python3 mkfbres.py
python3 mkblitz.py || echo "blitz skipped"
(cd .. && for p in "pfr_advstats/advstats_week_pass_2026.csv pf_pass.csv" "pfr_advstats/advstats_week_rec_2026.csv pf_rec.csv" "pfr_advstats/advstats_week_rush_2026.csv pf_rush.csv" "pfr_advstats/advstats_week_def_2026.csv pf_def.csv" "snap_counts/snap_counts_2026.csv snaps.csv" "depth_charts/depth_charts_2026.csv depth.csv"; do set -- $p; curl -sSL -m 200 -o nfl/$2 https://github.com/nflverse/nflverse-data/releases/download/$1; done; curl -sSL -m 100 -o nfl/games.csv https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv) || true
python3 mkdeep.py || echo "deep data skipped"
python3 mkzones.py
python3 mkodds.py || echo "odds pull skipped"
python3 mkscores.py || echo "scores skipped"
python3 mkbacktest.py || echo "backtest skipped"
python3 mkmilestones.py || echo "milestones skipped"
python3 mktd.py || echo "td finder skipped"
python3 mkteams.py || echo "team logs skipped"
python3 mkinj.py || echo 'injury build skipped'
python3 build_app.py
# record today's picks and grade older ones (needs the previous history in site/pickhist.json)
if node snap.js index.html picks.json && python3 pickhist.py picks.json $SNAPARGS; then python3 build_app.py; else echo "pick snapshot skipped"; fi
ls -la index.html
