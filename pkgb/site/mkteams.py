# Team game logs for the Spreads & totals tab -> teamdata.json
# Each team: list of games (oldest first) with points for/against and a few team stats for and against.
# NFL rows also carry that game's closing spread (team view, negative = favored) and total from nflverse.
import pandas as pd, numpy as np, json
R='../'
out={}
md=lambda s:str(s)[5:7].lstrip('0')+'/'+str(s)[8:10].lstrip('0')

# ---------------- NBA ----------------
t=pd.read_csv(R+'nbadata/team_box_2027.csv',low_memory=False)
t=t[(t.season_type==2)&t.team_score.notna()].copy()
num=lambda c:pd.to_numeric(t[c],errors='coerce').fillna(0)
t['pts']=num('team_score');t['tpm']=num('three_point_field_goals_made');t['reb']=num('total_rebounds');t['ast']=num('assists')
t['tov']=num('total_turnovers');t['paint']=num('points_in_paint');t['fga']=num('field_goals_attempted');t['fta']=num('free_throws_attempted');t['orb']=num('offensive_rebounds')
t['poss']=t.fga-t.orb+t.tov+0.44*t.fta
o=t[['game_id','team_abbreviation','pts','tpm','reb','ast','tov','paint','poss']].rename(columns=lambda c:c if c=='game_id' else 'o_'+c)
o=o.rename(columns={'o_team_abbreviation':'opp'})
m=t.merge(o,on='game_id');m=m[m.team_abbreviation!=m.opp].sort_values('game_date')
FIX={'GS':'GS','NY':'NY','SA':'SA','NO':'NO','UTAH':'UTAH','WSH':'WSH'}
nba={}
for tm,d in m.groupby('team_abbreviation'):
    nba[tm]=[[md(r.game_date),r.opp,int(r.team_home_away=='home'),int(r.pts),int(r.o_pts),int(r.tpm),int(r.o_tpm),int(r.reb),int(r.o_reb),int(r.ast),int(r.o_ast),int(r.tov),int(r.o_tov),int(r.paint),int(r.o_paint),round((r.poss+r.o_poss)/2,1)] for r in d.itertuples()]
out['nba']={'cols':['d','opp','h','pf','pa','tpm','otpm','reb','oreb','ast','oast','tov','otov','paint','opaint','pace'],'teams':nba}

# ---------------- NFL ----------------
g=pd.read_csv(R+'nfl/games.csv');g=g[(g.season==2026)&(g.game_type=='REG')&g.result.notna()]
pb=pd.read_csv(R+'nfl/pbp_play_by_play_2026.csv',low_memory=False,usecols=['game_id','season_type','posteam','defteam','play_type','yards_gained','passing_yards','rushing_yards','interception','fumble_lost','pass_attempt','rush_attempt','sack','third_down_converted','third_down_failed'])
pb=pb[(pb.season_type=='REG')&pb.posteam.notna()]
pl=pb[pb.play_type.isin(['pass','run'])]
agg=pl.groupby(['game_id','posteam']).agg(yds=('yards_gained','sum'),pas=('passing_yards','sum'),rus=('rushing_yards','sum'),plays=('play_type','size'),c3=('third_down_converted','sum'),f3=('third_down_failed','sum'))
to=pb.groupby(['game_id','posteam']).agg(i=('interception','sum'),f=('fumble_lost','sum'));agg=agg.join(to);agg['to']=agg.i+agg.f
A=agg.to_dict('index')
nfl={}
for r in g.sort_values(['week']).itertuples():
    for tm,op,h,pf,pa,ln in ((r.home_team,r.away_team,1,r.home_score,r.away_score,-r.spread_line),(r.away_team,r.home_team,0,r.away_score,r.home_score,r.spread_line)):
        a=A.get((r.game_id,tm),{});b=A.get((r.game_id,op),{})
        f=lambda d,k:round(float(d.get(k,0) or 0),1)
        ypp=lambda d:round(d.get('yds',0)/d['plays'],2) if d.get('plays') else 0
        c3=lambda d:round(d.get('c3',0)/max(d.get('c3',0)+d.get('f3',0),1)*100,1)
        nfl.setdefault(tm,[]).append(['W'+str(int(r.week)),op,h,int(pf),int(pa),None if pd.isna(ln) else float(ln),None if pd.isna(r.total_line) else float(r.total_line),
            f(a,'yds'),f(b,'yds'),f(a,'pas'),f(b,'pas'),f(a,'rus'),f(b,'rus'),int(a.get('to',0) or 0),int(b.get('to',0) or 0),ypp(a),ypp(b),c3(a),c3(b)])
out['nfl']={'cols':['d','opp','h','pf','pa','sl','tl','yds','oyds','pass','opass','rush','orush','to','oto','ypp','oypp','3d','o3d'],'teams':nfl}

# ---------------- NHL ----------------
s=pd.read_csv(R+'nhl/sch.csv',low_memory=False);s=s[(s.game_state=='OFF')&(s.game_id.astype(str).str[4:6]=='02')]
p=pd.read_csv(R+'nhl/pb.csv',low_memory=False);p=p[p.game_id.astype(str).str[4:6]=='02']
for c in ['shots_on_goal','hits','blocked_shots','power_play_goals','pim']:p[c]=pd.to_numeric(p[c],errors='coerce').fillna(0)
tb=p.groupby(['game_id','team_abbrev']).agg(sog=('shots_on_goal','sum'),hits=('hits','sum'),blk=('blocked_shots','sum'),ppg=('power_play_goals','sum'),pim=('pim','sum')).to_dict('index')
nhl={}
for r in s.sort_values('game_date').itertuples():
    for tm,op,h,gf,ga in ((r.home_team_abbr,r.away_team_abbr,1,r.home_score,r.away_score),(r.away_team_abbr,r.home_team_abbr,0,r.away_score,r.home_score)):
        a=tb.get((r.game_id,tm),{});b=tb.get((r.game_id,op),{})
        nhl.setdefault(tm,[]).append([md(r.game_date),op,h,int(gf),int(ga),int(a.get('sog',0)),int(b.get('sog',0)),int(a.get('ppg',0)),int(b.get('ppg',0)),int(a.get('hits',0)),int(b.get('hits',0)),int(a.get('blk',0)),int(b.get('blk',0))])
out['nhl']={'cols':['d','opp','h','pf','pa','sog','osog','ppg','oppg','hits','ohits','blk','oblk'],'teams':nhl}
json.dump(out,open('teamdata.json','w'),separators=(',',':'))
print({k:(len(v['teams']),sum(len(x) for x in v['teams'].values())) for k,v in out.items()})
