(function(){
const X=window.XT=window.XT||{};let OD={g:{},p:{}};try{OD=JSON.parse(document.getElementById('oddsdata').textContent)||OD}catch(e){}
/* Sportsbook odds switched off until the odds feed is back: set ODDS_OFF to false to turn every book line back on */
const ODDS_OFF=false;X.ODDS_OFF=ODDS_OFF;
if(ODDS_OFF){const G={};for(const sp in (OD.g||{}))G[sp]=(OD.g[sp]||[]).map(g=>({id:g.id,a:g.a,h:g.h,t:g.t}));OD={g:G,p:{}}}
X.OD=OD;
const norm=n=>String(n||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[.'`]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean).join(' ');
const idx={};
function ix(sp){if(idx[sp])return idx[sp];const m=idx[sp]={};const p=OD.p[sp]||{};for(const k in p){const[nm,mk]=k.split('|'),w=nm.split(' '),f=w[0][0],l=w[w.length-1];(m[f+' '+l+'|'+mk]=m[f+' '+l+'|'+mk]||[]).push(k)}return m}
const MAPM={nba:{pts:'pts',reb:'reb',ast:'ast',tpm:'tpm'},nfl:{py:'py',ry:'ry',rcy:'rcy',rec:'rec'},nhl:{sog:'sog',pts:'pts',g:'g',a:'a',blk:'blk',hits:'hits'}};
function find(sp,name,mk){const c=MAPM[sp]&&MAPM[sp][mk];if(!c||!(OD.p[sp]))return null;const full=norm(name)+'|'+c;if(OD.p[sp][full])return OD.p[sp][full];
  const w=norm(name).split(' ');if(!w.length)return null;const k=ix(sp)[w[0][0]+' '+w[w.length-1]+'|'+c];return k&&k.length===1?OD.p[sp][k[0]]:null}
X.bookFor=(...a)=>ODDS_OFF?null:find(...a);
const fp=p=>p==null?'–':(p>0?'+'+p:''+p);
const age=()=>{try{const t=new Date(OD.ts),m=Math.round((Date.now()-t)/60000);return m<90?m+' min ago':m<2880?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}catch(e){return ''}};
const imp=p=>p==null?null:p>0?100/(p+100):-p/(-p+100);
X.bk=(sp,name,mk,line,lean)=>{if(ODDS_OFF)return'';let e=find(sp,name,mk);if(!e)return'';if(line!=null&&e.lad&&e.lad[String(+line)]&&Math.abs(+line-e.l)>.01){const r=e.lad[String(+line)];if(r[0]!=null&&r[1]!=null)e=Object.assign({},e,{l:+line,o:r[0],u:r[1],bk:[[e.ob||'Kalshi',r[0],r[1]]]})}
  let imps='';{const ps=e.bk.filter(r=>r[1]!=null&&r[2]!=null).map(r=>{const o=imp(r[1]),u=imp(r[2]);return o/(o+u)});if(ps.length&&lean){const po=ps.reduce((a,b)=>a+b,0)/ps.length,v=lean==='Under'?1-po:po;imps=`<span class="bki">books ${Math.round(v*100)}%</span>`}}
  const same=line!=null&&Math.abs(+line-e.l)<.01,diff=line!=null&&!same;
  const side=(lean==='Under')?`<span class="bku">U ${fp(e.u)}<i>${e.ub||''}</i></span>`:(lean==='Over')?`<span class="bko">O ${fp(e.o)}<i>${e.ob||''}</i></span>`:`<span class="bko">O ${fp(e.o)}<i>${e.ob||''}</i></span><span class="bku">U ${fp(e.u)}<i>${e.ub||''}</i></span>`;
  const rows=e.bk.map(r=>`<div><span>${r[0]}</span><b>O ${fp(r[1])}</b><b>U ${fp(r[2])}</b></div>`).join('');
  return`<details class="bkx"><summary><span class="bkl">BOOK LINE</span><b class="bkn">${e.l}</b>${side}${imps}${diff?`<em class="bkd">your line ${line}</em>`:''}<small>${e.n} books ▾</small></summary><div class="bkt">${rows}${(e.alt&&e.alt.length)?`<p>Other lines posted: ${e.alt.join(', ')}</p>`:''}<p>Best price shown. Updated ${age()}.</p></div></details>`};
const TN={nba:{ATL:'Hawks',BOS:'Celtics',BKN:'Nets',BK:'Nets',CHA:'Hornets',CHI:'Bulls',CLE:'Cavaliers',DAL:'Mavericks',DEN:'Nuggets',DET:'Pistons',GS:'Warriors',GSW:'Warriors',HOU:'Rockets',IND:'Pacers',LAC:'Clippers',LAL:'Lakers',MEM:'Grizzlies',MIA:'Heat',MIL:'Bucks',MIN:'Timberwolves',NO:'Pelicans',NOP:'Pelicans',NY:'Knicks',NYK:'Knicks',OKC:'Thunder',ORL:'Magic',PHI:'76ers',PHX:'Suns',POR:'Trail Blazers',SAC:'Kings',SA:'Spurs',SAS:'Spurs',TOR:'Raptors',UTA:'Jazz',UTAH:'Jazz',WAS:'Wizards',WSH:'Wizards'},
nfl:{ARI:'Cardinals',ATL:'Falcons',BAL:'Ravens',BUF:'Bills',CAR:'Panthers',CHI:'Bears',CIN:'Bengals',CLE:'Browns',DAL:'Cowboys',DEN:'Broncos',DET:'Lions',GB:'Packers',HOU:'Texans',IND:'Colts',JAX:'Jaguars',KC:'Chiefs',LV:'Raiders',LAC:'Chargers',LAR:'Rams',LA:'Rams',MIA:'Dolphins',MIN:'Vikings',NE:'Patriots',NO:'Saints',NYG:'Giants',NYJ:'Jets',PHI:'Eagles',PIT:'Steelers',SF:'49ers',SEA:'Seahawks',TB:'Buccaneers',TEN:'Titans',WAS:'Commanders',WSH:'Commanders'},
nhl:{ANA:'Ducks',BOS:'Bruins',BUF:'Sabres',CGY:'Flames',CAR:'Hurricanes',CHI:'Blackhawks',COL:'Avalanche',CBJ:'Blue Jackets',DAL:'Stars',DET:'Red Wings',EDM:'Oilers',FLA:'Panthers',LAK:'Kings',LA:'Kings',MIN:'Wild',MTL:'Canadiens',NSH:'Predators',NJD:'Devils',NJ:'Devils',NYI:'Islanders',NYR:'Rangers',OTT:'Senators',PHI:'Flyers',PIT:'Penguins',SEA:'Kraken',SJS:'Sharks',SJ:'Sharks',STL:'Blues',TBL:'Lightning',TB:'Lightning',TOR:'Maple Leafs',UTA:'Mammoth',VAN:'Canucks',VGK:'Golden Knights',VEG:'Golden Knights',WSH:'Capitals',WPG:'Jets'}};
X.blow=(m,g,sp,mT,tl,th,cuts,unit,note)=>{const n=m.length,mm=m.reduce((x,y)=>x+y,0)/n,sg=mm>=0?1:-1,fav=mm>=0?g.home:g.away,P=k=>m.filter(x=>x*sg>=k).length/n*100,any=k=>m.filter(x=>Math.abs(x)>=k).length/n*100,dog=m.filter(x=>x*sg<0).length/n*100,pm=any(th[1]);
  const lvl=pm>=cuts[0]?['High','r']:pm>=cuts[1]?['Medium','y']:['Low','g'];
  return`<h5>Blowout risk <span class="oc ${lvl[1]}">${lvl[0]}</span></h5><div class="stats"><div><span>${fav} by ${th[0]}+</span><b>${P(th[0]).toFixed(0)}%</b></div><div><span>${fav} by ${th[1]}+</span><b>${P(th[1]).toFixed(0)}%</b></div><div><span>${fav} by ${th[2]}+</span><b>${P(th[2]).toFixed(0)}%</b></div><div><span>Either team ${th[1]}+</span><b>${pm.toFixed(0)}%</b></div><div><span>Upset chance</span><b>${dog.toFixed(0)}%</b></div></div>
  <p class="mini">Model margin: ${fav} by ${Math.abs(mm).toFixed(1)} ${unit} (home spread entered: ${g.home} ${sp>0?'+':''}${sp}). Model total ${mT.toFixed(1)} vs ${tl}. ${note}</p>`};
X.findGame=(sp,a,h)=>{const L=OD.g[sp];if(!L)return null;const A=TN[sp]&&TN[sp][a],H=TN[sp]&&TN[sp][h];if(!A||!H)return null;return L.find(g=>g.a.endsWith(A)&&g.h.endsWith(H))||null};
X.gameOdds=(sp,a,h)=>{if(ODDS_OFF)return null;const L=OD.g[sp];if(!L)return null;const A=TN[sp]&&TN[sp][a],H=TN[sp]&&TN[sp][h];if(!A||!H)return null;return L.find(g=>g.a.endsWith(A)&&g.h.endsWith(H))||null};
const sg=v=>v==null?'–':(v>0?'+'+v:''+v);
X.gl=(sp,a,h)=>{if(ODDS_OFF){const g=X.findGame(sp,a,h);if(!g)return'';const sv=(lab,obj)=>`<button type="button" class="seg bsv" data-savebet="${String(JSON.stringify(Object.assign({sp,game:g.id},obj))).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${lab}</button>`;
    return`<div class="glsave"><span>Save a bet</span>${sv(a+' spread',{type:'spread',pick:'a'})}${sv(h+' spread',{type:'spread',pick:'h'})}${sv('Over',{type:'total',side:'Over'})}${sv('Under',{type:'total',side:'Under'})}${sv(a+' ML',{type:'ml',pick:'a'})}${sv(h+' ML',{type:'ml',pick:'h'})}</div>`}
  const g=X.gameOdds(sp,a,h);if(!g)return'';const s=g.sp||{},t=g.tot||{},m=g.ml||{};
  const cell=(l,v)=>v?`<div><span>${l}</span><b>${v}</b></div>`:'';
  const spr=s.h?`${h} ${s.h[0]>0?'+':''}${s.h[0]} <i>${sg(s.h[1])}</i>`:'';
  const tot=t.o?`${t.o[0]} <i>O ${sg(t.o[1])} · U ${t.u?sg(t.u[1]):'–'}</i>`:'';
  const ml=(m.a&&m.h)?`${a} ${sg(m.a[0])} · ${h} ${sg(m.h[0])}`:'';
  const nk=n=>{const w=String(n).split(' ');return w[w.length-1]};
  const sv=(lab,obj)=>`<button type="button" class="seg bsv" data-savebet="${String(JSON.stringify(Object.assign({sp,game:g.id},obj))).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${lab}</button>`;
  const btns=[s.a&&sv(`${a} ${s.a[0]>0?'+':''}${s.a[0]}`,{type:'spread',pick:'a',line:String(s.a[0]),odds:sg(s.a[1]),book:s.a[2]||''}),s.h&&sv(`${h} ${s.h[0]>0?'+':''}${s.h[0]}`,{type:'spread',pick:'h',line:String(s.h[0]),odds:sg(s.h[1]),book:s.h[2]||''}),
    t.o&&sv(`O ${t.o[0]}`,{type:'total',side:'Over',line:String(t.o[0]),odds:sg(t.o[1]),book:t.o[2]||''}),t.u&&sv(`U ${t.u[0]}`,{type:'total',side:'Under',line:String(t.u[0]),odds:sg(t.u[1]),book:t.u[2]||''}),
    m.a&&sv(`${a} ML`,{type:'ml',pick:'a',odds:sg(m.a[0]),book:m.a[1]||''}),m.h&&sv(`${h} ML`,{type:'ml',pick:'h',odds:sg(m.h[0]),book:m.h[1]||''})].filter(Boolean).join('');
  return`<div class="gl">${cell('SPREAD',spr)}${cell('TOTAL',tot)}${cell('MONEYLINE',ml)}</div>${btns?`<div class="glsave"><span>Save a bet</span>${btns}</div>`:''}`};
})();
