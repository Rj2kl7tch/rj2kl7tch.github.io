# One-time (or yearly) build of career totals through LAST season -> career_base.json
# NFL: nflverse player_stats_season (1999-2024) + stats_player_reg_2025 (regular season)
# NBA: sportsdataverse ESPN player box scores 2002-2026 (regular season, season_type 2)
# NHL: sportsdataverse NHL player box scores (all seasons available, regular season games only)
import pandas as pd, json, os, subprocess, sys
T='/tmp/claude-0/-home-claude/d18434dc-44c2-53a6-9b3a-ef18483f64d8/scratchpad/ms'
os.makedirs(T,exist_ok=True)
NV='https://github.com/nflverse/nflverse-data/releases/download/'
SDV='https://github.com/sportsdataverse/sportsdataverse-data/releases/download/'
def dl(u,f):
    p=os.path.join(T,f)
    if not os.path.exists(p):
        r=subprocess.run(['curl','-sSL','--fail','-m','300','-o',p,u])
        if r.returncode: return None
    return p
out={}
# ---------- NFL ----------
K={'passing_yards':'py','passing_tds':'ptd','rushing_yards':'ry','rushing_tds':'rtd','receptions':'rec','receiving_yards':'rcy','receiving_tds':'rctd'}
s=pd.read_csv(dl(NV+'player_stats/player_stats_season.csv','nfl_season.csv'),low_memory=False)
s=s[s.season_type=='REG']
a=s[['player_id','player_display_name']+list(K)].copy()
b=pd.read_csv(dl(NV+'stats_player/stats_player_reg_2025.csv','nfl_2025.csv'),low_memory=False)
b=b.rename(columns={'passing_interceptions':'interceptions'})
b=b[['player_id','player_display_name']+list(K)]
c=pd.concat([a,b]).fillna(0)
g=c.groupby('player_id').agg({**{k:'sum' for k in K},'player_display_name':'last'})
g=g[(g[list(K)].sum(axis=1))>0]
out['nfl']={pid:{K[k]:int(r[k]) for k in K if r[k]} for pid,r in g.iterrows()}
print('nfl players',len(out['nfl']))
# ---------- NBA ----------
NB={'points':'pts','rebounds':'reb','assists':'ast','three_point_field_goals_made':'tpm','steals':'stl','blocks':'blk'}
acc=None;gp=None
for y in range(2002,2027):
    p=dl(SDV+f'espn_nba_player_boxscores/player_box_{y}.csv',f'nba_{y}.csv')
    if not p: print('nba miss',y);continue
    d=pd.read_csv(p,usecols=lambda c:c in ['athlete_id','season_type','did_not_play','minutes']+list(NB),low_memory=False)
    d=d[d.season_type==2]
    for k in NB: d[k]=pd.to_numeric(d[k],errors='coerce').fillna(0)
    played=d[(d.did_not_play!=True)&(pd.to_numeric(d.minutes,errors='coerce').fillna(0)>0)]
    x=d.groupby('athlete_id')[list(NB)].sum();n=played.groupby('athlete_id').size()
    acc=x if acc is None else acc.add(x,fill_value=0);gp=n if gp is None else gp.add(n,fill_value=0)
    os.remove(p);print('nba',y,len(d),flush=True)
out['nba']={str(int(i)):{**{NB[k]:int(r[k]) for k in NB if r[k]},'gp':int(gp.get(i,0))} for i,r in acc.iterrows()}
print('nba players',len(out['nba']))
# ---------- NHL ----------
NH={'goals':'g','assists':'a','points':'pts','shots_on_goal':'sog','hits':'hits','blocked_shots':'blk'}
acc=None;gp=None
for y in range(2011,2027):
    p=dl(SDV+f'nhl_player_boxscores/player_box_{y}.csv',f'nhl_{y}.csv')
    if not p: print('nhl miss',y);continue
    d=pd.read_csv(p,usecols=lambda c:c in ['player_id','game_id','game_date','toi']+list(NH),low_memory=False)
    # regular season only: NHL game ids look like SSSS02NNNN (02 = regular season)
    gid=d.game_id.astype(str);d=d[gid.str[4:6]=='02']
    for k in NH:
        if k in d: d[k]=pd.to_numeric(d[k],errors='coerce').fillna(0)
    x=d.groupby('player_id')[[k for k in NH if k in d]].sum();n=d.groupby('player_id').size()
    acc=x if acc is None else acc.add(x,fill_value=0);gp=n if gp is None else gp.add(n,fill_value=0)
    os.remove(p);print('nhl',y,len(d),flush=True)
if acc is not None:
    out['nhl']={str(int(i)):{**{NH[k]:int(r[k]) for k in NH if k in r and r[k]},'gp':int(gp.get(i,0))} for i,r in acc.iterrows()}
    print('nhl players',len(out['nhl']))
json.dump(out,open('career_base.json','w'),separators=(',',':'))
print('saved',os.path.getsize('career_base.json'))
