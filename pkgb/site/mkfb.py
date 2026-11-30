import pandas as pd, numpy as np, json, re
N='../nbadata/'
pb=pd.read_csv(N+'pbp_2027.csv',low_memory=False); p=pd.read_csv(N+'player_box_2027.csv'); s=pd.read_csv(N+'nba_schedule_2027.csv')
sim=json.load(open('simdata.json')); teams_in=set(sim['teams'])
tid2ab=p.drop_duplicates('team_id').set_index('team_id').team_abbreviation.to_dict()
AB={'Point Guard':'PG','Shooting Guard':'SG','Small Forward':'SF','Power Forward':'PF','Center':'C','Guard':'G','Forward':'F'}
pos={k:AB.get(v,v) for k,v in p.groupby('athlete_display_name').athlete_position_name.agg(lambda x:x.mode()[0]).to_dict().items()}
pdn=p[p.did_not_play!=True]
pdn=pdn[pd.to_numeric(pdn.minutes,errors='coerce')>0]
gdate=p.drop_duplicates('game_id').set_index('game_id').game_date.to_dict()
gteams=p.groupby('game_id').team_abbreviation.unique().to_dict()
players_by_game={g:d.groupby('team_abbreviation').athlete_display_name.apply(list).to_dict() for g,d in pdn.groupby('game_id')}
starters_by_game={g:d[d.starter==True].groupby('team_abbreviation').athlete_display_name.apply(list).to_dict() for g,d in pdn.groupby('game_id')}
name2team={g:{n:t for t,ns in dd.items() for n in ns} for g,dd in players_by_game.items()}
def shot_type(tx,pts):
    t=tx.lower()
    if pts==3 or 'three point' in t: return '3pt jump shot'
    if 'dunk' in t: return '2pt dunk'
    if 'layup' in t or 'finger roll' in t or 'tip shot' in t: return '2pt layup'
    if 'hook' in t: return '2pt hook shot'
    return '2pt jump shot'
def shooter(r):
    tx=r.text
    if ' blocks ' in tx:
        try: return tx.split(' blocks ')[1].split(" 's ")[0].strip()
        except: return r.athlete_name_1
    return r.athlete_name_1
out={}
pb=pb[pb.season_type==pb.season_type.max()] if pb.season_type.nunique()>1 and False else pb
for gid,g in pb.groupby('game_id'):
    if gid not in players_by_game: continue
    g=g.sort_values('game_play_number'); g=g[g.period_number==1] if (g.period_number==1).any() else g
    ab=gteams.get(gid)
    if ab is None or len(ab)!=2: continue
    A,B=ab[0],ab[1]; opp={A:B,B:A}
    rec={A:dict(),B:dict()}
    # tip
    j=g[g.type_text=='Jumpball'].head(1)
    tipw=None;tips={}
    if len(j):
        r=j.iloc[0];win=tid2ab.get(int(r.team_id)) if pd.notna(r.team_id) else None
        for nm in (r.athlete_name_1,r.athlete_name_2):
            tm=name2team[gid].get(nm)
            if tm in rec: tips.setdefault(tm,[]).append([nm,1 if tm==win else 0])
        tipw=win
    # shots
    sh=g[(g.shooting_play==True)&(~g.type_text.fillna('').str.startswith('Free Throw'))]
    first_fga=None;team_fga={};first_fg_game=None;team_fg={};team_shots={A:0,B:0};shots_to_fg={};shots_to_3={};team3a={A:0,B:0}
    first_pt=None;first_3=None
    for _,r in g.iterrows():
        if r.scoring_play==True and first_pt is None: first_pt=tid2ab.get(int(r.team_id))
    for _,r in sh.iterrows():
        if pd.isna(r.team_id): continue
        t=tid2ab.get(int(r.team_id))
        if t not in rec: continue
        who=shooter(r);made=bool(r.scoring_play);three=(r.points_attempted==3) or (r.score_value==3) or ('three point' in str(r.text).lower())
        if first_fga is None: first_fga=who
        if t not in team_fga: team_fga[t]=who
        team_shots[t]+=1
        if three: team3a[t]+=1
        if made:
            info=[who,pos.get(who,'F'),shot_type(str(r.text),r.score_value)]
            if first_fg_game is None: first_fg_game=(t,info)
            if t not in team_fg: team_fg[t]=info;shots_to_fg[t]=team_shots[t]
            if three and first_3 is None: first_3=t
            if three and t not in shots_to_3: shots_to_3[t]=team3a[t]
    for t in (A,B):
        o=opp[t]
        rec[t]=dict(d=str(gdate[gid])[5:10],dt=str(gdate[gid]),opp=o,tip=None if tipw is None else int(tipw==t),tipp=tips.get(t,[]),
          fg=None if first_fg_game is None else int(first_fg_game[0]==t),fp=None if first_pt is None else int(first_pt==t),f3=None if first_3 is None else int(first_3==t),
          s1=shots_to_fg.get(t),s3=shots_to_3.get(t),ownfg=team_fg.get(t),oppfg=team_fg.get(o),
          fgaG=first_fga,fgaT=team_fga.get(t),fgG=None if first_fg_game is None else first_fg_game[1][0],
          st=starters_by_game[gid].get(t,[]),pl=players_by_game[gid].get(t,[]))
        out.setdefault(t,[]).append(rec[t])
out={t:sorted(v,key=lambda x:x['dt']) for t,v in out.items() if t in teams_in}
# team rosters of starters
res=dict(games=out)
json.dump(res,open('fbdata.json','w'),separators=(',',':'))
t='CHA'
print(len(out),{k:len(v) for k,v in out.items()})
