import pandas as pd, json
d=pd.read_csv('../nbadata/pbp_2027.csv',low_memory=False,usecols=['game_id','game_play_number','scoring_play','score_value','team_id','athlete_name_1','athlete_name_2','text','game_date','home_team_abbrev','away_team_abbrev','home_team_id','season_type'])
d=d[(d.season_type==2)&(d.scoring_play==True)&(d.score_value.isin([2,3]))].sort_values(['game_id','game_play_number'])
f=d.groupby('game_id').head(1);rows=[]
for r in f.itertuples():
    t=r.home_team_abbrev if r.team_id==r.home_team_id else r.away_team_abbrev
    a=r.athlete_name_2 if 'assists' in str(r.text) and isinstance(r.athlete_name_2,str) else ''
    rows.append({'d':r.game_date,'a':r.away_team_abbrev,'h':r.home_team_abbrev,'t':t,'p':r.athlete_name_1,'s':int(r.score_value),'as':a})
rows.sort(key=lambda x:(x['d'],x['a']))
json.dump(rows,open('fbres.json','w'),separators=(',',':'));print(len(rows),'first-basket games')
