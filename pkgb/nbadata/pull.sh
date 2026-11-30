#!/bin/bash
# Refresh NBA 2026-27 data (sportsdataverse GitHub releases, reachable from sandbox). Read with pandas read_csv.
cd "$(dirname "$0")"
B=https://github.com/sportsdataverse/sportsdataverse-data/releases/download
curl -sSL -o player_box_2027.csv $B/espn_nba_player_boxscores/player_box_2027.csv
curl -sSL -o nba_schedule_2027.csv $B/espn_nba_schedules/nba_schedule_2027.csv
curl -sSL -o team_box_2027.csv $B/espn_nba_team_boxscores/team_box_2027.csv
