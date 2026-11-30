/* RJ2KLTCH Sports Research (beta) Stage 3: player profiles (zone chart, assist map, passing grid), props table,
   side-by-side matchups and an EV calculator. Uses only the site's own data and ../data/charts.json (play-by-play). */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sp=()=>($('sportsel')||{}).value||'nba';
const imp=a=>a>0?100/(a+100):-a/(-a+100),dec=a=>a>0?1+a/100:1+100/-a,fo=a=>a==null?'–':(a>0?'+'+a:''+a);
const pc=x=>x==null||!isFinite(x)?'–':Math.round(x*100)+'%',f1=x=>x==null||!isFinite(x)?'–':(Math.round(x*10)/10).toFixed(1);
const avg=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
const ini=n=>String(n||'').replace(/[^A-Za-z .'-]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const avs=(s,t)=>{try{return s==='nba'?NBAH.avs({t}):s==='nfl'?NFLH.avs(t):NHLH.avs(t)}catch(e){return''}};
const ready=()=>window.NBAD&&window.NFLH&&window.NHLH&&window.XT&&XT.bookFor;

/* ---------- per-sport adapters ---------- */
function D(s){return s==='nba'?NBAD:s==='nfl'?NFLH.ND:NHLH.HD}
function H(s){return s==='nba'?NBAH:s==='nfl'?NFLH:NHLH}
function gameOf(s,t){const g=H(s).gameOf(t);return g||null}
function oppOf(s,t){try{return H(s).oppOf(t)}catch(e){return''}}
function markets(s,P){if(s==='nba')return NBAH.MKTS.map(([k,l])=>[k,l]);if(s==='nhl')return Object.entries(NHLH.M).map(([k,m])=>[k,m.l]);
  return Object.entries(NFLH.M).filter(([k,m])=>!m.pos||m.pos.includes(P.pos)).map(([k,m])=>[k,m.l])}
/* every game's value + home flag, oldest first */
function series(s,P,m){if(s==='nba')return NBAH.logsOf(P,m,200).map(x=>({v:x.v,h:!!x.home}));const M=H(s).M[m];return P.logs.map(l=>({v:M.g(l),h:!!l[2]}))}
function proj(s,P,m){try{return s==='nba'?NBAH.projOf(P,m):H(s).proj(P,H(s).M[m])}catch(e){return null}}
function fair(bk){const R=(bk.bk||[]).filter(r=>r[1]!=null&&r[2]!=null).map(r=>{const o=imp(r[1]),u=imp(r[2]);return o/(o+u)});return R.length?avg(R):(bk.o!=null&&bk.u!=null?imp(bk.o)/(imp(bk.o)+imp(bk.u)):null)}
function modelOver(s,P,m,line){try{const l={sp:s,id:P.t+'|'+P.n,m,line,side:'Over'},inf=NFLH.legInfo(l);return inf?NFLH.legProb(l,inf,800):null}catch(e){return null}}
const GR=[[.12,'A'],[.08,'A-'],[.05,'B+'],[.03,'B'],[.01,'B-'],[0,'C'],[-.03,'D']];
const grade=ev=>{if(ev==null)return'–';for(const[t,g]of GR)if(ev>=t)return g;return'F'};
/* one row of numbers for a player's market with a posted line */
function row(s,P,m,lab){const bk=XT.bookFor(s,P.n,m);if(!bk||bk.l==null)return null;const S=series(s,P,m),v=S.map(x=>x.v),L=bk.l;
  const hit=n=>{const r=v.slice(-n);return r.length?r.filter(x=>x>L).length/r.length:null};
  const hm=avg(S.filter(x=>x.h).map(x=>x.v)),aw=avg(S.filter(x=>!x.h).map(x=>x.v));
  const mo=modelOver(s,P,m,L),fq=fair(bk);let po=mo!=null&&fq!=null?.5*mo+.5*fq:mo!=null?mo:fq;
  const ev=(p,a)=>p==null||a==null?null:p*(dec(a)-1)-(1-p);
  const eo=ev(po,bk.o),eu=ev(po==null?null:1-po,bk.u);const best=eo==null&&eu==null?null:(eu==null||(eo!=null&&eo>=eu))?['Over',eo,bk.o,po,bk.ob]:['Under',eu,bk.u,1-po,bk.ub];
  return{P,m,lab,line:L,o:bk.o,u:bk.u,ob:bk.ob,ub:bk.ub,h5:hit(5),h10:hit(10),h15:hit(15),n:v.length,sea:avg(v),hm,aw,beo:bk.o!=null?imp(bk.o):null,beu:bk.u!=null?imp(bk.u):null,po,proj:proj(s,P,m),best,last:v.slice(-10)}}

/* ---------- chart data (lazy) ---------- */
let CH=null,CHP=null;
function charts(){if(CH)return Promise.resolve(CH);if(!CHP)CHP=fetch('../data/charts.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>CH=j).catch(()=>null);return CHP}
const qbKey=n=>{const p=String(n).replace(/\b(Jr|Sr|II|III|IV)\.?$/,'').trim().split(/\s+/);return p.length<2?n:p[0][0]+'.'+p.slice(1).join(' ')};

/* ---------- SVG: half court (feet; hoop at 0,0; drawn with y going up) ---------- */
const CY=y=>36-y;
function arcPts(cx,cy,r,a0,a1){const o=[];for(let i=0;i<=40;i++){const a=(a0+(a1-a0)*i/40)*Math.PI/180;o.push((cx+r*Math.cos(a)).toFixed(2)+','+CY(cy+r*Math.sin(a)).toFixed(2))}return o.join(' ')}
function court(inner){const L='class="cl"';return `<svg class="court" viewBox="-25.6 -0.6 51.2 42.6" role="img">
 <rect ${L} x="-25" y="${CY(36)}" width="50" height="${36+5.25}" fill="none"/>
 <rect ${L} x="-8" y="${CY(13.75)}" width="16" height="19" fill="none"/><rect ${L} x="-6" y="${CY(13.75)}" width="12" height="19" fill="none"/>
 <polyline ${L} fill="none" points="${arcPts(0,13.75,6,0,180)}"/><polyline ${L} fill="none" points="${arcPts(0,0,4,0,180)}"/>
 <circle ${L} cx="0" cy="${CY(0)}" r=".75" fill="none"/><line ${L} x1="-3" x2="3" y1="${CY(-1.25)}" y2="${CY(-1.25)}"/>
 <line ${L} x1="-22" x2="-22" y1="${CY(-5.25)}" y2="${CY(8.95)}"/><line ${L} x1="22" x2="22" y1="${CY(-5.25)}" y2="${CY(8.95)}"/>
 <polyline ${L} fill="none" points="${arcPts(0,0,23.75,22.1,157.9)}"/>${inner}</svg>`}
const ZPOS={rim:[0,1.5,'Rim'],paint:[0,9.5,'Paint / floater'],mid:[0,18.5,'Mid-range'],ab3:[0,29,'Above-break 3'],cl:[-19.6,3.5,'Corner 3'],cr:[19.6,3.5,'Corner 3']};
function zoneChart(name,C){const Z=(C.nba.zones||{})[name];if(!Z)return'';const lg=C.nba.lg,lgz=z=>lg[z==='cl'||z==='cr'?'c3':z];
  let boxes='',best=null,most=null,att=0,thr=0;
  for(const z in ZPOS){const r=Z[z];if(!r||!r[1])continue;const [x,y]=ZPOS[z],p=r[0]/r[1],d=p-lgz(z),col=d>.02?'g':d<-.02?'r':'y',w=z==='cl'||z==='cr'?7.4:9.2;
    att+=r[1];if(z==='ab3'||z==='cl'||z==='cr')thr+=r[1];if(r[1]>=8&&(!best||d>best[1]))best=[ZPOS[z][2],d];if(!most||r[1]>most[1])most=[ZPOS[z][2],r[1]];
    boxes+=`<g class="zb ${col}"><rect x="${x-w/2}" y="${CY(y+2.8)}" width="${w}" height="5.6" rx="1"/><text x="${x}" y="${CY(y+.4)}" class="zp">${Math.round(p*100)}%</text><text x="${x}" y="${CY(y-1.6)}" class="zs">${r[0]}/${r[1]} · lg ${Math.round(lgz(z)*100)}%</text></g>`}
  return `<section class="chc"><div class="chh"><b>ZONE CHART</b><span>FG% by zone vs the league average</span></div>${court(boxes)}
   <div class="chs"><div><span>Best zone</span><b class="gt">${best?esc(best[0]):'–'}</b></div><div><span>Most shots</span><b>${most?esc(most[0]):'–'}</b></div><div><span>3PA share</span><b>${att?Math.round(thr/att*100)+'%':'–'}</b></div></div>
   <p class="chf">ESPN play-by-play · season thru ${esc(C.nba.thru)} · green = better than league from that spot, red = worse</p></section>`}
function assistMap(name,C){const A=(C.nba.ast||{})[name];if(!A)return'';const n=A.p.length,th=A.p.filter(p=>p[2]).length;
  const dots=A.p.map(([x,y,t])=>t?`<rect class="a3" x="${x-.55}" y="${CY(y)-.55}" width="1.1" height="1.1" transform="rotate(45 ${x} ${CY(y)})"/>`:`<circle class="a2" cx="${x}" cy="${CY(y)}" r=".6"/>`).join('');
  const mx=Math.max(...A.top.map(t=>t[1]),1);
  return `<section class="chc"><div class="chh"><b>ASSIST MAP</b><span>Where teammates scored off his passes · gold = 3s, blue = 2s</span></div>${court(dots)}
   <p class="chl"><b>${n} assists · ${Math.round(th/n*100)}% to threes · ${A.mates} different teammates</b></p><p class="chk">TOP TARGETS</p>
   <div class="tbars">${A.top.map((t,i)=>`<div><span>${esc(t[0])}</span><i style="width:${(t[1]/mx*100).toFixed(0)}%" class="${i?'b':'g'}"></i><b>${t[1]}</b></div>`).join('')}</div>
   <p class="chf">ESPN play-by-play · season thru ${esc(C.nba.thru)}</p></section>`}
function passGrid(name,C){const Q=(C.nfl.pass||{})[qbKey(name)];if(!Q)return'';const cols={left:0,middle:1,right:2},rows=[['d','20+ yds'],['m','10-19 yds'],['s','0-9 yds'],['b','Behind line']];
  const cell=(b,l)=>{const r=Q.g[b+'|'+l];if(!r||!r[1])return'<div class="pgc e">–</div>';const p=r[0]/r[1],d=p-(C.nfl.lg[b+'|'+l]||p),c=d>.03?'g':d<-.03?'r':'y';
    return `<div class="pgc ${c}"><b>${Math.round(p*100)}%</b><small>${r[0]}/${r[1]} · ${r[2]} yds</small></div>`};
  return `<section class="chc"><div class="chh"><b>PASSING GRID</b><span>Completion % and yards by depth and direction</span></div>
   <div class="pgw"><div class="pgcols"><span></span><span>Left</span><span>Middle</span><span>Right</span></div>
   ${rows.map(([b,l])=>`<div class="pgr${b==='b'?' los':''}"><span class="pgl">${l}</span>${Object.keys(cols).map(c=>cell(b,c)).join('')}</div>`).join('')}</div>
   <div class="chs"><div><span>Comp</span><b>${(Q.cmp*100).toFixed(1)}%</b></div><div><span>Yds/att</span><b>${Q.ypa.toFixed(1)}</b></div><div><span>Deep (20+)</span><b>${Math.round(Q.deep*100)}%</b></div><div><span>TD-INT</span><b>${Q.td}-${Q.int}</b></div></div>
   <p class="chf">nflverse play-by-play · regular season thru week ${C.nfl.thru} · green = better than league from that spot, red = worse</p></section>`}
function lastBars(r){if(!r||!r.last.length)return'';const v=r.last,mx=Math.max(...v,r.line)*1.15||1;
  return `<section class="chc"><div class="chh"><b>LAST ${v.length} · ${esc(r.lab.toUpperCase())}</b><span>Each game vs the ${r.line} line</span></div>
   <div class="lbars">${v.map(x=>`<div class="${x>r.line?'o':'u'}"><i style="height:${Math.max(0,x/mx*100).toFixed(0)}%"></i><b>${x}</b></div>`).join('')}<span class="lbl" style="bottom:${(r.line/mx*100).toFixed(1)}%"></span></div></section>`}

/* ---------- player profile ---------- */
let LASTR=[];const PS={};try{Object.assign(PS,JSON.parse(localStorage.getItem('prof')||'{}'))}catch(e){}
const saveP=()=>{try{localStorage.setItem('prof',JSON.stringify(PS))}catch(e){}};
function pool(s){return(D(s).players||[]).filter(P=>gameOf(s,P.t))}
function findP(s,id){return(D(s).players||[]).find(P=>P.t+'|'+P.n===id)}
function defaultP(s){let L=[];try{L=window.DASH?DASH.props(s):[]}catch(e){}if(L[0])return L[0].id;const p=pool(s).sort((a,b)=>(b.mp10||b.toi||b.gp||0)-(a.mp10||a.toi||a.gp||0))[0];return p?p.t+'|'+p.n:''}
function avgRow(s,P){const K=s==='nba'?[['pts','PTS'],['reb','REB'],['ast','AST'],['tpm','3PM']]:s==='nhl'?[['g','G'],['a','A'],['pts','PTS'],['sog','SOG']]:
   (P.pos==='QB'?[['py','PASS YDS'],['ptd','PASS TD'],['ry','RUSH YDS']]:P.pos==='RB'?[['ry','RUSH YDS'],['car','CAR'],['rcy','REC YDS']]:[['rcy','REC YDS'],['rec','REC'],['tgt','TGT']]);
  const v=m=>series(s,P,m).map(x=>x.v);
  return `<div class="pavg"><div class="ph"><span></span><b>Season</b><b>L10</b><b>L5</b></div>${K.map(([m,l])=>{const a=v(m);return`<div><span>${l}</span><b>${f1(avg(a))}</b><b>${f1(avg(a.slice(-10)))}</b><b>${f1(avg(a.slice(-5)))}</b></div>`}).join('')}</div>`}
function propCard(r){const b=r.best;return `<article class="prc"><div class="prh"><b>${esc(r.lab)}</b><span class="prl">${r.line}</span><button type="button" class="prsh" data-share="${esc(r.P.t+'|'+r.P.n+'|'+r.m)}" aria-label="Share card">Share</button><span class="prg g${(grade(b&&b[1])||'–')[0]}">${grade(b&&b[1])}</span></div>
  <div class="prgrid"><div><span>Over</span><b>${fo(r.o)}</b></div><div><span>Under</span><b>${fo(r.u)}</b></div><div><span>L5</span><b>${pc(r.h5)}</b></div><div><span>L10</span><b>${pc(r.h10)}</b></div><div><span>L15</span><b>${pc(r.h15)}</b></div>
   <div><span>Season avg</span><b>${f1(r.sea)}</b></div><div><span>Home / Away</span><b>${f1(r.hm)} / ${f1(r.aw)}</b></div><div><span>Proj.</span><b>${f1(r.proj)}</b></div><div><span>Break-even O</span><b>${pc(r.beo)}</b></div><div><span>Model O</span><b>${pc(r.po)}</b></div></div>
  ${b&&b[1]!=null?`<p class="prev ${b[1]>=0?'g':'r'}">Best side: <b>${b[0]} ${r.line} ${fo(b[2])}</b> · EV ${b[1]>=0?'+':'−'}$${Math.abs(b[1]*10).toFixed(2)} per $10 (${b[1]>=0?'+':''}${(b[1]*100).toFixed(1)}%) · ${esc(b[4]||'')}</p>`:''}</article>`}
async function renderProfile(){const o=$('profout');if(!o||!ready())return;const s=sp();if(!PS[s]||!findP(s,PS[s]))PS[s]=defaultP(s);const P=findP(s,PS[s]);
  const opts=pool(s).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${esc(p.n)} · ${esc(p.t)}"></option>`).join('');
  if(!P){o.innerHTML='<div class="empty">No players with a game today.</div>';return}
  const g=gameOf(s,P.t)||{},opp=g.home?oppOf(s,P.t):'',home=g.home===P.t,tm=(t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(t||''));if(!m)return t||'';const h=+m[1];return((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')})(g.tip||g.time);let ij=null;try{ij=XT.injOf(s,P.t,P.n)}catch(e){}
  const R=markets(s,P).map(([m,l])=>row(s,P,m,l)).filter(Boolean);LASTR=R;const top=R.slice().sort((a,b)=>((b.best||[])[1]||-9)-((a.best||[])[1]||-9))[0];
  o.innerHTML=`<div class="pfpick"><input id="pfq" list="pfl" placeholder="Search tonight's ${SPN[s]} players" aria-label="Player"><datalist id="pfl">${opts}</datalist></div>
   <section class="pfh"><span class="pfph"><span class="pfav" data-pk="${s}|${esc(P.n)}" style="${avs(s,P.t)}">${esc(ini(P.n))}</span><label class="pfadd">Photo<input type="file" accept="image/*" data-upl="${esc(s+'|'+P.n)}" hidden></label><small class="pfcred"></small></span><div><h2>${esc(P.n)}</h2><p>${esc(P.t)}${P.pos?' · '+esc(P.pos):''} · ${opp?`${home?'vs':'@'} ${esc(opp)}${tm?' · '+esc(tm)+' ET':''}`:'No game today'}</p>
    ${ij?`<p class="pfinj">${esc(ij[2])}: ${esc(ij[3]||'')}</p>`:''}</div><div class="pfbtns"><button type="button" class="btn alt pfstar" data-star="${esc(s+'|'+P.t+'|'+P.n)}">${window.WATCH&&WATCH.has(s,P.t+'|'+P.n)?'★ Watching':'☆ Watch'}</button><button type="button" class="btn alt pfold" data-old="1">Classic view</button></div></section>
   ${avgRow(s,P)}
   <h3 class="pfh3">Props <small>${R.length?'posted lines only':''}</small></h3>${R.length?R.map(propCard).join(''):'<div class="empty">No posted lines for this player right now. Lines refresh every 2 hours.</div>'}
   <p class="note">Model O = half the player sim, half the market's no-vig price. Break-even = the chance the price needs. EV is per $10 at the posted price. Grade is the value grade from EV (A = +12% or more, C = about even, F = below −3%).</p>
   <div id="pfch" class="pfch">${lastBars(top)}</div>`;
  const q=$('pfq');q.onchange=()=>{const v=q.value.split(' · ');const p=pool(s).find(x=>x.n===v[0]&&(!v[1]||x.t===v[1]));if(p){PS[s]=p.t+'|'+p.n;saveP();renderProfile()}};
  o.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{const r=LASTR.find(x=>x.P.t+'|'+x.P.n+'|'+x.m===b.dataset.share);if(r&&window.SHARECARD)SHARECARD(s,r)});
  o.querySelector('[data-old]').onclick=()=>{try{XT.openPlayer(s,P.t+'|'+P.n,top?top.m:(markets(s,P)[0]||[])[0])}catch(e){}};
  if(s!=='nhl'){const C=await charts();const box=$('pfch');if(!C||!box||PS[s]!==P.t+'|'+P.n)return;
    const add=s==='nba'?zoneChart(P.n,C)+assistMap(P.n,C):(P.pos==='QB'?passGrid(P.n,C):'');box.innerHTML=add+lastBars(top)}}
window.PROFILE={open(s,id){PS[s]=id;saveP();location.hash='player'}};
window.S3={row,markets,findP,pool,series,grade,allRows:s=>allRows(s),avs,ini,D,H};

/* ---------- props table ---------- */
const TS={sort:'ev',mk:'all',g:'all',q:''};const TC={};
function allRows(s){if(TC[s]&&Date.now()-TC[s].t<120000)return TC[s].r;const out=[];pool(s).forEach(P=>markets(s,P).forEach(([m,l])=>{const r=row(s,P,m,l);if(r)out.push(r)}));TC[s]={t:Date.now(),r:out};return out}
function renderTable(){const o=$('ptout');if(!o||!ready())return;const s=sp();o.innerHTML='<div class="empty">Crunching every posted prop…</div>';
  setTimeout(()=>{let R=allRows(s);const mks=[...new Set(R.map(r=>r.lab))];const games=[...new Set(R.map(r=>r.P.t))];
    if(TS.mk!=='all')R=R.filter(r=>r.lab===TS.mk);if(TS.q)R=R.filter(r=>r.P.n.toLowerCase().includes(TS.q.toLowerCase()));
    const key={ev:r=>(r.best||[])[1]??-9,h10:r=>r.h10??-1,h5:r=>r.h5??-1,name:r=>r.P.n}[TS.sort];R=R.slice().sort((a,b)=>TS.sort==='name'?key(a).localeCompare(key(b)):key(b)-key(a));
    o.innerHTML=`<div class="ptctl"><select id="ptmk" aria-label="Market"><option value="all">All markets</option>${mks.map(m=>`<option${m===TS.mk?' selected':''}>${esc(m)}</option>`).join('')}</select>
      <select id="ptsort" aria-label="Sort">${[['ev','Best EV'],['h10','L10 hit (Over)'],['h5','L5 hit (Over)'],['name','Name']].map(([k,l])=>`<option value="${k}"${k===TS.sort?' selected':''}>${l}</option>`).join('')}</select>
      <input id="ptq" type="search" placeholder="Search player" value="${esc(TS.q)}" aria-label="Search player"></div>
     <p class="mu">${R.length} posted props · hit rates are for the Over</p>
     <div class="ptw"><table class="ptab"><thead><tr><th>Player</th><th>Line</th><th>O / U</th><th>L5</th><th>L10</th><th>L15</th><th>Avg</th><th>H / A</th><th>BE O</th><th>Model O</th><th>Best EV</th><th>Grade</th></tr></thead><tbody>
     ${R.slice(0,250).map(r=>{const b=r.best||[];return`<tr data-pid="${esc(r.P.t+'|'+r.P.n)}"><td><span class="ptn"><span class="pav sm" data-pk="${s}|${esc(r.P.n)}" style="${avs(s,r.P.t)}">${esc(ini(r.P.n))}</span><span><b>${esc(r.P.n)}</b><small>${esc(r.P.t)} · ${esc(r.lab)}</small></span></span></td><td>${r.line}</td><td>${fo(r.o)} / ${fo(r.u)}</td><td>${pc(r.h5)}</td><td>${pc(r.h10)}</td><td>${pc(r.h15)}</td><td>${f1(r.sea)}</td><td>${f1(r.hm)} / ${f1(r.aw)}</td><td>${pc(r.beo)}</td><td>${pc(r.po)}</td>
       <td class="${b[1]>=0?'gt':'rt'}">${b[1]!=null?`${b[0][0]} ${b[1]>=0?'+':''}${(b[1]*100).toFixed(1)}%`:'–'}</td><td><span class="prg g${grade(b[1])[0]}">${grade(b[1])}</span></td></tr>`}).join('')}</tbody></table></div>
     <p class="note">Posted lines from Kalshi${s==='nhl'?', Polymarket and SportsGameOdds':''}. Tap a row for the player's profile.</p>`;
    $('ptmk').onchange=e=>{TS.mk=e.target.value;renderTable()};$('ptsort').onchange=e=>{TS.sort=e.target.value;renderTable()};
    const q=$('ptq');q.oninput=()=>{clearTimeout(q._t);q._t=setTimeout(()=>{TS.q=q.value;renderTable();setTimeout(()=>{const n=$('ptq');n.focus();n.setSelectionRange(n.value.length,n.value.length)},0)},300)};
    o.querySelectorAll('tr[data-pid]').forEach(t=>t.onclick=()=>PROFILE.open(s,t.dataset.pid))},20)}

/* ---------- side-by-side matchups ---------- */
let HG=0;
function teamRows(s,a,b){const r=[];
  if(s==='nba'){const T=NBAD.teams||{},A=T[a]||{},B=T[b]||{};r.push(['Offensive rating',A.off,B.off,1],['Defensive rating',A.dfn,B.dfn,0],['Pace',A.pace,B.pace,null]);
    ['pts','reb','ast','tpm'].forEach(k=>r.push([`${{pts:'Points',reb:'Rebounds',ast:'Assists',tpm:'Threes'}[k]} allowed`,(A.allowed||{})[k],(B.allowed||{})[k],0]))}
  else if(s==='nfl'){const T=NFLH.ND.teams||{},A=T[a]||{},B=T[b]||{};r.push(['Points for / g',A.pf,B.pf,1],['Points allowed / g',A.pa,B.pa,0],['Points for · last 5',A.pf5,B.pf5,1],['Points allowed · last 5',A.pa5,B.pa5,0])}
  else{const T=NHLH.HD.teams||{},A=T[a]||{},B=T[b]||{},x=(t,k)=>(t.x||{})[k];r.push(['Goals for / g',(A.pf||{}).g,(B.pf||{}).g,1],['Goals allowed / g',(A.al||{}).g,(B.al||{}).g,0],['Shots for / g',(A.pf||{}).sog,(B.pf||{}).sog,1],['Shots allowed / g',(A.al||{}).sog,(B.al||{}).sog,0],
    ['Expected goals for',x(A,'xgf'),x(B,'xgf'),1],['Expected goals against',x(A,'xga'),x(B,'xga'),0],['Power plays / g',x(A,'ppo'),x(B,'ppo'),1],['Team save %',(A.gl||{}).tsv,(B.gl||{}).tsv,1])}
  return r.filter(x=>x[1]!=null&&x[2]!=null)}
function topPlayers(s,t){const P=(D(s).players||[]).filter(p=>p.t===t);const k=s==='nba'?'pts':s==='nhl'?'pts':null;
  if(s==='nfl'){return P.map(p=>{const v=p.logs.slice(-5),y=avg(v.map(l=>(+l[3]||0)+(+l[8]||0)+(+l[12]||0)));return{n:p.n,v:y,l:'scrimmage+pass yds L5'}}).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v).slice(0,3)}
  return P.map(p=>({n:p.n,v:avg(series(s,p,k).slice(-10).map(x=>x.v)),l:'PTS L10'})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v).slice(0,3)}
function renderH2H(){const o=$('h2hout');if(!o||!ready())return;const s=sp(),G=(D(s).games||[]).filter(g=>s!=='nfl'||!g.done);if(!G.length){o.innerHTML='<div class="empty">No games today.</div>';return}
  if(HG>=G.length)HG=0;const g=G[HG],a=g.away,b=g.home;let od=null;try{od=XT.gameOdds(s,a,b)}catch(e){}
  const R=teamRows(s,a,b);const fmt=v=>Math.abs(v)<1&&v>0?v.toFixed(3).replace(/^0/,''):f1(v);
  o.innerHTML=`<select id="h2hg" class="h2hsel" aria-label="Game">${G.map((x,i)=>`<option value="${i}"${i===HG?' selected':''}>${esc(x.away)} @ ${esc(x.home)} · ${esc(x.tip||x.time||'')}</option>`).join('')}</select>
   <section class="h2h"><div class="h2t"><span class="pfav" style="${avs(s,a)}">${esc(a)}</span><b>${esc(a)}</b><small>Away</small></div><span class="h2vs">VS</span><div class="h2t"><span class="pfav" style="${avs(s,b)}">${esc(b)}</span><b>${esc(b)}</b><small>Home</small></div></section>
   ${od?`<div class="h2ln">${od.sp&&od.sp.h?`<div><span>Spread</span><b>${esc(b)} ${od.sp.h[0]>0?'+':''}${od.sp.h[0]}</b></div>`:''}${od.tot&&od.tot.o?`<div><span>Total</span><b>${od.tot.o[0]}</b></div>`:''}${od.ml&&od.ml.a?`<div><span>Moneyline</span><b>${fo(od.ml.a[0])} / ${fo(od.ml.h[0])}</b></div>`:''}</div>`:''}
   <section class="h2rows">${R.map(([l,x,y,hb])=>{const t=Math.abs(x)+Math.abs(y)||1,ba=hb==null?'':(hb?x>y:x<y)?'w':'',bb=hb==null?'':(hb?y>x:y<x)?'w':'';
     return`<div class="h2r"><b class="${ba}">${fmt(x)}</b><div class="h2bar"><i class="l ${ba}" style="width:${(Math.abs(x)/t*100).toFixed(0)}%"></i><i class="r ${bb}" style="width:${(Math.abs(y)/t*100).toFixed(0)}%"></i><span>${esc(l)}</span></div><b class="${bb}">${fmt(y)}</b></div>`}).join('')}</section>
   <section class="h2p">${[a,b].map(t=>`<div><h4>${esc(t)} leaders</h4>${topPlayers(s,t).map(p=>`<button type="button" class="h2pl" data-pid="${esc(t+'|'+p.n)}"><span class="pav sm" data-pk="${s}|${esc(p.n)}" style="${avs(s,t)}">${esc(ini(p.n))}</span><b>${esc(p.n)}</b><span>${f1(p.v)} ${esc(p.l)}</span></button>`).join('')||'<p class="mu">–</p>'}</div>`).join('')}</section>
   <p class="note">Green = the better side for that stat. ${s==='nba'?"NBA team numbers cover tonight's teams.":''} Lines are Kalshi${s==='nhl'?' / Polymarket':''} prices when posted.</p>`;
  $('h2hg').onchange=e=>{HG=+e.target.value;renderH2H()};o.querySelectorAll('[data-pid]').forEach(x=>x.onclick=()=>PROFILE.open(s,x.dataset.pid))}

/* ---------- EV calculator ---------- */
function renderEV(){const o=$('evcout');if(!o||o.dataset.on)return;o.dataset.on=1;
  o.innerHTML=`<section class="evc"><label>Your odds (American)<input id="evo" inputmode="numeric" value="-110"></label><label>Other side's odds (optional, for the no-vig price)<input id="evu" inputmode="numeric" placeholder="e.g. -110"></label>
   <label>Your win chance %<input id="evp" inputmode="decimal" placeholder="e.g. 58"></label><label>Stake $<input id="evs" inputmode="decimal" value="10"></label></section><div id="evr"></div>
   <p class="note">Break-even = how often the bet has to win at this price. No-vig = the market's own fair chance after removing the book's cut (needs both sides). EV = what the bet returns on average with your win chance. Math only, not a guarantee.</p>`;
  const num=id=>{const v=parseFloat(String($(id).value).replace(/[^\d.+-]/g,''));return isFinite(v)?v:null};
  const calc=()=>{const a=num('evo'),u=num('evu'),p=num('evp'),st=num('evs')||10;if(a==null||Math.abs(a)<100){$('evr').innerHTML='<div class="empty">Enter American odds like -110 or +150.</div>';return}
    const be=imp(a),d=dec(a),nv=u!=null&&Math.abs(u)>=100?be/(be+imp(u)):null,pp=p!=null?p/100:nv;const ev=pp!=null?pp*(d-1)-(1-pp):null;
    $('evr').innerHTML=`<div class="evout"><div><span>Decimal odds</span><b>${d.toFixed(2)}</b></div><div><span>Break-even</span><b>${(be*100).toFixed(1)}%</b></div><div><span>Payout on $${st}</span><b>$${(st*d).toFixed(2)}</b></div>
     <div><span>No-vig chance</span><b>${nv!=null?(nv*100).toFixed(1)+'%':'–'}</b></div><div><span>Book's cut</span><b>${nv!=null?((be+imp(u)-1)*100).toFixed(1)+'%':'–'}</b></div>
     <div class="${ev==null?'':ev>=0?'g':'r'}"><span>EV on $${st}${p==null&&nv!=null?' (no-vig)':''}</span><b>${ev==null?'Add your win chance':(ev>=0?'+':'−')+'$'+Math.abs(ev*st).toFixed(2)+' ('+(ev>=0?'+':'')+(ev*100).toFixed(1)+'%)'}</b></div></div>`};
  o.querySelectorAll('input').forEach(i=>i.oninput=calc);calc()}

/* ---------- routing ---------- */
const run=()=>{if(!ready())return;const h=location.hash.slice(1);if(h==='player')renderProfile();else if(h==='ptable')renderTable();else if(h==='h2h')renderH2H();else if(h==='evcalc')renderEV()};
addEventListener('hashchange',()=>setTimeout(run,10));const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(run,80));setTimeout(run,0);
})();
