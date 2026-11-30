/* RJ2KLTCH Sports Research (beta) Home dashboard + header.
   Every number comes from the site's own data: Kalshi / Polymarket / sportsbook prices in oddsdata, the player logs and
   team data, ESPN injuries (newsdata) and RJ's Top Plays. Nothing is filled in when a source has no value. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sp=()=>($('sportsel')||{}).value||'nba';
const HOMEP={nba:'home',nfl:'nhome',nhl:'nhhome'};
const imp=a=>a>0?100/(a+100):-a/(-a+100);
const fo=a=>a==null?'–':(a>0?'+'+a:''+a);
const pc=x=>(x*100).toFixed(1)+'%';
const f1=x=>x==null||!isFinite(x)?'–':(Math.round(x*10)/10).toFixed(1);
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
const SIC={nba:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.5 3 3.5 9.8 0 12.8M18.4 5.6c-3.5 3-3.5 9.8 0 12.8"/>',
 nfl:'<ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-40 12 12)"/><path d="M9 15l6-6M10 11l3 3M12 9l3 3"/>',
 nhl:'<path d="M4 3l7 13M20 3l-7 13"/><path d="M3 18h7M14 18h7"/><ellipse cx="12" cy="20" rx="3" ry="1.2"/>'};
const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I={search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
 fire:'<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 3-5 5-5 8 0 4 3 7 7 7z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 doc:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
const etDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const etNice=()=>new Date().toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'});

/* ---------- header: logo, sport chips, icons ---------- */
function header(){const top=document.querySelector('.top');if(!top||$('rjhd'))return;
  const hd=document.createElement('div');hd.id='rjhd';hd.className='rjhd';
  hd.innerHTML=`<a class="rjlogo" href="#${HOMEP[sp()]}" aria-label="RJ2KLTCH Sports Research home"><svg viewBox="0 0 40 32" aria-hidden="true"><path d="M2 30l7-10v10zM11 30l7-16v16zM20 30l7-24v24zM29 30l9-28v28z"/></svg><span><b>RJ2KLTCH</b><small>SPORTS RESEARCH</small></span></a>
   <div class="rjic"><a class="rjcta" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Discord</a><button type="button" class="rji" data-rj="search" aria-label="Search">${ic(I.search)}</button><button type="button" class="rji" data-rj="bell" aria-label="Alerts">${ic(I.bell)}<i class="rjdot" hidden></i></button><button type="button" class="rji" data-rj="gear" aria-label="Settings">${ic(I.gear)}</button></div>`;
  top.before(hd);
  const ch=document.createElement('div');ch.id='rjchips';ch.className='rjchips';ch.setAttribute('role','tablist');ch.setAttribute('aria-label','Sport');
  ch.innerHTML=['nba','nfl','nhl'].map(s=>`<button type="button" role="tab" data-sp="${s}">${ic(SIC[s])}<span>${SPN[s]}</span></button>`).join('');
  hd.after(ch);
  hd.addEventListener('click',e=>{const b=e.target.closest('[data-rj]');if(!b)return;const k=b.dataset.rj;
    if(k==='search'){const s=document.querySelector('.rjs-btn');if(s)s.click();else if(window.RJSEARCH&&RJSEARCH.open)RJSEARCH.open()}
    else if(k==='bell')location.hash='alerts';else location.hash='settings'});
  ch.addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(!b)return;const ss=$('sportsel');if(!ss||ss.value===b.dataset.sp)return;ss.value=b.dataset.sp;ss.dispatchEvent(new Event('change'))});
  paintChips()}
function paintChips(){document.querySelectorAll('#rjchips [data-sp]').forEach(b=>{const on=b.dataset.sp===sp();b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  const lg=document.querySelector('#rjhd .rjlogo');if(lg)lg.setAttribute('href','#'+HOMEP[sp()])}

/* ---------- data ---------- */
const CACHE={};
function props(s){if(CACHE[s])return CACHE[s];let L=[];try{L=window.ROI?ROI.compute(s):[]}catch(e){L=[]}
  L=L.filter(x=>x.pr>=-200&&x.pr<=137).map(x=>Object.assign({},x,{ip:imp(x.pr),edge:x.p-imp(x.pr)})).filter(x=>x.edge>0);
  const best={};L.forEach(x=>{const k=x.id+'|'+x.m;if(!best[k]||best[k].edge<x.edge)best[k]=x});
  L=Object.values(best).sort((a,b)=>b.edge-a.edge);L.forEach(x=>{try{Object.assign(x,extra(s,x))}catch(e){}});return CACHE[s]=L}
function player(s,id){const [t,n]=id.split('|');if(s==='nba')return(NBAD.players||[]).find(P=>P.t===t&&P.n===n);
  const D=s==='nfl'?NFLH.ND:NHLH.HD;return(D.players||[]).find(P=>P.t===t&&P.n===n)}
function seriesOf(s,P,m,n){if(s==='nba')return NBAH.logsOf(P,m,n).map(x=>x.v);const H=s==='nfl'?NFLH:NHLH;return H.vals(P,H.M[m]).slice(-n)}
function nbaRank(t,m){const T=NBAD.teams||{},key=m==='pra'?null:m;const v=x=>{const a=(T[x]||{}).allowed||{};return key?a[key]:(a.pts||0)+(a.reb||0)+(a.ast||0)};
  const all=Object.keys(T).filter(x=>v(x)!=null).sort((a,b)=>v(a)-v(b));const i=all.indexOf(t);return i<0?null:{r:i+1,of:all.length}}
function extra(s,x){const P=player(s,x.id);if(!P)return{};const o={P,ser:seriesOf(s,P,x.m,10)};
  if(s==='nba'){o.proj=NBAH.projOf(P,x.m);o.opp=x.opp||NBAH.oppOf(P.t);try{o.rk=Math.round(NBAH.mscore(P,x.m));o.of=30}catch(e){}}
  else{const H=s==='nfl'?NFLH:NHLH,M=H.M[x.m];o.proj=H.proj(P,M);o.opp=x.opp||H.oppOf(P.t);o.rk=Math.round(H.oppRank(P,M));o.of=s==='nfl'?32:32}
  o.time=x.time||((s==='nba'?NBAH:s==='nfl'?NFLH:NHLH).gameOf(P.t)||{}).time||((s==='nba'?NBAH.gameOf(P.t):null)||{}).tip||'';return o}
const avs=(s,t)=>{try{return s==='nba'?NBAH.avs({t}):s==='nfl'?NFLH.avs(t):NHLH.avs(t)}catch(e){return''}};
const tile=(s,t,cls)=>`<span class="tt ${cls||''}" style="${avs(s,t)}">${esc(t)}</span>`;
const ini=n=>String(n||'').replace(/[^A-Za-z .'-]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const avatar=(s,x)=>`<span class="pav" data-pk="${s}|${esc(x.name)}" style="${avs(s,x.t)}">${esc(ini(x.name))}</span>`;
function spark(v,line,w,h,cls){if(!v||v.length<2)return'';const mx=Math.max(...v,line||0)*1.1||1,mn=0,X=i=>i*(w/(v.length-1)),Y=y=>h-2-(y-mn)/(mx-mn)*(h-4);
  const d=v.map((y,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(y).toFixed(1)).join(' ');
  return `<svg class="spk ${cls||''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${line!=null?`<line x1="0" x2="${w}" y1="${Y(line).toFixed(1)}" y2="${Y(line).toFixed(1)}" class="ln"/>`:''}<path d="${d} L${w} ${h} L0 ${h}Z" class="ar"/><path d="${d}" class="st"/></svg>`}
const sideS=x=>x.side==='Over'?'Over':'Under';
const hrOf=x=>{const v=x.ser||[];if(!v.length)return null;return v.filter(y=>x.side==='Over'?y>x.line:y<x.line).length/v.length};

/* ---------- sections ---------- */
function liveStrip(s){const G=gamesOf(s),n=G.length,lv=LIVE[s];
  return `<div class="dk dstrip"><span class="lvb"><i></i>${lv&&lv.live?'LIVE':'TODAY'}</span><span class="sep"></span><span>${n} game${n===1?'':'s'} today${lv&&lv.ok?` <em>·</em> ${lv.live} in progress`:''}</span><span class="dt">${ic(I.cal)}${esc(etNice())}</span></div>`}
function hero(s,L){const x=L[0];if(!x)return`<div class="dk dhero empty"><div class="hbadge">${ic(I.crown)}TODAY'S EDGE</div><p>No priced props with a model edge in your odds range (-200 to +137) right now. Prices refresh every 2 hours.</p></div>`;
  const hr=hrOf(x);
  return `<button type="button" class="dk dhero" data-open="${esc(x.id)}" data-m="${esc(x.m)}"><div class="hglow"></div>
   <div class="hl">${avatar(s,x).replace('pav','pav big')}</div>
   <div class="hb"><div class="hbadge">${ic(I.crown)}TODAY'S EDGE</div></div>
   <div class="hedge"><b>+${(x.edge*100).toFixed(1)}%</b><small>EDGE</small></div>
   <div class="hr"><h2>${esc(x.name)} ${sideS(x)} ${x.line} ${esc(x.lab)}</h2><p class="hsub">vs ${esc(x.opp||'')} · ${esc(x.time||'')} · ${esc(x.book||'')}</p></div>
   ${spark(x.ser,x.line,300,46,'hsp')}
   <div class="hstats"><div><span>Line</span><b>${x.line}</b></div><div><span>Odds</span><b>${fo(x.pr)}</b></div><div><span>Model Proj.</span><b>${f1(x.proj)}</b></div><div><span>Implied Prob.</span><b>${pc(x.ip)}</b></div><div><span>Model Prob.</span><b>${pc(x.p)}</b></div></div>
   ${hr!=null?`<p class="hfoot">Hit ${Math.round(hr*x.ser.length)}/${x.ser.length} last ${x.ser.length}${x.rk?` · opp. rank #${x.rk} of ${x.of} for this stat`:''}</p>`:''}</button>`}
function topOpp(s,L){const R=L.slice(1,7);if(!R.length)return'';
  return `<section class="dk"><div class="dh">${ic(I.star)}<h3>Top Opportunities</h3><a href="#${s==='nhl'?'nhroi':'roi'}">View All ${ic(I.arrow)}</a></div>
   <div class="dtw"><table class="dtab"><thead><tr><th>Player</th><th>Odds</th><th>Hit L10</th><th>Proj.</th><th>Edge</th></tr></thead><tbody>
   ${R.map(x=>{const h=hrOf(x);return`<tr data-open="${esc(x.id)}" data-m="${esc(x.m)}" tabindex="0"><td><span class="pn">${avatar(s,x)}<span><b>${esc(x.name)}</b><small>${esc(x.lab)} ${sideS(x)} ${x.line}</small></span></span></td><td>${fo(x.pr)}</td><td class="${h!=null&&h>=.6?'gtx':''}">${h!=null?pc(h):'–'}</td><td>${f1(x.proj)}</td><td><span class="echip">+${(x.edge*100).toFixed(1)}%</span></td></tr>`}).join('')}
   </tbody></table></div><p class="dnote">Model Prob. = half the player sim, half the market's no-vig price. Edge = Model Prob. minus the price's implied chance.</p></section>`}
function matchup(s,L){const x=L[0];if(!x||!x.P)return'';const t=x.t,o=x.opp;if(!o)return'';
  let gr='–';if(x.rk){const of=x.of||32,r=x.side==='Under'?of+1-x.rk:x.rk;try{gr=NFLH.grade(r*32/of)}catch(e){}}
  let left='',pace='';
  if(s==='nba'){const T=NBAD.teams||{},A=T[t]||{},B=T[o]||{};const rank=(k,v,desc)=>{const all=Object.values(T).map(q=>q[k]).filter(q=>q!=null).sort((a,b)=>desc?b-a:a-b);return all.indexOf(v)+1};
    left=`<div class="mtm">${tile(s,t)}<div><b>${f1(A.off)}</b><span>Offense</span><small>#${rank('off',A.off,true)} of tonight's ${Object.keys(T).length}</small></div></div><span class="mvs">VS</span><div class="mtm"><div><b>${f1(B.dfn)}</b><span>Defense</span><small>#${rank('dfn',B.dfn,false)} of tonight's ${Object.keys(T).length}</small></div>${tile(s,o)}</div>`;
    pace=f1(((A.pace||0)+(B.pace||0))/2)}
  else if(s==='nfl'){const T=NFLH.ND.teams||{},A=T[t]||{},B=T[o]||{};left=`<div class="mtm">${tile(s,t)}<div><b>${f1(A.pf)}</b><span>Pts for / g</span></div></div><span class="mvs">VS</span><div class="mtm"><div><b>${f1(B.pa)}</b><span>Pts allowed / g</span></div>${tile(s,o)}</div>`}
  else{const T=NHLH.HD.teams||{},A=T[t]||{},B=T[o]||{};left=`<div class="mtm">${tile(s,t)}<div><b>${f1(A.pf&&A.pf.g)}</b><span>Goals for / g</span></div></div><span class="mvs">VS</span><div class="mtm"><div><b>${f1(B.al&&B.al.g!=null?B.al.g:null)}</b><span>Goals allowed / g</span></div>${tile(s,o)}</div>`}
  let inj=0;try{inj=[t,o].reduce((a,q)=>a+XT.injList(s,q).filter(r=>/out|doubt/i.test(r[2])).length,0)}catch(e){}
  const impact=inj>=4?'High':inj>=2?'Medium':'Low';
  return `<section class="dk"><div class="dh">${ic(I.target)}<h3>Matchup Intelligence</h3><a href="#${s==='nba'?'matchups':s==='nfl'?'nmatch':'nhmatch'}">View Analysis ${ic(I.arrow)}</a></div>
   <p class="dsub">${esc(x.name)} ${sideS(x)} ${x.line} ${esc(x.lab)}</p>
   <div class="mi"><div class="mil">${left}</div><div class="mir"><div><span>${s==='nba'?'Pace':'Game total'}</span><b>${s==='nba'?pace:gtot(s,t,o)}</b></div><div><span>Opp. Rank</span><b>${x.rk?ord(x.rk):'–'}</b></div><div><span>Injury Impact</span><b>${impact}</b></div>
   <div class="mg"><span>Matchup Grade</span><b class="g${gr[0]}">${esc(gr)}</b></div></div></div>
   <p class="dnote">Opp. Rank: 1 = allows the least of this stat, ${x.of||32} = allows the most. Injury Impact counts players listed out or doubtful for both teams (ESPN).</p></section>`}
function gtot(s,t,o){const g=gamesOf(s).find(q=>(q.a===t&&q.h===o)||(q.a===o&&q.h===t));if(!g)return'–';let od=null;try{od=XT.gameOdds(s,g.a,g.h)}catch(e){}return od&&od.tot&&od.tot.o?od.tot.o[0]:g.total!=null?g.total:'–'}
const ord=n=>n+(['th','st','nd','rd'][((n%100-20)%10+10)%10]||'th').replace(/^(st|nd|rd)$/,m=>(n%100>10&&n%100<14)?'th':m);
function trending(s){const out=[];const MK=s==='nba'?[['pts','PTS']]:s==='nfl'?[['py','Pass Yds'],['ry','Rush Yds'],['rcy','Rec Yds']]:[['pts','PTS'],['sog','SOG']];
  const ps=s==='nba'?(NBAD.players||[]).filter(P=>NBAH.gameOf(P.t)&&P.mp10>=20):((s==='nfl'?NFLH.ND:NHLH.HD).players||[]).filter(P=>(s==='nfl'?NFLH:NHLH).gameOf(P.t));
  ps.forEach(P=>MK.forEach(([m,l])=>{const all=seriesOf(s,P,m,82);if(all.length<(s==='nfl'?5:10))return;const r=all.slice(s==='nfl'?-3:-5),ra=r.reduce((a,b)=>a+b,0)/r.length,sa=all.reduce((a,b)=>a+b,0)/all.length;
    const floor={pts:s==='nba'?12:.75,py:180,ry:45,rcy:40,sog:2}[m];if(sa<floor)return;out.push({P,m,l,ra,sa,ch:ra/sa-1,ser:all.slice(-10),k:r.length})}));
  const seen={},T=out.sort((a,b)=>b.ch-a.ch).filter(x=>!seen[x.P.n]&&(seen[x.P.n]=1)).slice(0,6);if(!T.length)return'';
  return `<section class="dk"><div class="dh">${ic(I.fire)}<h3>Trending Players</h3><a href="#${s==='nfl'?'ntrend':s==='nba'?'trends':'streaks'}">View All ${ic(I.arrow)}</a></div>
   <div class="trw">${T.map(x=>`<button type="button" class="trc" data-open="${esc(x.P.t+'|'+x.P.n)}" data-m="${x.m}">${avatar(s,{t:x.P.t,name:x.P.n})}<b>${esc(x.P.n)}</b><span class="up">+${(x.ch*100).toFixed(1)}%</span><small>${esc(x.l)} last ${x.k}: ${f1(x.ra)} vs ${f1(x.sa)}</small>${spark(x.ser,null,120,30,'tsp')}</button>`).join('')}</div></section>`}
function gamesOf(s){if(s==='nba')return(NBAD.games||[]).map(g=>({a:g.away,h:g.home,time:g.tip}));
  if(s==='nfl')return(NFLH.ND.games||[]).filter(g=>!g.done&&g.day>=etDay()).map(g=>({a:g.away,h:g.home,time:tf(g.time),day:g.day,spread:g.spread,total:g.total}));
  return(NHLH.HD.games||[]).map(g=>({a:g.away,h:g.home,time:g.time}))}
const tf=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(t||''));if(!m)return t||'';const h=+m[1];return((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')};
function gline(s,g){let o=null;try{o=XT.gameOdds(s,g.a,g.h)}catch(e){}const out=[];
  if(o&&o.sp&&o.sp.h)out.push(`<span><small>Spread</small><b>${esc(g.h)} ${o.sp.h[0]>0?'+':''}${o.sp.h[0]}</b></span>`);else if(g.spread!=null)out.push(`<span><small>Spread</small><b>${esc(g.h)} ${g.spread>0?'-':'+'}${Math.abs(g.spread)}</b></span>`);
  if(o&&o.tot&&o.tot.o)out.push(`<span><small>Total</small><b>${o.tot.o[0]}</b></span>`);else if(g.total!=null)out.push(`<span><small>Total</small><b>${g.total}</b></span>`);
  if(o&&o.ml&&o.ml.a&&o.ml.h)out.push(`<span><small>ML</small><b>${fo(o.ml.a[0])} / ${fo(o.ml.h[0])}</b></span>`);
  return out.join('')||'<span><small>Lines</small><b>not posted</b></span>'}
function gameCenter(s){const G=gamesOf(s);if(!G.length)return'';const mp=s==='nba'?'matchups':s==='nfl'?'nmatch':'nhmatch';
  return `<section class="dk"><div class="dh">${ic(I.cal)}<h3>Game Center</h3><span class="gcn">${G.length} game${G.length===1?'':'s'}</span></div>
   <div class="gcl">${G.slice(0,12).map(g=>`<div class="gcr"><div class="gct"><b>${esc(g.time||'')}${/PM|AM/.test(g.time||'')?' ET':''}</b><small>${SPN[s]}</small></div>
    <div class="gcm">${tile(s,g.a)}<em>@</em>${tile(s,g.h)}</div><div class="gco">${gline(s,g)}</div><a class="gcb" href="#${mp}">Research ${ic(I.arrow)}</a></div>`).join('')}</div>
   <p class="dnote">Lines are Kalshi or Polymarket prices when posted; NFL falls back to the schedule's spread and total.</p></section>`}
function feed(){let T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}if(!T.length)return'';const R=T.slice(-3).reverse();
  return `<section class="dk"><div class="dh">${ic(I.doc)}<h3>Research Feed</h3><a href="#topplays">View More ${ic(I.arrow)}</a></div>
   ${R.map(p=>{const pic=(p.pics||[])[0],r=p.res==='W'?['WIN','g']:p.res==='L'?['LOSS','r']:['PENDING','y'];const why=String(p.discord||'').split('\n').filter(l=>/^[•\-]/.test(l.trim())).slice(0,1).join(' ').replace(/^[•\-]\s*/,'');
     return `<a class="rf" href="#topplays">${pic&&pic.u?`<img src="${pic.u}" alt="" loading="lazy">`:''}<div><b>${esc(p.player)}${p.side?' '+esc(p.side)+' '+esc(p.line):''} ${esc(p.mkt||'')}</b><small>${esc(p.date||'')} · ${esc(String(p.sp||'').toUpperCase())} · ${esc(p.odds||'')}</small>${why?`<p>${esc(why.slice(0,160))}${why.length>160?'…':''}</p>`:''}</div><span class="pbad ${r[1]}">${r[0]}</span></a>`}).join('')}</section>`}

/* ---------- live count (ESPN scoreboard; GitHub site only) ---------- */
const LIVE={};const API={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl'};
async function liveCount(s){if(LIVE[s]&&Date.now()-LIVE[s].t<60000)return;LIVE[s]={t:Date.now(),ok:false,live:0};
  try{const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+API[s]+'/scoreboard',{cache:'no-store'});const j=await r.json();
    LIVE[s]={t:Date.now(),ok:true,live:(j.events||[]).filter(e=>((e.status||{}).type||{}).state==='in').length};const st=document.querySelector('.dash .dstrip');if(st&&sp()===s)st.outerHTML=liveStrip(s)}catch(e){}}

/* ---------- render ---------- */
function render(){if(!window.NBAD||!window.NFLH||!window.NHLH||!window.ROI)return;const s=sp(),pg=$('pg-'+HOMEP[s]);if(!pg||pg.hidden)return;
  let d=pg.querySelector(':scope > .dash');if(!d){d=document.createElement('div');d.className='dash';const sn=pg.querySelector(':scope > .subnav');(sn||pg.firstChild)&&(sn?sn.after(d):pg.prepend(d));
    const mh=document.createElement('h2');mh.className='dmore';mh.textContent='More from today';d.after(mh)}
  pg.classList.add('hasdash');
  d.innerHTML=liveStrip(s)+'<div class="dload">Loading today’s edges…</div>';
  setTimeout(()=>{let L=[];try{L=props(s)}catch(e){}
    const parts=[()=>liveStrip(s),()=>hero(s,L),()=>topOpp(s,L),()=>matchup(s,L),()=>trending(s),()=>gameCenter(s),()=>feed()];
    d.innerHTML=parts.map(f=>{try{return f()}catch(e){console.warn('dash',e);return''}}).join('')
      +`<p class="dnote dsrc">Prices: Kalshi${s==='nhl'?', Polymarket and FanDuel/DraftKings/Caesars via SportsGameOdds':''}. Player data through ${esc(s==='nba'?NBAD.asof:s==='nfl'?NFLH.ND.asof:NHLH.HD.asof)}. Research only, not a guarantee.</p>`;
    bell()},30);
  liveCount(s)}
function bell(){let n=0;try{n=window.ALERTCOUNT?ALERTCOUNT(sp()):ROI.checklist(sp()).filter(x=>x.score===5).length}catch(e){}const d=document.querySelector('#rjhd .rjdot');if(d){d.hidden=!n;d.textContent=n>9?'9+':n||''}}
document.addEventListener('click',e=>{const b=e.target.closest('.dash [data-open]');if(!b)return;e.preventDefault();const s=sp(),id=b.dataset.open,m=b.dataset.m;
  try{if(window.PROFILE){PROFILE.open(s,id);return}if(window.XT&&XT.openPlayer){XT.openPlayer(s,id,m);return}}catch(err){}location.hash=s==='nba'?'props':s==='nfl'?'nprops':'nhprops'});
document.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=e.target.closest&&e.target.closest('.dash tr[data-open]');if(r)r.click()}});
const run=()=>{paintChips();if(location.hash.slice(1)===HOMEP[sp()]||location.hash===''||location.hash==='#')setTimeout(render,20)};
header();addEventListener('hashchange',run);const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(run,60));setTimeout(run,0);
window.DASH={render,props};
})();
