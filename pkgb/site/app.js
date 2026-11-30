(function(){
const D=JSON.parse(document.getElementById('simdata').textContent),EH=JSON.parse(document.getElementById('ehdata').textContent),S=window.SIM;
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SKI={pts:0,reb:1,ast:2,tpm:3,stl:4,blk:5,tov:6};
const IDX={pts:1,reb:2,ast:3,tpm:4,stl:5,blk:6,tov:7};
window.SIDE=(()=>{try{return localStorage.getItem('side')==='Under'?'Under':'Over'}catch(e){return'Over'}})();window.SIDEFN=[];const hitS=(v,l)=>window.SIDE==='Under'?v<l:v>l;window.hitS=hitS;
window.sideSeg=()=>`<div class="segs sidetog" role="group" aria-label="Side">${['Over','Under'].map(s=>`<button type="button" class="seg${window.SIDE===s?' on':''}" data-sidetog="${s}" aria-pressed="${window.SIDE===s}">${s}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-sidetog]');if(!b)return;window.SIDE=b.dataset.sidetog;try{localStorage.setItem('side',window.SIDE)}catch(_){}const y=scrollY;window.SIDEFN.forEach(f=>{try{f()}catch(_){}});scrollTo(0,y)});
const MKTS=[['pts','Points'],['ast','Assists'],['reb','Rebounds'],['tpm','Threes'],['pra','Pts+Reb+Ast'],['pr','Pts+Reb'],['pa','Pts+Ast'],['ra','Reb+Ast'],['stl','Steals'],['blk','Blocks'],['tov','Turnovers'],['stocks','Stl+Blk']];
const SHORT={pts:'Pts',reb:'Reb',ast:'Ast',tpm:'3PT',stl:'Stl',blk:'Blk',tov:'TO',pr:'Pts+Reb',pa:'Pts+Ast',ra:'Reb+Ast',pra:'PRA',stocks:'Stl+Blk'};
const gameOf=t=>D.games.find(g=>g.away===t||g.home===t);
const oppOf=t=>{const g=gameOf(t);return g.away===t?g.home:g.away};
const parts=m=>S.COMBO[m]||[m];
const blend=(P,k)=>.35*P.sea[k]+.4*P.l10[k]+.25*P.l5[k];
const baseOf=(P,m)=>parts(m).reduce((a,k)=>a+blend(P,k),0);
function oF(P,k){const O=D.teams[oppOf(P.t)],L=D.league;const a=O.allowed[k]/L.allowed[k]-1,p=O.pos[P.pos][k]/L.pos[k][P.pos]-1;return k==='pts'?1+.5*.3*p:1+.5*(.6*a+.4*p)}
const projOf=(P,m)=>parts(m).reduce((a,k)=>a+blend(P,k)*oF(P,k),0);
function mscore(P,m){const O=D.teams[oppOf(P.t)];const v=parts(m).map(k=>.6*O.rk[k]+.4*O.prk[P.pos][k]);return v.reduce((a,b)=>a+b,0)/v.length}
function grade(sc){for(const[th,g]of[[26,'A+'],[24,'A'],[22,'A-'],[20,'B+'],[18,'B'],[16,'B-'],[14,'C+'],[12,'C'],[10,'C-'],[8,'D+'],[6,'D'],[4,'D-']])if(sc>=th)return g;return'F'}
const gcls=g=>g[0]==='A'?'g':g[0]==='B'?'l':g[0]==='C'?'y':g[0]==='D'?'o':'r';
const rcls=r=>r<=6?'r':r<=12?'o':r<=18?'y':r<=24?'l':'g';
const logsOf=(P,m,n)=>P.logs.slice(-n).map(l=>({v:parts(m).reduce((a,k)=>a+l[IDX[k]],0),opp:l[9],home:l[10],d:l[11]}));
const defLine=(P,m)=>Math.floor(baseOf(P,m))+.5;
/* parlay core */
window.PAR={legs:[],K:'parlay_v1',load(){try{this.legs=JSON.parse(localStorage.getItem(this.K)||'[]')||[]}catch(e){this.legs=[]}},save(){try{localStorage.setItem(this.K,JSON.stringify(this.legs))}catch(e){}},
 key(sp,id,m){return sp+'|'+id+'|'+m},has(sp,id,m){const k=this.key(sp,id,m);return this.legs.some(l=>l.k===k)}};
window.PAR.load();
const starBtn=(sp,id,m)=>`<button type="button" class="star${window.PAR.has(sp,id,m)?' on':''}" data-sp="${sp}" data-id="${esc(id)}" data-m="${m}" aria-label="Add to My Parlay" title="Add to My Parlay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>`;
window.PL=window.PL||{nba:{},nfl:{}};window.NBAD=D;window.NBAH={};
const LN={};const lineOf=(P,m)=>{const k=P.t+'|'+P.n+'|'+m;let bk=window.XT&&window.XT.bookFor?window.XT.bookFor('nba',P.n,m):null;return LN[k]!=null?LN[k]:bk?bk.l:window.PL.nba[k]!=null?window.PL.nba[k]:defLine(P,m)};const setLine=(P,m,v)=>{LN[P.t+'|'+P.n+'|'+m]=Math.max(0,Math.round(v*2)/2)};
const TCOL={ATL:['#e03a3e','#fff'],BKN:['#000000','#fff'],CHA:['#00788c','#fff'],CHI:['#ce1141','#fff'],CLE:['#860038','#fdbb30'],DEN:['#0e2240','#fec524'],DET:['#c8102e','#fff'],HOU:['#ce1141','#fff'],IND:['#002d62','#fdbb30'],LAL:['#552583','#fdb927'],NO:['#0c2340','#c8aa76'],OKC:['#007ac1','#fff'],ORL:['#0077c0','#fff'],PHX:['#1d1160','#e56020'],SAC:['#5a2d81','#fff'],TOR:['#ce1141','#fff'],UTAH:['#002b5c','#f9a01b'],WSH:['#002b5c','#e31837']};
const avs=P=>{const c=TCOL[P.t]||['#444','#fff'];return`background:linear-gradient(135deg,${c[0]} 55%,${c[1]} 56%);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)`};
const initials=n=>{const p=n.replace(/[.']/g,'').split(' ');return(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase()};
const hitOf=(P,m,line)=>{const l=logsOf(P,m,10);const h=l.filter(x=>x.v>line).length;return{h,n:l.length,l}};
const hrCls=(h,n)=>n?(h/n>=.6?'h':h/n>=.4?'m':'l'):'m';
const fmtO=p=>{const a=S.amer(p);return a==null?'—':(a>0?'+'+a:''+a)};
const moe=(p,n)=>(1.96*Math.sqrt(Math.max(p*(1-p),.0001)/n)*100).toFixed(1);
/* nav */
const GONE=['wnhome','mlhome'],SHP=['alerts','brief','injimp','watch','board','player','ptable','h2h','evcalc','compare','lines','plays','pod','record','ev','cards','moves','roi','check','finder','three','slate','settings','streaks','teammate','builder','corr','dvp','pace','role','parlay','topplays','backtest','milestones','td'],NBAP=['home','props','fb','trends','matchups','sim','live','psplit'].concat(SHP),NFLP=['nhome','nprops','nmatch','ntrend','nsim','nblitz','ndeep','live'].concat(SHP),NHLP=['nhhome','nhprops','nhmatch','nhsim','nhroi','live'].concat(SHP),WNP=['wnhome'].concat(SHP),MLP=['mlhome'].concat(SHP),SPL={nba:NBAP,nfl:NFLP,nhl:NHLP},SPOK=sp=>SPL[sp]?sp:'nba';
const PAGES=[...new Set(NBAP.concat(NFLP,NHLP,WNP,MLP,GONE))].filter(p=>document.getElementById('pg-'+p));
let SPORT='nba';try{SPORT=SPOK(localStorage.getItem('sport'))}catch(e){}
const DR=$('drawer'),SC=$('scrim'),MB=$('menubtn');
function menu(open){DR.classList.toggle('open',open);DR.setAttribute('aria-hidden',!open);if(open)DR.removeAttribute('inert');else DR.setAttribute('inert','');MB.setAttribute('aria-expanded',open);
  if(open){SC.hidden=false;requestAnimationFrame(()=>SC.classList.add('show'));$('menuclose').focus()}else{SC.classList.remove('show');setTimeout(()=>{if(!DR.classList.contains('open'))SC.hidden=true},220);MB.focus({preventScroll:true})}}
MB.onclick=()=>menu(true);$('menuclose').onclick=()=>menu(false);SC.onclick=()=>menu(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&DR.classList.contains('open'))menu(false)});
DR.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>menu(false)));
document.querySelectorAll('[data-swipe]').forEach(w=>{const t=w.querySelector('.swt'),n=w.querySelector('.sw-n'),k=[...t.children];
  const idx=()=>Math.round(t.scrollLeft/(t.clientWidth+12)),upd=()=>{n.textContent=(Math.min(k.length-1,Math.max(0,idx()))+1)+' / '+k.length};
  t.addEventListener('scroll',upd,{passive:true});
  w.querySelectorAll('.sw-b').forEach(b=>b.onclick=()=>{t.scrollTo({left:(idx()+ +b.dataset.d)*(t.clientWidth+12),behavior:'smooth'})});upd()});
addEventListener('plines',()=>{if(ST.detail)renderDetail();else renderProps()});
window.NBAH={MKTS,mscore,logsOf,grade,lineOf,projOf,SHORT,gameOf,oppOf,avs,initials,esc,starBtn,setSport(sp){SPORT=SPOK(sp);try{localStorage.setItem('sport',SPORT)}catch(_){}applySport()},openDetail(id,m){ST.mk=m;ST.detail=id;ST.sres=null;resetFlt();renderProps()}};
function applySport(){$('sportsel').value=SPORT;['nba','nfl','nhl'].forEach(s=>{$('nav-'+s).hidden=SPORT!==s});document.querySelectorAll('.ditem[data-sport],.ditem[data-hide]').forEach(b=>b.hidden=(!!b.dataset.sport&&b.dataset.sport!==SPORT)||(!!b.dataset.hide&&b.dataset.hide.split(',').includes(SPORT)))}
function route(){let h=(location.hash||'#home').slice(1);const ok=SPL[SPORT];if(!ok.includes(h))h=ok[0];if(location.hash!=='#'+h&&location.hash)history.replaceState(null,'','#'+h);PAGES.forEach(p=>{$('pg-'+p).hidden=p!==h});document.querySelectorAll('nav.bar button').forEach(b=>{const on=b.dataset.p===h;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});window.scrollTo(0,0)}
$('sportsel').onchange=e=>{SPORT=SPOK(e.target.value);try{localStorage.setItem('sport',SPORT)}catch(_){}applySport();location.hash=SPL[SPORT][0];route()};
applySport();
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.go}));
addEventListener('hashchange',route);
/* TRENDS */
const TM=[['usg','Usage %',l=>l[8],1],['fga','Shots (FGA)',l=>l[12],1],['tpa','3PA',l=>l[13],1],['av','Rebound chances',l=>l[15],1],['min','Minutes',l=>l[0],1],['pts','Points',l=>l[1],1],['reb','Rebounds',l=>l[2],1],['ast','Assists',l=>l[3],1],['tpm','Threes',l=>l[4],1]];
const TS={n:10,sort:'all',dir:'up'};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function trendRows(){const n=TS.n;return D.players.filter(P=>P.logs.length>n&&avg(P.logs.map(l=>l[0]))>=20).map(P=>{
  const ms=TM.map(([id,lab,g])=>{const all=P.logs.map(g),s=avg(all),r=avg(all.slice(-n)),pc=s>0?(r-s)/s*100:0;return{id,lab,s,r,pc}});
  const up=ms.filter(m=>m.pc>=3).length,dn=ms.filter(m=>m.pc<=-3).length,core=ms.slice(0,6),sc=avg(core.map(m=>Math.max(-40,Math.min(40,m.pc))));
  return{P,ms,up,dn,all:sc}}).filter(r=>TS.sort==='all'||true)}
function renderTrends(){const rows=trendRows(),dir=TS.dir==='up'?1:-1,k=TS.sort;
  const val=r=>k==='all'?r.all:r.ms.find(m=>m.id===k).pc;
  rows.sort((a,b)=>dir*(val(b)-val(a)));
  if(!rows.length){$('tout').innerHTML='<div class="empty">Nobody has more than '+TS.n+' games yet this season, so a Last '+TS.n+' window is just the full season. Try Last 5 or Last 10.</div>';return}
  const f=(x,id)=>id==='usg'||id==='min'?x.toFixed(1):x.toFixed(1);
  $('tout').innerHTML=rows.slice(0,30).map((r,i)=>{const P=r.P,hl=k==='all'?'':k;
    return`<div class="trc"><div class="trh"><span class="rk">${i+1}</span><span class="av" data-pk="nba|${P.n}" style="${avs(P)}">${initials(P.n)}</span><div class="who"><b>${esc(P.n)}</b><span>${P.t} ${gameOf(P.t).away===P.t?'@ '+gameOf(P.t).home:'vs '+gameOf(P.t).away} · ${P.pos} · ${r.up} up / ${r.dn} down</span></div><div class="sc ${val(r)>=0?'u':'d'}">${val(r)>=0?'+':''}${val(r).toFixed(0)}%</div></div>
    <div class="tg">${r.ms.map(m=>`<div class="tm ${m.pc>=3?'u':m.pc<=-3?'d':''}${m.id===hl?' hl':''}"><span>${m.lab}</span><b>${f(m.r,m.id)}</b><em>${m.pc>=3?'▲':m.pc<=-3?'▼':'–'} ${m.pc>0?'+':''}${m.pc.toFixed(0)}%</em><small>szn ${f(m.s,m.id)}</small></div>`).join('')}</div></div>`}).join('')}
$('tw').innerHTML=[5,10,20].map(n=>`<button type="button" class="seg${n===TS.n?' on':''}" data-n="${n}">Last ${n}</button>`).join('');
$('tw').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;TS.n=+b.dataset.n;$('tw').querySelectorAll('.seg').forEach(x=>x.classList.toggle('on',x===b));renderTrends()};
$('tsort').innerHTML='<option value="all">Overall (usage, shots, chances, minutes)</option>'+TM.map(m=>`<option value="${m[0]}">${m[1]}</option>`).join('');
$('tsort').onchange=e=>{TS.sort=e.target.value;renderTrends()};$('tdir').onchange=e=>{TS.dir=e.target.value;renderTrends()};
renderTrends();
/* SPLITS */
const SPS=[['pts','Points'],['reb','Rebounds'],['ast','Assists'],['tpm','Threes'],['pra','PRA']];
const SP={g:0,p:null,k:'pts'};
const spv=(l,k)=>parts(k).reduce((a,q)=>a+l[IDX[q]],0);
const tierOf=r=>r<=10?0:r<=20?1:2,TN=['toughest','middle','softest'];
const orank=(l,k)=>{const p=parts(k);return p.reduce((a,q)=>a+l[16][SKI[q]],0)/p.length};
const projMin=P=>.3*P.mp+.4*P.mp10+.3*P.mp5;
const f1=x=>x.toFixed(1);
function spCell(a,n,s){if(!n)return'<td class="na">–<small>0</small></td>';const d=s?(a-s)/s*100:0;return`<td><b>${f1(a)}</b><small class="${d>=3?'u':d<=-3?'d':''}">${d>0?'+':''}${d.toFixed(0)}% · ${n}</small></td>`}
function renderSplits(){const g=D.games[SP.g],P=D.players.find(x=>x.t+'|'+x.n===SP.p);if(!P){$('spout').innerHTML='';return}
  const opp=oppOf(P.t),O=D.teams[opp],pm=projMin(P);
  const sumrows=SPS.map(([k,lab])=>{const ors=parts(k).reduce((a,q)=>a+O.rk[q],0)/parts(k).length,tr=tierOf(ors);
    const all=P.logs,sea=avg(all.map(l=>spv(l,k)));
    const A=all.filter(l=>tierOf(orank(l,k))===tr),B=all.filter(l=>Math.abs(l[0]-pm)<=4),C=A.filter(l=>Math.abs(l[0]-pm)<=4);
    return`<tr class="${k===SP.k?'sel':''}" data-k="${k}"><td class="pl"><b>${lab}</b><span>opp ${Math.round(ors)}th · ${TN[tr]}</span></td><td><b>${f1(sea)}</b><small>${all.length}</small></td>${spCell(avg(A.map(l=>spv(l,k))),A.length,sea)}${spCell(avg(B.map(l=>spv(l,k))),B.length,sea)}${spCell(avg(C.map(l=>spv(l,k))),C.length,sea)}</tr>`}).join('');
  const k=SP.k,lab=SPS.find(s=>s[0]===k)[1],ors=parts(k).reduce((a,q)=>a+O.rk[q],0)/parts(k).length,tr=tierOf(ors);
  const same=P.logs.filter(l=>tierOf(orank(l,k))===tr&&Math.abs(l[0]-pm)<=4).slice(-8).reverse();
  const gl=same.length?`<div class="tw"><table style="min-width:0"><thead><tr><th>Date</th><th>Opp</th><th>Min</th><th>${lab}</th></tr></thead><tbody>${same.map(l=>`<tr><td>${l[11]}</td><td>${l[10]?'vs':'@'} ${l[9]}</td><td>${l[0]}</td><td><b>${spv(l,k)}</b></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No games yet that match both the defense type and the minutes.</div>';
  const sea=avg(D.players.filter(x=>x.pos===P.pos).map(x=>avg(x.logs.map(l=>spv(l,k)))));
  let sim=[];const strict=x=>Math.abs(x.mp-P.mp)<=6&&Math.abs(x.usg-P.usg)<=5;
  const pick=f=>D.players.filter(x=>x.pos===P.pos&&x.t!==P.t&&f(x)).map(x=>({x,gs:x.logs.filter(l=>l[9]===opp)})).filter(o=>o.gs.length);
  let sm=pick(strict),relaxed=false;if(sm.length<3){sm=pick(x=>Math.abs(x.mp-P.mp)<=8);relaxed=true}
  sm.sort((a,b)=>(Math.abs(a.x.mp-P.mp)+Math.abs(a.x.usg-P.usg))-(Math.abs(b.x.mp-P.mp)+Math.abs(b.x.usg-P.usg)));sm=sm.slice(0,10);
  const rowsS=sm.map(o=>{const s=avg(o.x.logs.map(l=>spv(l,k))),v=avg(o.gs.map(l=>spv(l,k))),d=s?(v-s)/s*100:0;return{o,s,v,d}});
  const tot=rowsS.length?avg(rowsS.map(r=>r.d)):0;
  const simH=rowsS.length?`<div class="tw"><table style="min-width:0"><thead><tr><th>Player</th><th>Min / Usg</th><th>Vs ${opp}</th><th>Season</th></tr></thead><tbody>${rowsS.map(r=>`<tr><td class="pl"><b>${esc(r.o.x.n)}</b><span>${r.o.x.t} · ${r.o.gs.length} gm${r.o.gs.length>1?'s':''}</span></td><td>${f1(r.o.x.mp)} / ${f1(r.o.x.usg)}</td><td><b>${f1(r.v)}</b><small class="${r.d>=3?'u':r.d<=-3?'d':''}">${r.d>0?'+':''}${r.d.toFixed(0)}%</small></td><td>${f1(r.s)}</td></tr>`).join('')}</tbody></table></div><div class="sumline">Similar ${P.pos}s average <b class="${tot>=3?'u':tot<=-3?'d':''}">${tot>0?'+':''}${tot.toFixed(0)}%</b> in ${lab.toLowerCase()} against ${opp} compared with their own season averages.${relaxed?' (Matched on minutes only; too few close matches on usage.)':''}</div>`:`<div class="empty">No similar players have played ${opp} yet this season.</div>`;
  $('spout').innerHTML=`<div class="trc"><div class="trh"><span class="av" data-pk="nba|${P.n}" style="${avs(P)}">${initials(P.n)}</span><div class="who"><b>${esc(P.n)}</b><span>${P.t} ${g.away===P.t?'@ '+g.home:'vs '+g.away} · ${P.pos} · projected ${f1(pm)} min</span></div></div>
  <div class="tw" style="margin-top:8px"><table class="spt" style="min-width:0"><thead><tr><th>Stat</th><th>Szn</th><th>Vs type</th><th>~${Math.round(pm)} min</th><th>Both</th></tr></thead><tbody>${sumrows}</tbody></table></div></div>
  <div class="segs" id="spk" role="group" aria-label="Stat" style="margin-top:12px">${SPS.map(s=>`<button type="button" class="seg${s[0]===k?' on':''}" data-k="${s[0]}">${s[1]}</button>`).join('')}</div>
  <h2>${lab}: vs ${TN[tr]} defenses at ~${Math.round(pm)} min</h2>${gl}
  <h2>Similar players vs ${opp}</h2>${simH}`;
  $('spk').onclick=e=>{const b=e.target.closest('[data-k]');if(b){SP.k=b.dataset.k;renderSplits()}};
  $('spout').querySelectorAll('tr[data-k]').forEach(r=>r.onclick=()=>{SP.k=r.dataset.k;renderSplits()})}
function fillSP(){const g=D.games[SP.g];const ps=D.players.filter(P=>(P.t===g.away||P.t===g.home)&&P.mp>=15).sort((a,b)=>b.mp-a.mp);
  $('spplayer').innerHTML=ps.map(P=>`<option value="${esc(P.t+'|'+P.n)}">${esc(P.n)} (${P.t})</option>`).join('');SP.p=ps.length?ps[0].t+'|'+ps[0].n:null;renderSplits()}
$('spgame').innerHTML=D.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home} · ${g.tip}</option>`).join('');
$('spgame').onchange=e=>{SP.g=+e.target.value;fillSP()};$('spplayer').onchange=e=>{SP.p=e.target.value;renderSplits()};
fillSP();
/* HOME */
$('slate').innerHTML=D.games.map((g,i)=>`<div class="gm"><span class="t">${g.tip}</span><b>${g.away}</b><em>@</em><b>${g.home}</b><span class="go"><button type="button" class="lk" data-g="${i}" data-to="props">Props</button><button type="button" class="lk" data-g="${i}" data-to="fb">1st basket</button></span></div>`).join('');
$('slate').querySelectorAll('.lk').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.to==='props'){ST.game=b.dataset.g;$('pgame').value=b.dataset.g;ST.detail=null;ST.shown=30;renderProps();location.hash='props'}else{FS.g=+b.dataset.g;FS.out='none';$('fbgame').value=b.dataset.g;renderFB();location.hash='fb'}}));
$('hstats').innerHTML=`<div><span>Games</span><b>${D.games.length}</b></div><div><span>Players</span><b>${D.players.length}</b></div><div><span>Data thru</span><b>${D.asof}</b></div>`;
const bestRows=Object.entries(EH).map(([t,v])=>{const b=v.best[0],w=v.worst[0];return`<tr><td class="pl"><b>${t[0]+t.slice(1).toLowerCase()}</b></td><td class="pl"><b>${esc(b.name)}</b><span>${b.team} ${b.home?'vs':'@'} ${b.opp} · ${b.grade}</span></td><td class="pl"><b>${esc(w.name)}</b><span>${w.team} ${w.home?'vs':'@'} ${w.opp} · ${w.grade}</span></td></tr>`}).join('');
$('htop').innerHTML=`<div class="tw"><table style="min-width:420px"><thead><tr><th>Stat</th><th style="color:var(--g)">Easiest</th><th style="color:var(--red)">Hardest</th></tr></thead><tbody>${bestRows}</tbody></table></div>`;
/* PROPS */
const ST={mk:'pts',game:'all',sort:'grade',q:'',shown:30,detail:null,dn:10,sims:10000,sres:null};
$('pgame').innerHTML='<option value="all">All games</option>'+D.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home}</option>`).join('');
$('psort').innerHTML='<option value="grade">Sort: Matchup</option><option value="edge">Sort: Edge vs line</option><option value="hit">Sort: L10 hit rate</option><option value="line">Sort: Line</option>';
function mktBar(box,cur,cb){box.innerHTML=MKTS.map(([k,l])=>`<button class="mk${k===cur?' on':''}" data-k="${k}" type="button" aria-pressed="${k===cur}">${l}</button>`).join('');box.querySelectorAll('.mk').forEach(b=>b.addEventListener('click',()=>cb(b.dataset.k)))}
function list(){
  const m=ST.mk,q=ST.q.trim().toLowerCase();
  let pl=D.players.filter(p=>q?p.n.toLowerCase().includes(q):p.mp>=18);
  if(ST.game!=='all'){const g=D.games[+ST.game];pl=pl.filter(p=>p.t===g.away||p.t===g.home)}
  const rows=pl.map(P=>{const line=lineOf(P,m),h=hitOf(P,m,line),sc=mscore(P,m),pr=projOf(P,m);return{P,line,h,sc,edge:pr-line,pr}});
  const key={grade:r=>-r.sc,edge:r=>-Math.abs(r.edge),hit:r=>-(r.h.n?r.h.h/r.h.n:0),line:r=>-r.line}[ST.sort];
  rows.sort((a,b)=>key(a)-key(b)||b.P.mp-a.P.mp);return rows}
function cardHTML(r){const{P,line,h,sc,pr,edge}=r,m=ST.mk,g=gameOf(P.t),home=g.home===P.t,opp=home?g.away:g.home,O=D.teams[opp];const gr=grade(sc);
  const sq=Array.from({length:10},(_,i)=>{const x=h.l[i-(10-h.l.length)];return x?`<i class="${x.v>line?'h':''}"></i>`:'<i class="n"></i>'}).join('');
  const k0=parts(m)[0];
  return`<article class="pc" data-id="${esc(P.t+'|'+P.n)}">${starBtn('nba',P.t+'|'+P.n,m)}<button class="ph" type="button" aria-expanded="false"><span class="av" data-pk="nba|${P.n}" style="${avs(P)};border-color:var(--${rcls(Math.round(sc))==='g'||rcls(Math.round(sc))==='l'?'g':'red'})">${initials(P.n)}</span><span><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${P.pos} · ${g.tip}</div></span><span class="chev">⌄</span></button>
  <div class="hit"><span>L10 hit</span><span class="sq">${sq}</span><span class="hr ${hrCls(h.h,h.n)}">${h.h}/${h.n}</span><span>Matchup <span class="gr ${gcls(gr)}">${gr}</span> <small>D #${Math.round(sc)}</small></span></div>
  ${window.XT&&window.XT.bk?window.XT.bk('nba',P.n,m,line):''}<div class="lnrow"><div class="lnbox"><button class="seg st" data-d="-0.5" type="button" aria-label="Lower line">−</button><span>${line.toFixed(1)} <small>${SHORT[m]}</small></span><button class="seg st" data-d="0.5" type="button" aria-label="Raise line">+</button></div><span class="pill ${Math.abs(edge)<.05?'':edge>=0?'e':'n'}">Proj ${pr.toFixed(1)}${Math.abs(edge)<.05?' · even':` · ${edge>=0?'Over':'Under'} ${Math.abs(edge).toFixed(1)}`}</span></div>${window.XT.bt(logsOf(P,m,40).map(x=>x.v),line,edge>=0?'Over':'Under')}
  <div class="ex">${window.XT.alerts('nba',P)}<div class="grid4"><div><span>Season avg</span><b>${parts(m).reduce((a,k)=>a+P.sea[k],0).toFixed(1)}</b></div><div><span>L10 avg</span><b>${parts(m).reduce((a,k)=>a+P.l10[k],0).toFixed(1)}</b></div><div><span>L5 avg</span><b>${parts(m).reduce((a,k)=>a+P.l5[k],0).toFixed(1)}</b></div><div><span>${SHORT[k0]} allowed rk</span><b>#${O.rk[k0]}</b></div><div><span>${opp} DefRtg rk</span><b>#${O.dfnRk}</b></div><div><span>Pace rk</span><b>#${O.paceRk}</b></div>${parts(m).includes('ast')?`<div><span>AST % (est.)</span><b>${P.astPct}%</b></div>`:''}${parts(m).includes('reb')?`<div><span>REB % (est.)</span><b>${P.rebPct}%</b></div><div><span>Rebound chances</span><b>${P.rebAvail}</b></div>`:''}<div><span>DVP vs ${P.pos}</span><b>#${O.prk[P.pos][k0]}</b></div><div><span>Usage</span><b>${P.usg}%</b></div><div><span>Minutes</span><b>${P.mp}</b></div></div>
  <div class="row2"><button class="btn open" type="button">Graph &amp; simulate</button></div></div></article>`}
function renderProps(){
  if(ST.detail){renderDetail();return}
  $('plist').hidden=false;$('pdetail').hidden=true;$('pctl').hidden=false;$('phead').hidden=false;
  mktBar($('mkts'),ST.mk,k=>{ST.mk=k;ST.shown=30;renderProps()});
  const rows=list();$('pcount').textContent=`${rows.length} players · lines are Kalshi or sportsbook lines when posted, otherwise each player's blended average (edit with − / +).`;
  const sh=rows.slice(0,ST.shown);
  $('plist').innerHTML=sh.length?sh.map(cardHTML).join('')+(rows.length>ST.shown?'<button class="btn alt more" type="button" id="more">Show more</button>':''):'<div class="empty">No players match.</div>';
  const mo=$('more');if(mo)mo.onclick=()=>{ST.shown+=30;renderProps()};
  $('plist').querySelectorAll('.pc').forEach(c=>{const id=c.dataset.id,P=D.players.find(p=>p.t+'|'+p.n===id);
    c.querySelector('.ph').onclick=()=>{const o=c.classList.toggle('open');c.querySelector('.ph').setAttribute('aria-expanded',o)};
    c.querySelectorAll('.st').forEach(b=>b.onclick=e=>{e.stopPropagation();setLine(P,ST.mk,lineOf(P,ST.mk)+parseFloat(b.dataset.d));const open=c.classList.contains('open');const r=list().find(x=>x.P===P);c.outerHTML=cardHTML(r);bind(P.t+'|'+P.n,open)});
    c.querySelector('.open').onclick=()=>{ST.detail=id;ST.sres=null;resetFlt();renderProps();window.scrollTo(0,0)}})}
function bind(id,open){/* rebind after single-card refresh */renderPropsKeep(id,open)}
function renderPropsKeep(id,open){const y=scrollY;renderProps();const c=[...$('plist').querySelectorAll('.pc')].find(x=>x.dataset.id===id);if(c&&open){c.classList.add('open');c.querySelector('.ph').setAttribute('aria-expanded','true')}scrollTo(0,y)}
$('pgame').onchange=e=>{ST.game=e.target.value;ST.shown=30;renderProps()};$('psort').onchange=e=>{ST.sort=e.target.value;renderProps()};$('psearch').oninput=e=>{ST.q=e.target.value;ST.shown=30;renderProps()};
/* DETAIL */
const curD=()=>D.players.find(p=>p.t+'|'+p.n===ST.detail);
function chartSVG(P,m,line,n){const l=logsOf(P,m,n),W=360,H=210,pt=28,pb=36,pl=6,pr=6,cw=W-pl-pr,bw=cw/l.length;
  const mx=Math.max(line*1.15,...l.map(x=>x.v*1.12),1),y=v=>pt+(H-pt-pb)*(1-v/mx);let g='';
  l.forEach((x,i)=>{const bx=pl+i*bw+bw*.12,w=bw*.76,yy=y(x.v);g+=`<rect x="${bx.toFixed(1)}" y="${yy.toFixed(1)}" width="${w.toFixed(1)}" height="${(H-pb-yy).toFixed(1)}" rx="2" class="${hitS(x.v,line)?'bg':'br'}"/><text x="${(bx+w/2).toFixed(1)}" y="${Math.min(H-pb-4,yy+13).toFixed(1)}" text-anchor="middle" class="val">${Number.isInteger(x.v)?x.v:x.v.toFixed(1)}</text><text x="${(bx+w/2).toFixed(1)}" y="${H-pb+12}" text-anchor="middle" class="lbl">${x.home?'':'@'}${x.opp}</text><text x="${(bx+w/2).toFixed(1)}" y="${H-pb+23}" text-anchor="middle" class="lbl">${x.d.replace('-','/')}</text>`});
  const ly=y(line);return`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Last ${l.length} games against the line">${g}<line x1="0" x2="${W}" y1="${ly}" y2="${ly}" class="ln"/><rect x="${W-50}" y="${ly-10}" width="44" height="20" rx="5" fill="var(--y)"/><text x="${W-28}" y="${ly+4}" text-anchor="middle" class="lt">${line.toFixed(1)}</text></svg>`}

function ctxHTML(P,m,O){const ps=parts(m),c=[['Usage',P.usg+'%'],['Minutes L5',P.mp5]];
  if(ps.includes('ast'))c.push(['AST % (est.)',P.astPct+'%']);
  if(ps.includes('reb'))c.push(['REB % (est.)',P.rebPct+'%'],['Rebound chances/g (est.)',P.rebAvail]);
  for(const k of ps)c.push([SHORT[k]+' allowed rk','#'+O.rk[k]],['DVP '+SHORT[k]+' vs '+P.pos,'#'+O.prk[P.pos][k]]);
  c.push(['Opp pace rk','#'+O.paceRk]);
  return`<div class="grid4 simbox">${c.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><p class="note" style="margin-top:-4px">Potential assists, passes made and tracked rebound chances aren't in the free box-score data. "Est." rows are estimated from box scores (not passes or potential assists, which need paid tracking data): teammate FG made = teammates' made shots while he's on the floor; rebound chances = missed shots (both teams) while he's on the floor. DVP rank: 1 = toughest, 30 = softest.</p>`}
function splitHTML(P,m){const ps=parts(m);if(!ps.every(k=>['pts','reb','ast','tpm'].includes(k)))return'<p class="note">With/without splits cover points, rebounds, assists and threes.</p>';
  const outs=ST._outs||[];if(!(P.sp||[]).length)return'<p class="note">No teammate with at least 2 games missed and 2 played this season.</p>';
  const sum=o=>ps.reduce((a,k)=>a+o[k],0);
  const rows=P.sp.map(x=>{const a=sum(x.w),b=sum(x.wo),d=b-a,on=outs.includes(x.n);return`<tr><td class="pl"><b>${esc(x.n)}</b><span>${x.ml?'Missed last game · ':''}${x.mp} min</span></td><td>${x.w.g} / ${x.wo.g}</td><td>${a.toFixed(1)}</td><td>${b.toFixed(1)}</td><td style="color:var(--${d>=0?'g':'red'})">${d>=0?'+':''}${d.toFixed(1)}</td><td>${x.w.usg}→${x.wo.usg}</td><td>${x.w.min}→${x.wo.min}</td><td><button class="seg${on?' on':''}" type="button" data-out="${esc(x.n)}">${on?'In sim ✓':'Sim without'}</button></td></tr>`}).join('');
  return`<div class="tw"><table style="min-width:620px"><thead><tr><th>Without</th><th>Games W / WO</th><th>With</th><th>Without</th><th>Δ</th><th>Usage %</th><th>Min</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><p class="note">Averages of ${ps.map(k=>SHORT[k]).join(' + ')} in games he played, with and without that teammate. Small samples, and the sim shrinks them toward normal.</p>`}

/* metrics, filters, what-if */
const MET={min:{l:'Minutes',g:l=>l[0],st:.5},usg:{l:'Usage %',g:l=>l[8],st:.5},fga:{l:'FGA',g:l=>l[12],st:1},tpa:{l:'3PA',g:l=>l[13],st:1},av:{l:'Rebound chances (est.)',g:l=>l[15],st:.5},
 ork:{l:'Opp allowed rk',g:(l,m)=>{const p=parts(m);return p.reduce((a,k)=>a+l[16][SKI[k]],0)/p.length},st:1},dvp:{l:'DVP rank',g:(l,m)=>{const p=parts(m);return p.reduce((a,k)=>a+l[17][SKI[k]],0)/p.length},st:1}};
function suggested(m){const p=parts(m);const a=[];if(p.includes('reb'))a.push('av');if(p.includes('pts'))a.push('fga');if(p.includes('tpm'))a.push('tpa');a.push('min','usg','ork','dvp');if(!a.includes('fga'))a.push('fga');return[...new Set(a)]}
function whatMetric(m){const p=parts(m);if(p.length!==1)return null;return{pts:'fga',reb:'av',tpm:'tpa'}[p[0]]||null}
ST.flt={};ST.fm=null;ST.wi=null;
function resetFlt(){ST.flt={};ST.fm=null;ST.wi=null}
function allLogs(P){return P.logs}
function metRange(P,id,m){const v=allLogs(P).map(l=>MET[id].g(l,m));const st=MET[id].st;return[Math.floor(Math.min(...v)/st)*st,Math.ceil(Math.max(...v)/st)*st]}
function filtered(P,m){let L=window.XT.splitOf(P.logs,oppOf(P.t),9,10);for(const[id,[lo,hi]]of Object.entries(ST.flt))L=L.filter(l=>{const v=MET[id].g(l,m);return v>=lo-1e-9&&v<=hi+1e-9});return L.slice(-ST.dn)}
function fitCount(P,m){let L=window.XT.splitOf(P.logs,oppOf(P.t),9,10);for(const[id,[lo,hi]]of Object.entries(ST.flt))L=L.filter(l=>{const v=MET[id].g(l,m);return v>=lo-1e-9&&v<=hi+1e-9});return L.length}
const valOf=(l,m)=>parts(m).reduce((a,k)=>a+l[IDX[k]],0);


window.GSMODE=()=>{try{return localStorage.getItem('gstyle')||'pro'}catch(e){return'pro'}};
window.proChart=function(items,line,o){o=o||{};const side=window.SIDE||'Over',hs=window.hitS||((v,l)=>v>l),GC='#22dd91',RC='#f05a45';
  const W=360,H=330,pl=34,pr=8,pt=34,pb=64,cw=W-pl-pr,N=items.length+(o.tonight?1:0),slot=cw/Math.max(N,1),bw=Math.min(slot*.74,46);
  const vmax=Math.max(line*1.18,...items.map(x=>x.v*1.12),1),raw=vmax/4,mag=Math.pow(10,Math.floor(Math.log10(raw))),stp=[1,2,2.5,5,10].map(k=>k*mag).find(s=>s>=raw)||raw,top=Math.ceil(vmax/stp)*stp,y=v=>pt+(H-pt-pb)*(1-v/top),yl=y(line),base=H-pb;
  const fs=slot<28?8.5:10.5,uid='pc'+Math.floor(Math.random()*1e6),up=side==='Over'?GC:RC,dn=side==='Over'?RC:GC;let g=`<defs><linearGradient id="${uid}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up}" stop-opacity="0"/><stop offset="1" stop-color="${up}" stop-opacity=".16"/></linearGradient><linearGradient id="${uid}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dn}" stop-opacity=".16"/><stop offset="1" stop-color="${dn}" stop-opacity="0"/></linearGradient></defs>`;
  g+=`<rect x="${pl}" y="${pt}" width="${cw}" height="${Math.max(0,yl-pt)}" fill="url(#${uid}u)"/><rect x="${pl}" y="${yl}" width="${cw}" height="${Math.max(0,base-yl)}" fill="url(#${uid}d)"/>`;
  for(let t=0;t<=top+1e-9;t+=stp){const yy=y(t);g+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="var(--muted)" stroke-opacity=".35" stroke-dasharray="1.5 4" stroke-linecap="round"/><text x="${pl-6}" y="${yy+4}" text-anchor="end" class="axv" style="fill:var(--muted);font-size:11px;font-weight:700">${Number.isInteger(t)?t:t.toFixed(1)}</text>`}
  items.forEach((x,i)=>{const cx=pl+slot*i+slot/2,bx=cx-bw/2,yy=y(x.v),h=Math.max(base-yy,x.v>0?3:0),hit=hs(x.v,line),col=hit?GC:RC,op=x.on===false?.3:1;
    g+=`<g opacity="${op}">${x.v>0?`<rect class="${hit?'bg':'br'}" x="${bx.toFixed(1)}" y="${(base-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(8,bw/2).toFixed(1)}" fill="${col}"/>`:''}<text x="${cx.toFixed(1)}" y="${(base-h-7).toFixed(1)}" text-anchor="middle" style="fill:${col};font-size:14px;font-weight:900">${Number.isInteger(x.v)?x.v:x.v.toFixed(1)}</text>
    ${x.sub!=null?(()=>{const[nm,u]=String(x.sub).split(' '),inb=h>=34,c=inb?'#0b0b09':'var(--muted)',yb=inb?base-17:base-h-34;return `<text x="${cx.toFixed(1)}" y="${yb.toFixed(1)}" text-anchor="middle" style="fill:${c};font-size:12px;font-weight:900">${nm}</text><text x="${cx.toFixed(1)}" y="${(yb+10).toFixed(1)}" text-anchor="middle" style="fill:${c};font-size:7.5px;font-weight:800;letter-spacing:.04em">${(u||'').toUpperCase()}</text>`})():''}<text x="${cx.toFixed(1)}" y="${base+16}" text-anchor="middle" style="fill:var(--muted);font-size:${fs}px;font-weight:700">${x.d||''}</text><text x="${cx.toFixed(1)}" y="${base+30}" text-anchor="middle" style="fill:var(--muted);font-size:10.5px;font-weight:700">${x.home?'vs':'@'}</text><text x="${cx.toFixed(1)}" y="${base+44}" text-anchor="middle" style="fill:var(--fg);font-size:11px;font-weight:900">${x.opp}</text></g>`});
  if(o.tonight){const i=items.length,cx=pl+slot*i+slot/2,bx=cx-bw/2,ty=y(line*.9);g+=`<rect x="${bx.toFixed(1)}" y="${ty.toFixed(1)}" width="${bw.toFixed(1)}" height="${(base-ty).toFixed(1)}" rx="8" fill="none" stroke="var(--muted)" stroke-dasharray="3 4"/><text x="${cx.toFixed(1)}" y="${(ty+20).toFixed(1)}" text-anchor="middle" style="fill:var(--muted);font-size:14px;font-weight:900">?</text><text x="${cx.toFixed(1)}" y="${base+16}" text-anchor="middle" style="fill:var(--muted);font-size:10.5px;font-weight:700">${o.tonight.d||'Next'}</text><text x="${cx.toFixed(1)}" y="${base+30}" text-anchor="middle" style="fill:var(--muted);font-size:10.5px;font-weight:700">${o.tonight.home?'vs':'@'}</text><text x="${cx.toFixed(1)}" y="${base+44}" text-anchor="middle" style="fill:var(--fg);font-size:11px;font-weight:900">${o.tonight.opp}</text>`}
  if(o.mv&&o.mv.length){const mv=o.mv,lo=Math.min(...mv),hi=Math.max(...mv),sp=Math.max(hi-lo,1e-6),yy=v=>pt+8+(base-pt-16)*(1-(v-lo)/sp),pts=mv.map((v,i)=>[pl+slot*i+slot/2,yy(v)]);g+=`<polyline points="${pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linejoin="round"/>`+pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="var(--blue)"/>`).join('')}
  {const cb=window.__cb;window.__cb=null;const fp=v=>v>0?'+'+v:String(v);let lab=String(line),ob='';
   if(cb&&Math.abs(+cb.l-line)<.01){const ov=side==='Under'?cb.u:cb.o;if(ov!=null)ob=`${side==='Under'?'U':'O'} ${fp(ov)}`}
   const w1=String(line).length*8.4+16,w2=ob?ob.length*7.2+14:0;
   g+=`<line x1="${pl}" x2="${W-pr}" y1="${yl}" y2="${yl}" stroke="#d9d9e0" stroke-opacity=".85" stroke-width="1.8" stroke-dasharray="9 6"/><rect x="2" y="${yl-11}" width="${w1+w2}" height="22" rx="11" style="fill:var(--card2);stroke:var(--line)"/><text x="${2+w1/2}" y="${yl+4.5}" text-anchor="middle" style="fill:var(--fg);font-size:12.5px;font-weight:900">${lab}</text>${ob?`<text x="${2+w1+w2/2-4}" y="${yl+4.5}" text-anchor="middle" style="fill:${side==='Under'?RC:GC};font-size:11.5px;font-weight:900">${ob}</text>`:''}`}
  const rate=k=>{const s=items.slice(-k).filter(x=>x.on!==false);return s.length?Math.round(s.filter(x=>hs(x.v,line)).length/s.length*100):null},seen=new Set(),ks=[5,10,20,items.length].filter(k=>k>0&&k<=items.length&&!seen.has(k)&&seen.add(k)),lab=k=>k===items.length&&k!==5&&k!==10&&k!==20?'ALL':'L'+k;
  const head=`<div class="prohd">${ks.map(k=>{const r=rate(k);return `<span><small>${lab(k)}</small><b style="color:${r>=50?GC:RC}">${r}%</b></span>`}).join('')}</div>`;
  return head+`<svg viewBox="0 0 ${W} ${H}" class="prochart" role="img" aria-label="Game log against the line">${g}</svg>`};
function chart2(P,m,line,L,fm){try{window.__cb=window.XT&&window.XT.bookFor?window.XT.bookFor('nba',P.n,m):null}catch(e){window.__cb=null}if(window.GSMODE()==='pro'){const fmt=d=>String(d).replace('-','/');try{return window.proChart(L.map(l=>({v:valOf(l,m),opp:l[9],home:!!l[10],d:fmt(l[11])})),line,{tonight:{opp:oppOf(P.t),home:gameOf(P.t).home===P.t,d:'Next'},mv:fm&&L.length?L.map(l=>MET[fm].g(l,m)):null})}catch(e){console.error(e)}}const W=360,H=220,pt=30,pb=38,pl=10,pr=34,cw=W-pl-pr,n=L.length+1,bw=cw/n;
  const vals=L.map(l=>valOf(l,m)),mx=Math.max(line*1.15,...vals.map(v=>v*1.12),1),y=v=>pt+(H-pt-pb)*(1-v/mx);let g='';
  L.forEach((l,i)=>{const v=vals[i],bx=pl+i*bw+bw*.12,w=bw*.76,yy=y(v);g+=`<rect x="${bx.toFixed(1)}" y="${yy.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,H-pb-yy).toFixed(1)}" rx="2" class="${hitS(v,line)?'bg':'br'}"/><text x="${(bx+w/2).toFixed(1)}" y="${Math.min(H-pb-4,yy+13).toFixed(1)}" text-anchor="middle" class="val">${Number.isInteger(v)?v:v.toFixed(1)}</text><text x="${(bx+w/2).toFixed(1)}" y="${H-pb+12}" text-anchor="middle" class="lbl">${l[10]?'':'@'}${l[9]}</text><text x="${(bx+w/2).toFixed(1)}" y="${H-pb+23}" text-anchor="middle" class="lbl">${l[11].replace('-','/')}</text>`});
  const tx=pl+L.length*bw+bw*.12,tw=bw*.76;g+=`<rect x="${tx.toFixed(1)}" y="${y(line*.9).toFixed(1)}" width="${tw.toFixed(1)}" height="${(H-pb-y(line*.9)).toFixed(1)}" rx="2" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${(tx+tw/2).toFixed(1)}" y="${(y(line*.9)+16).toFixed(1)}" text-anchor="middle" class="val" style="fill:var(--muted)">?</text><text x="${(tx+tw/2).toFixed(1)}" y="${H-pb+12}" text-anchor="middle" class="lbl">${gameOf(P.t).home===P.t?'':'@'}${oppOf(P.t)}</text><text x="${(tx+tw/2).toFixed(1)}" y="${H-pb+23}" text-anchor="middle" class="lbl">Tonight</text>`;
  let ov='',ax='';
  if(fm&&L.length){const mv=L.map(l=>MET[fm].g(l,m)),lo=Math.min(...mv),hi=Math.max(...mv),sp=Math.max(hi-lo,1e-6),yy=v=>pt+4+(H-pt-pb-8)*(1-(v-lo)/sp*.9-.05);
    const pts=mv.map((v,i)=>[pl+i*bw+bw/2,yy(v)]);ov=`<polyline points="${pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linejoin="round"/>`+pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="var(--blue)"/>`).join('');
    ax=`<text x="${W-4}" y="${pt+10}" text-anchor="end" class="lbl" style="fill:var(--blue)">${hi.toFixed(hi%1?1:0)}</text><text x="${W-4}" y="${H-pb-2}" text-anchor="end" class="lbl" style="fill:var(--blue)">${lo.toFixed(lo%1?1:0)}</text>`}
  const ly=y(line);return`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Game log against the line">${g}${ov}${ax}<line x1="0" x2="${W-pr+6}" y1="${ly}" y2="${ly}" class="ln"/><rect x="2" y="${ly-10}" width="40" height="20" rx="5" fill="var(--y)"/><text x="22" y="${ly+4}" text-anchor="middle" class="lt">${line.toFixed(1)}</text></svg>`}
function renderChart(){const P=curD();if(!P)return;const m=ST.mk,line=lineOf(P,m),L=filtered(P,m),vals=L.map(l=>valOf(l,m)),avg=vals.reduce((a,b)=>a+b,0)/(vals.length||1),h=vals.filter(v=>hitS(v,line)).length,sea=parts(m).reduce((a,k)=>a+P.sea[k],0);
  const act=Object.keys(ST.flt);
  $('dchart').innerHTML=sideSeg()+window.XT.bk('nba',P.n,m,line,window.SIDE)+`<div class="stat3"><div><span>Season avg</span><b>${sea.toFixed(1)}</b></div><div><span>Graph avg</span><b>${vals.length?avg.toFixed(1):'—'}</b></div><div><span>${window.SIDE} hit rate</span><b style="color:var(--${!vals.length?'muted':hrCls(h,vals.length)==='h'?'g':hrCls(h,vals.length)==='m'?'y':'red'})">${vals.length?Math.round(h/vals.length*100)+'%':'—'} <small style="font-size:12px;color:var(--muted)">${h}/${vals.length}</small></b></div></div>
  <div class="chart">${L.length?chart2(P,m,line,L,ST.fm):'<div class="empty">No games in that range. Widen a slider.</div>'}<div class="legend"><span><i style="background:var(--y)"></i>Line</span>${act.length?`<span>${fitCount(P,m)} of ${P.logs.length} games fit</span>`:''}${window.XT.spl!=='all'?`<span>${({home:'Home only',away:'Away only',h2h:'H2H'})[window.XT.spl]}</span>`:''}${ST.fm?`<span><i style="background:var(--blue)"></i>${MET[ST.fm].l}</span>`:''}</div><div class="segs" id="dn" style="margin:6px 4px 4px"></div>${window.XT.splitBar(P.logs,oppOf(P.t),9,10,'dsp')}</div>`;
  const mkSeg=(box,vals2,cur,cb)=>{box.innerHTML=vals2.map(v=>`<button class="seg${v===cur?' on':''}" type="button" data-v="${v}" aria-pressed="${v===cur}">L${v}</button>`).join('');box.querySelectorAll('.seg').forEach(b=>b.onclick=()=>cb(+b.dataset.v))};
  $('dsp').onclick=e=>{const b=e.target.closest('[data-sp]');if(!b)return;window.XT.spl=b.dataset.sp;renderChart();renderFilters()};
  mkSeg($('dn'),[5,10,Math.min(20,P.logs.length)].filter((v,i,a)=>a.indexOf(v)===i),ST.dn,v=>{ST.dn=v;renderChart();renderFilters()})}
function renderFilters(){const P=curD();if(!P)return;const m=ST.mk,ids=suggested(m);
  const chips=ids.map(id=>`<button class="fchip${ST.flt[id]?' on':ST.fm===id?' view':''}" type="button" data-f="${id}" aria-pressed="${!!ST.flt[id]}">${MET[id].l}${ST.flt[id]?': '+ST.flt[id][0]+' – '+ST.flt[id][1]:''}</button>`).join('');
  const sl=ids.filter(id=>ST.flt[id]).map(id=>{const[a,b]=metRange(P,id,m),[lo,hi]=ST.flt[id],st=MET[id].st;return`<div class="sl" data-s="${id}"><div class="slh"><b>${MET[id].l}</b><span class="mu">${lo} – ${hi}</span><button class="x" type="button" data-x="${id}" aria-label="Remove filter">✕</button></div><div class="dual"><div class="trk"><div class="fill"></div></div><input type="range" class="lo" min="${a}" max="${b}" step="${st}" value="${lo}" aria-label="${MET[id].l} minimum"><input type="range" class="hi" min="${a}" max="${b}" step="${st}" value="${hi}" aria-label="${MET[id].l} maximum"></div><div class="axr"><span>${a}</span><span>${b}</span></div></div>`}).join('');
  $('dflt').innerHTML=`<div class="fchips">${chips}</div>${sl}${Object.keys(ST.flt).length?'<button class="seg" id="fclr" type="button">Clear filters</button>':''}<p class="note">Tap a chip to add its slider and blue line. Drag the handles: any game outside the range is removed from the graph, and the average and hit rate update. Tap the chip again to remove the filter. Assist and rebound chances are box-score estimates, not tracking data.</p>`;
  $('dflt').querySelectorAll('.fchip').forEach(b=>b.onclick=()=>{const id=b.dataset.f;if(ST.flt[id]){delete ST.flt[id];ST.fm=Object.keys(ST.flt).pop()||null}else{const[a,bb]=metRange(P,id,m);ST.flt[id]=[a,bb];ST.fm=id}renderChart();renderFilters()});
  $('dflt').querySelectorAll('.x').forEach(b=>b.onclick=()=>{delete ST.flt[b.dataset.x];ST.fm=Object.keys(ST.flt).pop()||ST.fm;renderChart();renderFilters()});
  const clr=$('fclr');if(clr)clr.onclick=()=>{ST.flt={};renderChart();renderFilters()};
  $('dflt').querySelectorAll('.sl').forEach(el=>{const id=el.dataset.s,lo=el.querySelector('.lo'),hi=el.querySelector('.hi'),fill=el.querySelector('.fill'),lab=el.querySelector('.slh .mu'),a=+lo.min,b=+lo.max;
    const paint=()=>{const l=Math.min(+lo.value,+hi.value),h=Math.max(+lo.value,+hi.value);fill.style.left=((l-a)/(b-a||1)*100)+'%';fill.style.width=((h-l)/(b-a||1)*100)+'%';lab.textContent=l+' – '+h;return[l,h]};
    paint();const upd=()=>{const[l,h]=paint();ST.flt[id]=[l,h];ST.fm=id;renderChart();const ch=$('dflt').querySelector(`[data-f="${id}"]`);if(ch)ch.textContent=MET[id].l+': '+l+' – '+h};
    lo.oninput=upd;hi.oninput=upd})}
function renderWhat(){const P=curD();if(!P)return;const m=ST.mk,id=whatMetric(m),box=$('dwhat');
  if(!id){box.innerHTML='<p class="note">"What if he gets more chances" works on single stats (points, assists, rebounds, threes).</p>';return}
  const k=parts(m)[0],L=P.logs,tot=L.reduce((a,l)=>a+l[IDX[k]],0),mt=L.reduce((a,l)=>a+MET[id].g(l,m),0),conv=tot/Math.max(mt,1),avg10=L.slice(-10).reduce((a,l)=>a+MET[id].g(l,m),0)/Math.min(10,L.length),[a,b]=metRange(P,id,m),st=MET[id].st,lo=Math.floor(a*.8/st)*st,hi=Math.ceil(b*1.25/st)*st;
  if(ST.wi==null)ST.wi=Math.round(avg10/st)*st;
  const line=lineOf(P,m);
  box.innerHTML=`<h5>What if he gets more ${MET[id].l.toLowerCase()}?</h5><div class="simbox"><div class="slh"><b>${MET[id].l} tonight</b><span class="mu" id="wival"></span></div><input type="range" id="wi" min="${lo}" max="${hi}" step="${st}" value="${ST.wi}" style="width:100%" aria-label="${MET[id].l} tonight"><div class="axr"><span>${lo}</span><span>his L10 avg ${avg10.toFixed(1)}</span><span>${hi}</span></div><div class="stats"><div><span>Converts</span><b>${conv.toFixed(2)} <small style="font-size:11px;color:var(--muted)">per chance</small></b></div><div><span>Projection</span><b id="wiproj"></b></div><div><span>vs line ${line.toFixed(1)}</span><b id="wiedge"></b></div></div><p class="note">Projection = ${SHORT[k]} per ${MET[id].l.toLowerCase().replace(' (est.)','')} over his last ${L.length} games × the number you set. The simulator uses this too when you run it.</p></div>`;
  const upd=()=>{const v=+$('wi').value;ST.wi=v;$('wival').textContent=v;const pr=conv*v;$('wiproj').textContent=pr.toFixed(1);const e=pr-line;$('wiedge').textContent=(e>=0?'Over +':'Under ')+Math.abs(e).toFixed(1);$('wiedge').style.color=`var(--${e>=0?'g':'red'})`};
  $('wi').oninput=upd;upd()}
function renderDetail(){
  const P=curD();if(!P){ST.detail=null;renderProps();return}
  $('plist').hidden=true;$('pctl').hidden=true;$('phead').hidden=true;$('pdetail').hidden=false;
  const m=ST.mk,line=lineOf(P,m),g=gameOf(P.t),home=g.home===P.t,opp=home?g.away:g.home,O=D.teams[opp];
  const l=logsOf(P,m,ST.dn),avg=l.reduce((a,x)=>a+x.v,0)/(l.length||1),h=l.filter(x=>x.v>line).length,sea=parts(m).reduce((a,k)=>a+P.sea[k],0);
  const outs=[...document.querySelectorAll('#douts input:checked')].map(i=>i.value);
  const prevOuts=new Set(ST._outs||[]);
  const teamm=D.players.filter(p=>p.t===P.t&&p.n!==P.n);
  const k0=parts(m)[0],gr=grade(mscore(P,m));
  ['ndetail','nhdetail'].forEach(i=>{const e=$(i);if(e)e.innerHTML=''});
  $('pdetail').innerHTML=`<div class="dh"><button class="back" id="dback" type="button" aria-label="Back to props">‹</button><span class="av" data-pk="nba|${P.n}" style="${avs(P)}">${initials(P.n)}</span><span><div class="nm">${esc(P.n)} <span class="mu">${P.pos}</span></div><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${g.tip} ET</div></span>${starBtn('nba',P.t+'|'+P.n,m)}</div>
  <div class="scroll" id="dmk"></div>
  <div class="stepper"><button id="dm" type="button" aria-label="Lower line">−</button><input id="dline" type="number" step="0.5" inputmode="decimal" value="${line.toFixed(1)}" aria-label="Line"><button id="dp" type="button" aria-label="Raise line">+</button><span class="mu" style="margin-left:6px">Proj <b style="color:var(--fg)">${projOf(P,m).toFixed(1)}</b></span></div>
  <div id="dchart"></div><h5>Filter by how he got there <span class="mu">(drag the sliders)</span></h5><div id="dflt"></div><div id="dwhat"></div>
  <h5>Matchup vs ${opp} <span class="gr ${gcls(gr)}">${gr}</span></h5>
  <div class="grid4 simbox"><div><span>${SHORT[k0]} allowed rk</span><b>#${O.rk[k0]}</b></div><div><span>vs ${P.pos} rk</span><b>#${O.prk[P.pos][k0]}</b></div><div><span>Def rating rk</span><b>#${O.dfnRk}</b></div><div><span>Pace rank</span><b>#${O.paceRk}</b></div><div><span>Off rating rk</span><b>#${O.offRk}</b></div><div><span>Usage</span><b>${P.usg}%</b></div></div>
  <div id="zones"></div><h5>Context: usage, opportunities, DVP</h5>${ctxHTML(P,m,O)}<h5>How he plays without teammates</h5>${splitHTML(P,m)}${window.XT.injBlock('nba',P,(window.NBAH&&window.NBAH.oppOf?window.NBAH.oppOf(P.t):null))}<h5>Simulate</h5><div class="simbox"><div class="lbl mu">Teammates out (redistributes usage and minutes)</div><div class="outs" id="douts">${teamm.map(p=>`<label class="chip"><input type="checkbox" value="${esc(p.n)}"${prevOuts.has(p.n)?' checked':''}><span>${esc(p.n)}${p.ml?' · missed last game':''}</span></label>`).join('')}</div>
  <div class="row2"><label class="ck"><input type="checkbox" id="db2b"${ST._b2b?' checked':''}> Back-to-back</label><div class="segs" id="dsims" role="group" aria-label="Number of simulations"></div><button class="btn" id="drun" type="button">Run simulation</button></div><div id="dres" aria-live="polite"></div></div>`;
  mktBar($('dmk'),m,k=>{ST.mk=k;ST.sres=null;resetFlt();renderDetail()});const _s=(f,id)=>{try{f()}catch(e){console.error(e);const b=$(id);if(b&&!b.innerHTML)b.innerHTML='<div class="empty">Could not draw this ('+String(e&&e.message||e).slice(0,90)+')</div>'}};_s(renderChart,'dchart');_s(renderFilters,'dflt');_s(renderWhat,'dwhat');try{if(window.ZN)ZN.nba(P,opp,m)}catch(e){console.error(e)}
  const mkSeg=(box,vals,cur,cb)=>{box.innerHTML=vals.map(v=>`<button class="seg${v===cur?' on':''}" type="button" data-v="${v}" aria-pressed="${v===cur}">${typeof v==='number'&&v>20?v.toLocaleString():'L'+v}</button>`).join('');box.querySelectorAll('.seg').forEach(b=>b.onclick=()=>cb(+b.dataset.v))};
  mkSeg($('dsims'),[10000],ST.sims,v=>{ST.sims=v;[...$('dsims').children].forEach(b=>{b.classList.toggle('on',+b.dataset.v===v);b.setAttribute('aria-pressed',+b.dataset.v===v)})});
  const set=v=>{setLine(P,m,v);ST.sres=null;ST._outs=[...document.querySelectorAll('#douts input:checked')].map(i=>i.value);renderDetail()};
  $('dm').onclick=()=>set(line-.5);$('dp').onclick=()=>set(line+.5);$('dline').onchange=e=>{const v=parseFloat(e.target.value);if(!isNaN(v))set(v)};
  document.querySelectorAll('#douts input').forEach(i=>i.addEventListener('change',()=>{ST._outs=[...document.querySelectorAll('#douts input:checked')].map(x=>x.value)}));
  document.querySelectorAll('[data-out]').forEach(b=>b.onclick=()=>{const n=b.dataset.out,a=new Set(ST._outs||[]);a.has(n)?a.delete(n):a.add(n);ST._outs=[...a];ST.sres=null;const y=scrollY;renderDetail();scrollTo(0,y)});
  $('dback').onclick=()=>{ST.detail=null;ST._outs=[];renderProps();window.scrollTo(0,0);if(window.PAR.ret){const r=window.PAR.ret===true?'parlay':window.PAR.ret;window.PAR.ret=false;location.hash=r}};
  $('drun').onclick=()=>{ST._outs=[...document.querySelectorAll('#douts input:checked')].map(i=>i.value);ST._b2b=$('db2b').checked;const t0=performance.now();const wm=whatMetric(m);let scale=null;if(wm&&ST.wi!=null){const avg10=P.logs.slice(-10).reduce((a,l)=>a+MET[wm].g(l,m),0)/Math.min(10,P.logs.length);if(avg10>0)scale={[parts(m)[0]]:ST.wi/avg10}}const r=S.simPlayer(D,P,m,ST.sims,{opp,home,b2b:ST._b2b,out:ST._outs,line,scale});r.ms=Math.round(performance.now()-t0);ST.simArgs=[r,P,m,line,home,opp,ST.sims,ST._outs,ST._b2b];$('dres').innerHTML=simHTML(...ST.simArgs)};
  if(ST.sres)$('dres').innerHTML=ST.sres}
window.SIDEFN.push(()=>{if(!ST.detail||$('pdetail').hidden)return;renderChart();const d=$('dres');if(d&&d.innerHTML&&ST.simArgs)d.innerHTML=simHTML(...ST.simArgs)});
/* shared sim render */
function hist(vals,s,line){const sp=s.p90-s.p10,lo=Math.max(s.min,Math.floor(s.p10-1.6*sp)),hi=Math.min(s.max,Math.ceil(s.p90+1.6*sp)),span=Math.max(1,hi-lo+1),bsz=Math.max(1,Math.ceil(span/40)),bins=[];for(let x=lo;x<=hi;x+=bsz)bins.push({x,c:0});
  for(const v of vals){if(v<lo||v>hi)continue;bins[Math.min(bins.length-1,Math.floor((v-lo)/bsz))].c++}
  const mx=Math.max(...bins.map(b=>b.c),1),H=150,bw=100/bins.length;let g='';
  bins.forEach((b,i)=>{const hh=Math.max(b.c?1:0,b.c/mx*(H-14)),over=line!=null&&hitS(b.x+(bsz-1)/2,line);g+=`<rect x="${(i*bw).toFixed(2)}" y="${H-hh}" width="${(bw*.86).toFixed(2)}" height="${hh}" rx=".6" class="${line==null?'bn':over?'bo':'bu'}"><title>${b.x}${bsz>1?'-'+(b.x+bsz-1):''}: ${(b.c/vals.length*100).toFixed(1)}%</title></rect>`});
  const lx=line!=null?((line-lo+.5)/(bins.length*bsz))*100:null;
  return`<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" class="hist" role="img" aria-label="Distribution of simulated results">${g}${lx!=null&&lx>=0&&lx<=100?`<line x1="${lx}" x2="${lx}" y1="0" y2="${H}" class="ln"/>`:''}</svg><div class="axr"><span>${lo}</span><span>${hi}</span></div>`}
function simHTML(r,P,m,line,home,opp,N,outs,b2b){
  const rows=parts(m).map(k=>{const i=r.info[k];return`<tr><td>${S.LAB[k]}</td><td>${i.base.toFixed(1)}</td><td>${i.ratePerMin.toFixed(2)}</td><td>${(i.oppFactor>=1?'+':'')+((i.oppFactor-1)*100).toFixed(1)}%</td><td>${(i.usageBoost>1.001?'+':'')+((i.usageBoost-1)*100).toFixed(1)}%</td></tr>`}).join('');
  const lean=r.over>=.5?'Over':'Under',lp=Math.max(r.over,r.under);
  return`<div class="res"><div class="mu">${N.toLocaleString()} sims · ${r.ms} ms</div>
  <div class="ou"><div class="ob ${window.SIDE==='Over'?'win':''}"><span>OVER ${line}</span><strong>${(r.over*100).toFixed(1)}%</strong><em>fair ${fmtO(r.over)}</em></div><div class="ob ${window.SIDE==='Under'?'win':''}"><span>UNDER ${line}</span><strong>${(r.under*100).toFixed(1)}%</strong><em>fair ${fmtO(r.under)}</em></div></div>
  ${r.push>0?`<p class="mini">Push on ${line}: ${(r.push*100).toFixed(1)}%</p>`:''}<p class="mini">Your side: <b>${window.SIDE}</b> ${((window.SIDE==='Over'?r.over:r.under)*100).toFixed(1)}% · sim lean: <b>${lean}</b> ${(lp*100).toFixed(1)}% ± ${moe(lp,N)}% sampling error.</p>
  ${hist(r.vals,r,line)}<div class="stats"><div><span>Mean</span><b>${r.mean.toFixed(1)}</b></div><div><span>Median</span><b>${r.median}</b></div><div><span>Std dev</span><b>${r.sd.toFixed(1)}</b></div><div><span>10th–90th</span><b>${r.p10}–${r.p90}</b></div><div><span>Avg min</span><b>${r.avgMin.toFixed(1)}</b></div></div>
  <h5>What the model used</h5><div class="tw"><table style="min-width:440px"><thead><tr><th>Stat</th><th>Blended avg</th><th>Per min</th><th>Opp defense</th><th>Usage boost</th></tr></thead><tbody>${rows}</tbody></table></div>
  <ul class="why"><li>Baseline blends season 35%, last 10 40%, last 5 25%; minutes blended the same way with a random draw each sim.</li><li>${opp} defense: what it allows over its last 10 and to ${P.pos}s this season, shrunk halfway toward league average.</li><li>Each sim draws both teams' scores from last-10 offense vs the opponent's defense plus shared pace; blowouts trim starters' minutes. Expected ${P.t} score ${r.myExp.toFixed(1)}.</li><li>Variance comes from his own last ${P.logs.length} games, so his stats rise and fall together.${outs.length?` Teammates out: ${outs.map(esc).join(', ')}${r.spUsed&&r.spUsed.length?` (used his measured with/without numbers for ${r.spUsed.map(esc).join(', ')}, shrunk for small samples)`:` (${(r.share*100).toFixed(0)}% of team usage redistributed)`}.`:''}${b2b?' Back-to-back: minutes −4%, rate −3%.':''}</li></ul></div>`}
const _simHTML=simHTML;
/* MATCHUPS */
const GC={A:'g',B:'l',C:'y',D:'o',F:'r'};
const eh=Object.entries(EH);
$('ehtabs').innerHTML=eh.map(([t],i)=>`<button class="mk${i===0?' on':''}" type="button" data-i="${i}" aria-pressed="${i===0}">${t[0]+t.slice(1).toLowerCase()}</button>`).join('');
function ehRows(lst,lab,kind){return`<h4 class="${kind}">${kind==='best'?'Best':'Worst'} matchups</h4><div class="tw"><table><thead><tr><th>Player</th><th>Grade</th><th>L5</th><th>Season</th><th>${lab}</th><th>Def pos</th></tr></thead><tbody>${lst.map(c=>`<tr><td class="pl"><b>${esc(c.name)}</b><span>${c.team} ${c.home?'vs':'@'} ${c.opp} · ${c.pos}</span></td><td><span class="gr ${GC[c.grade[0]]}">${c.grade}</span></td><td>${c.l5.toFixed(1)}</td><td>${c.avg.toFixed(1)}</td><td><span class="rk ${rcls(c.tr)}">#${c.tr}</span></td><td><span class="rk ${rcls(c.pr)}">#${c.pr}</span></td></tr>`).join('')}</tbody></table></div>`}
function ehShow(i){const[t,v]=eh[i];$('ehbody').innerHTML=ehRows(v.best,v.lab,'best')+ehRows(v.worst,v.lab,'worst');$('ehtabs').querySelectorAll('.mk').forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)})}
$('ehtabs').querySelectorAll('.mk').forEach(b=>b.onclick=()=>ehShow(+b.dataset.i));ehShow(0);
/* SIM page: games + totals */
let GN=10000;
const gseg=$('gseg');gseg.innerHTML=[10000].map(v=>`<button class="seg${v===GN?' on':''}" type="button" data-v="${v}" aria-pressed="${v===GN}">${v.toLocaleString()}</button>`).join('');
gseg.querySelectorAll('.seg').forEach(b=>b.onclick=()=>{GN=+b.dataset.v;gseg.querySelectorAll('.seg').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)})});
$('ggame').innerHTML=D.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home} · ${g.tip} ET</option>`).join('');
function gdef(){const g=D.games[+$('ggame').value],e=S.teamExp(D,g.away,g.home,false);$('gtot').value=(Math.round(e.ea+e.eb)-.5).toFixed(1);$('gspr').value=(-(Math.round((e.eb-e.ea)*2)/2)||0).toFixed(1);$('gta').value=(Math.floor(e.ea)+.5).toFixed(1);$('gth').value=(Math.floor(e.eb)+.5).toFixed(1);$('lta').textContent=g.away+' team total';$('lth').textContent=g.home+' team total';$('lsp').textContent=g.home+' spread (negative = favorite)';
  if(!$('gbk'))$('gout').insertAdjacentHTML('beforebegin','<div id="gbk"></div>');
  const bo=window.XT&&window.XT.gameOdds?window.XT.gameOdds('nba',g.away,g.home):null;
  if(bo&&bo.tot&&bo.tot.o&&bo.sp&&bo.sp.h){const T=bo.tot.o[0],hs=bo.sp.h[0],r5=v=>(Math.round(v*2)/2).toFixed(1);$('gtot').value=T.toFixed(1);$('gspr').value=hs.toFixed(1);$('gta').value=r5((T+hs)/2);$('gth').value=r5((T-hs)/2);
    $('gbk').innerHTML='<div class="mu">Sportsbook lines for this game are filled in below. Edit any number to test another line.</div>'+window.XT.gl('nba',g.away,g.home)}
  else $('gbk').innerHTML='<div class="mu">No sportsbook lines loaded for this game yet, so these are the model\'s own numbers.</div>'}
$('ggame').onchange=gdef;gdef();
function blowHTML(A,B,g,tl,sp,mT){const n=A.length,m=B.map((b,i)=>b-A[i]),mm=m.reduce((x,y)=>x+y,0)/n,fav=mm>=0?g.home:g.away,sg=mm>=0?1:-1,p=k=>m.filter(x=>x*sg>=k).length/n*100,any=k=>m.filter(x=>Math.abs(x)>=k).length/n*100,dog=100-m.filter(x=>x*sg>0).length/n*100-m.filter(x=>x===0).length/n*100;
  const p15=any(15),lvl=p15>=35?['High','r']:p15>=22?['Medium','y']:['Low','g'];
  return`<h5>Blowout risk <span class="oc ${lvl[1]}">${lvl[0]}</span></h5><div class="stats"><div><span>${fav} by 10+</span><b>${p(10).toFixed(0)}%</b></div><div><span>${fav} by 15+</span><b>${p(15).toFixed(0)}%</b></div><div><span>${fav} by 20+</span><b>${p(20).toFixed(0)}%</b></div><div><span>Either team 15+</span><b>${p15.toFixed(0)}%</b></div><div><span>Upset chance</span><b>${dog.toFixed(0)}%</b></div></div>
  <p class="mini">Model margin: ${fav} by ${Math.abs(mm).toFixed(1)} (spread you entered: ${g.home} ${sp>0?'+':''}${sp}). Model total ${mT.toFixed(1)} vs ${tl}. In a blowout the starters often sit the fourth quarter, which hurts overs on their points, rebounds and assists and helps unders.</p>`}
function runG(){const g=D.games[+$('ggame').value],tl=parseFloat($('gtot').value),sp=parseFloat($('gspr').value),ta=parseFloat($('gta').value),th=parseFloat($('gth').value);
  const t0=performance.now(),r=S.simGame(D,g.away,g.home,GN),ms=Math.round(performance.now()-t0),A=r.A,B=r.B,T=r.T,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const sT=S.summarize(T,tl),sA=S.summarize(A,ta),sB=S.summarize(B,th);let cov=0,pus=0,hw=0;for(let i=0;i<A.length;i++){const hm=B[i]-A[i];if(hm>0)hw++;const v=hm+sp;if(v>0)cov++;else if(v===0)pus++}
  const n=A.length,hwp=hw/n,cp=cov/n,ac=1-cp-pus/n;
  const box=(t,l,s)=>`<div class="ou"><div class="ob ${s.over>=s.under?'win':''}"><span>${t} OVER ${l}</span><strong>${(s.over*100).toFixed(1)}%</strong><em>fair ${fmtO(s.over)}</em></div><div class="ob ${s.under>s.over?'win':''}"><span>${t} UNDER ${l}</span><strong>${(s.under*100).toFixed(1)}%</strong><em>fair ${fmtO(s.under)}</em></div></div>`;
  $('gout').innerHTML=`<div class="res"><div class="mu">${g.away} @ ${g.home} · ${GN.toLocaleString()} sims · ${ms} ms</div>
  <div class="stats"><div><span>${g.away} avg</span><b>${mean(A).toFixed(1)}</b></div><div><span>${g.home} avg</span><b>${mean(B).toFixed(1)}</b></div><div><span>Total avg</span><b>${mean(T).toFixed(1)}</b></div><div><span>${g.away} win</span><b>${((1-hwp)*100).toFixed(1)}%</b></div><div><span>${g.home} win</span><b>${(hwp*100).toFixed(1)}%</b></div></div>
  ${blowHTML(A,B,g,tl,sp,mean(T))}
  <h5>Game total ${tl}</h5>${box('TOTAL',tl,sT)}${hist(T,sT,tl)}
  <h5>${g.home} ${sp===0?"pick'em":(sp>0?'+':'')+sp} spread${pus?` · push ${(pus/n*100).toFixed(1)}%`:''}</h5><div class="ou"><div class="ob ${cp>=ac?'win':''}"><span>${g.home} COVERS</span><strong>${(cp*100).toFixed(1)}%</strong><em>fair ${fmtO(cp)}</em></div><div class="ob ${ac>cp?'win':''}"><span>${g.away} COVERS</span><strong>${(ac*100).toFixed(1)}%</strong><em>fair ${fmtO(ac)}</em></div></div>
  <h5>${g.away} team total ${ta}</h5>${box(g.away,ta,sA)}<h5>${g.home} team total ${th}</h5>${box(g.home,th,sB)}
  <p class="mini">Each team's last-10 and season points per possession, opponent defense per possession, shared pace, home court +1.3, scoring noise ±9.5 per team. Sampling error is about ±${moe(.5,GN)}% on a 50/50 line.</p></div>`}
$('grun').onclick=runG;
$('simp').onclick=()=>{location.hash='props'};
/*FBMARK*/
/* FIRST BASKET */
const FB=JSON.parse($('fbdata').textContent).games;
const FS={g:0,w:'season',out:'none'};
const WIN=[['season','Season'],['10','Last 10'],['5','Last 5'],['3','Last 3'],['h2h','H2H']];
function fbRecs(t,opp){let r=FB[t]||[];const o=FS.out!=='none'?FS.out.split('|'):null;if(o&&o[0]===t)r=r.filter(x=>!x.pl.includes(o[1]));
  if(FS.w==='h2h')return r.filter(x=>x.opp===opp);if(FS.w!=='season')r=r.slice(-(+FS.w));return r}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function fbAgg(r){const f=k=>r.map(x=>x[k]).filter(v=>v!=null);const pc=k=>{const v=f(k);return v.length?mean(v)*100:null};return{n:r.length,tip:pc('tip'),fg:pc('fg'),fp:pc('fp'),f3:pc('f3'),s1:mean(f('s1')),s3:mean(f('s3'))}}
const pf=v=>v==null?'—':v.toFixed(1)+'%',nf=v=>v==null?'—':v.toFixed(1);
function cmpRow(lab,a,b,fmt,lowBetter){const better=a==null||b==null?0:(a===b?0:((a>b)!==!!lowBetter?1:-1));return`<tr><td class="${better===1?'gd':''}">${fmt(a)}</td><td class="lb">${lab}</td><td class="${better===-1?'gd':''}">${fmt(b)}</td></tr>`}
function tblAllowed(t,recs,kind){const c={};let n=0;recs.forEach(x=>{if(!x.oppfg)return;const k=kind==='pos'?x.oppfg[1]:x.oppfg[2];c[k]=(c[k]||0)+1;n++});
  const rows=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v}</td><td>${(v/n*100).toFixed(1)}%</td></tr>`).join('');
  return`<div class="fbh">${t} · 1st FG allowed by ${kind==='pos'?'position':'shot type'}</div><div class="tw"><table style="min-width:0"><thead><tr><th>${kind==='pos'?'Position':'Shot type'}</th><th>Count</th><th>%</th></tr></thead><tbody>${rows||'<tr><td colspan="3" class="mu">No games</td></tr>'}</tbody></table></div>`}
function tblTip(label,recs){const c={};recs.forEach(x=>(x.tipp||[]).forEach(([n,w])=>{c[n]=c[n]||[0,0];c[n][0]++;c[n][1]+=w}));
  const rows=Object.entries(c).sort((a,b)=>b[1][0]-a[1][0]).map(([n,[a,w]])=>`<tr><td class="pl"><b>${esc(n)}</b></td><td>${a}</td><td>${w}</td><td>${(w/a*100).toFixed(1)}%</td></tr>`).join('');
  return`<div class="fbh">${label}</div><div class="tw"><table style="min-width:0"><thead><tr><th>Player</th><th>Tip att</th><th>Won</th><th>Tip win %</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="mu">No tip data</td></tr>'}</tbody></table></div>`}
function playerRows(t,recs){const n=recs.length||1,m={};
  const get=nm=>m[nm]||(m[nm]={n:nm,st:0,gA:0,tA:0,tF:0,gF:0});
  recs.forEach(x=>{x.st.forEach(nm=>get(nm).st++);if(x.fgaG&&x.fgaG!==null)get(x.fgaG);if(x.fgaT)get(x.fgaT);if(x.ownfg)get(x.ownfg[0]);
    if(x.fgaG)get(x.fgaG).gA++;if(x.fgaT)get(x.fgaT).tA++;if(x.ownfg)get(x.ownfg[0]).tF++;if(x.fgG)get(x.fgG).gF++});
  return Object.values(m).filter(p=>(FB[t]||[]).length&&(D.players.find(q=>q.n===p.n&&q.t===t)||p.st>0)).sort((a,b)=>b.st-a.st||b.tF-a.tF).slice(0,14).map(p=>({...p,pos:(D.players.find(q=>q.n===p.n&&q.t===t)||{}).pos||'',n_:n,t}))}
function modelFirst(away,home){const ra=fbRecs(away,home),rh=fbRecs(home,away);
  const full=t=>(FB[t]||[]);const tf=t=>{const r=full(t),v=r.map(x=>x.fg).filter(x=>x!=null);return(v.reduce((a,b)=>a+b,0)+3)/(v.length+6)};
  let pa=(tf(away)+(1-tf(home)))/2,ph=(tf(home)+(1-tf(away)))/2;const z=pa+ph;pa/=z;ph/=z;
  const out=[];
  for(const[t,p,recs]of[[away,pa,ra],[home,ph,rh]]){const l5=(FB[t]||[]).slice(-5);const cnt={};l5.forEach(x=>x.st.forEach(n=>cnt[n]=(cnt[n]||0)+1));
    const sts=Object.entries(cnt).filter(([n,c])=>c>=3).map(([n])=>n).filter(n=>!(FS.out!=='none'&&FS.out===t+'|'+n));
    const fga=n=>{const q=D.players.find(x=>x.n===n&&x.t===t);return q?mean(q.logs.map(l=>l[12])):8};
    const obs={};let os=0;recs.forEach(x=>{if(x.ownfg){obs[x.ownfg[0]]=(obs[x.ownfg[0]]||0)+1;os++}});
    const fs=sts.reduce((a,n)=>a+fga(n),0)||1;
    const cand=new Set([...sts,...Object.keys(obs)]);let tot=0;const w={};
    cand.forEach(n=>{const a=os?(obs[n]||0)/os:0,b=sts.includes(n)?fga(n)/fs:0;w[n]=(os?.5:0)*a+(os?.5:1)*b;tot+=w[n]});
    cand.forEach(n=>{const q=D.players.find(x=>x.n===n&&x.t===t);out.push({n,t,pos:q?q.pos:'',p:p*w[n]/tot,obs:obs[n]||0})})}
  return out.sort((a,b)=>b.p-a.p).slice(0,10)}
function renderFB(){const g=D.games[FS.g],A=g.away,H=g.home,ra=fbRecs(A,H),rh=fbRecs(H,A),aa=fbAgg(ra),ah=fbAgg(rh);
  const starters=t=>{const c={};(FB[t]||[]).forEach(x=>x.st.forEach(n=>c[n]=(c[n]||0)+1));return Object.entries(c).filter(([n,v])=>v>=3).sort((a,b)=>b[1]-a[1]).map(([n])=>[t+'|'+n,t+' · '+n])};
  $('fbout').innerHTML=[['none','None'],...starters(A),...starters(H)].map(([v,l])=>`<option value="${esc(v)}"${v===FS.out?' selected':''}>${esc(l)}</option>`).join('');
  $('fbwin').innerHTML=WIN.map(([k,l])=>`<button class="mk${k===FS.w?' on':''}" type="button" data-k="${k}" aria-pressed="${k===FS.w}">${l}</button>`).join('');
  $('fbwin').querySelectorAll('.mk').forEach(b=>b.onclick=()=>{FS.w=b.dataset.k;renderFB()});
  const md=modelFirst(A,H);
  const rowsM=md.map((x,i)=>`<tr><td class="pl"><b>${i+1}. ${esc(x.n)}</b><span>${x.t} · ${x.pos}</span></td><td>${(x.p*100).toFixed(1)}%</td><td>${fmtO(x.p)}</td><td>${x.obs}</td></tr>`).join('');
  const pl=(t,recs)=>{const rows=playerRows(t,recs).map(p=>`<tr><td class="pl"><b>${esc(p.n)}</b><span>${t}${p.pos?' · '+p.pos:''}</span></td><td>${p.st}</td><td>${(p.gA/p.n_*100).toFixed(0)}%</td><td>${(p.tA/p.n_*100).toFixed(0)}%</td><td>${p.tF}</td><td>${p.gF}</td></tr>`).join('');return rows};
  $('fbbody').innerHTML=`<div class="fbgame"><div class="tm"><b>${A}</b></div><div class="mid"><span>${g.tip} ET</span><small>${aa.n} / ${ah.n} games</small></div><div class="tm"><b>${H}</b></div></div>
  <div class="tw"><table class="cmp" style="min-width:0"><tbody>${cmpRow('Tip Win %',aa.tip,ah.tip,pf)}${cmpRow('First FG %',aa.fg,ah.fg,pf)}${cmpRow('First Point %',aa.fp,ah.fp,pf)}${cmpRow('First Three %',aa.f3,ah.f3,pf)}${cmpRow('Avg Shots to First FG',aa.s1,ah.s1,nf,true)}${cmpRow('Avg Shots to First 3PT',aa.s3,ah.s3,nf,true)}</tbody></table></div>
  <p class="note">Each team's own games in the window (green = better). "First FG %" = the team scored the game's first basket. Fewer shots to the first FG or three is better.</p>
  <h5>Who scores first? (model estimate)</h5><div class="tw"><table style="min-width:0"><thead><tr><th>Player</th><th>Chance</th><th>Fair odds</th><th>Team 1st FGs</th></tr></thead><tbody>${rowsM}</tbody></table></div>
  ${window.XT&&window.XT.fbGames?window.XT.fbGames(A,H):''}
  <p class="note">Team's chance of the first basket from both teams' first-FG history (shrunk toward 50/50) × the player's share of that team's first baskets (half his own history, half starters' shot volume). Small samples. No sportsbook prices are shown; compare the fair odds yourself.</p>
  ${tblAllowed(A,ra,'pos')}${tblAllowed(H,rh,'pos')}${tblAllowed(A,ra,'type')}${tblAllowed(H,rh,'type')}
  ${tblTip('Visitor tip players · '+A,ra)}${tblTip('Home tip players · '+H,rh)}
  <h5>Players</h5><div class="tw"><table style="min-width:520px"><thead><tr><th>Player</th><th>Starts</th><th>1st FGA game</th><th>1st FGA team</th><th>1st FG team</th><th>1st FG game</th></tr></thead><tbody>${pl(A,ra)}${pl(H,rh)}</tbody></table></div>
  <p class="note">1st FGA = took the first shot attempt of the game or of his team's possessions (as % of games). 1st FG = number of games he made his team's first basket or the game's first basket. Free throws don't count.</p>`}
$('fbgame').innerHTML=D.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home} · ${g.tip} ET</option>`).join('');
$('fbgame').onchange=e=>{FS.g=+e.target.value;FS.out='none';renderFB()};$('fbout').onchange=e=>{FS.out=e.target.value;renderFB()};
renderFB();

route();renderProps();
})();
