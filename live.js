/* NBA Live tab (Dec 23, RJ said "Build it"): Props > Live. Live games, each player's stat so far against his last pregame line,
   his pace, and the best live price by book. Data: /api/live, /api/live/game and /api/live/quarters on the odds Worker.
   Nothing is filled in when the feed has no value. To switch off: remove the live.css and live.js lines and the 'livenow' entries in index.html. */
(function(){
const PG='livenow',$=id=>document.getElementById(id),box=$('lvout');if(!box)return;
const ON=/(^|\.)rjbetzhq\.com$/.test(location.hostname);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ST=[['pts','Points','pts'],['reb','Rebounds','reb'],['ast','Assists','ast'],['tpm','Threes','threes'],['pra','PRA','PRA']];
const BK={dk:'DK',fn:'Fanatics',fd:'FD',mgm:'MGM'};
const fp=p=>p>0?'+'+p:''+p;
const norm=n=>String(n||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.'`]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean).join(' ');
const S={id:null,m:'pts',who:null,L:null,g:{},q:{},err:false};
try{const m=localStorage.getItem('rjb_live_m');if(ST.some(x=>x[0]===m))S.m=m}catch(e){}
const TM={UTA:'UTAH',NOP:'NO',NYK:'NY',SAS:'SA',GSW:'GS',WAS:'WSH'},tm=t=>TM[t]||t;
/* usual minutes = his season average on this site */
let IX=null;const site=n=>{if(!IX){IX={};((window.NBAD||{}).players||[]).forEach(p=>{IX[norm(p.n)]=p})}return IX[norm(n)]||null};
const secs=t=>t?Math.max(0,Math.round((Date.now()-Date.parse(t))/1000)):null;
const ago=t=>{const s=secs(t);return s==null?'':s<60?s+' sec ago':Math.round(s/60)+' min ago'};
const show=v=>v==null?'–':v>=9.95?String(Math.round(v)):(Math.round(v*10)/10).toString();
const qn=q=>{q=String(q||'');let m;if(/half|^ht/i.test(q))return{done:2,brk:true};if(/ot/i.test(q))return{done:4};return(m=/(\d)/.exec(q))?{done:+m[1]-1}:{done:0}};
const when=G=>{if(!G.q)return'Tip-off';const q=String(G.q),c=String(G.c||'').split('.')[0];return/half|^ht/i.test(q)?'Half':/^0?0:00$/.test(c)?'End '+q:c?q+' '+c:q};
const mark='<svg class="lvm" viewBox="0 0 14 11" aria-hidden="true"><path d="M0 11V8l3.6-2v5zM5 11V5l3.6-2v8zM10 11V2l3.6-2v11z"/></svg>';
function calc(p,m){const now=p.s[m]||0,min=p.s.min||0,P=site(p.n),us=P?P.mp:null,pre=p.pre&&p.pre[m]?p.pre[m][0]:null,L0=((p.lv&&p.lv[m])||[]).slice(),md=L0.map(l=>l.l).sort((a,b)=>a-b)[L0.length>>1],lv=L0.sort((a,b)=>b.n-a.n||Math.abs(a.l-md)-Math.abs(b.l-md));/* most books first, then the middle line */
  const pace=us==null||min<6?null:min>=us?now:now/min*us;
  let st=null;if(pre!=null&&pace!=null){const d=pace-pre,w=Math.max(.5,pre*.08);st=now>pre||d>=w?'a':d<=-w?'b':'c'}
  return{now,min,us,pre,lv,pace,st,pos:P?P.pos:''}}
const WORD={a:['Ahead','g'],c:['Close','y'],b:['Behind','r']};
const pill=x=>x.st?`<span class="rbmu ${WORD[x.st][1]}">${WORD[x.st][0]}</span>`:'';
const side=(x,l)=>x?`<b class="${l==='O'?'o':'u'}">${l} ${fp(x[0])}</b><i>${esc(BK[x[1]]||x[1])}</i>`:`<b class="na">${l} –</b>`;
const nums=(x,u)=>`<div class="lvn"><span><b>${show(x.now)}</b> ${u} now</span><span>${x.pace==null?(x.min<6?'too early for a pace':''):`on pace for <b class="${x.st?WORD[x.st][1]:''}">${show(x.pace)}</b>`}</span></div>`;
function games(){const L=S.L;return`<div class="lvg" role="group" aria-label="Live games">${L.g.map(G=>`<button type="button" data-lvg="${G.id}" class="${G.id===S.id?'on':''}" aria-pressed="${G.id===S.id}"><small>${mark}${esc(when(G))}</small><span class="${G.as>=G.hs?'w':''}">${esc(G.a)}<b>${G.as==null?'–':G.as}</b></span><span class="${G.hs>=G.as?'w':''}">${esc(G.h)}<b>${G.hs==null?'–':G.hs}</b></span></button>`).join('')}</div>`}
const tabs=()=>`<div class="lvs">${ST.map(([k,l])=>`<button type="button" class="mk${k===S.m?' on':''}" data-lvm="${k}" aria-pressed="${k===S.m}">${l}</button>`).join('')}</div>`;
const upd=D=>D.odds_at?`<span data-lvt="${esc(D.odds_at)}">Odds updated ${ago(D.odds_at)}</span>`:'<span>No live odds right now</span>';
function empty(){const n=(S.L.next||[])[0];let t='';if(n){const d=new Date(n.t),o={timeZone:'America/New_York'},day=x=>x.toLocaleDateString('en-CA',o);
    t=`Next tip: <b>${esc(n.a)} @ ${esc(n.h)}</b>, ${day(d)===day(new Date())?'today':d.toLocaleDateString('en-US',{...o,weekday:'long',month:'short',day:'numeric'})} at ${d.toLocaleTimeString('en-US',{...o,hour:'numeric',minute:'2-digit'})} ET`}
  return`<div class="lve">${mark}<b>No NBA games are live right now</b><p>${t||'Check back at the next tip.'}</p></div>`}
function card(p,x,u){const top=Math.max(x.pace||0,x.pre||0,x.now,1)*1.12,w=v=>Math.min(100,v/top*100).toFixed(1)+'%',c=x.st?WORD[x.st][1]:'n',l=x.lv[0];
  return`<button type="button" class="lvc" data-lvp="${esc(p.n)}"><div class="lvh"><span class="lvt" style="${TS(p.tm)}">${esc(tm(p.tm))}</span><span class="lvw"><b>${esc(p.n)}</b><small>${Math.round(x.min)} min played · ${p.s.pf||0} foul${p.s.pf===1?'':'s'}</small></span>${pill(x)}</div>
   ${nums(x,u)}<div class="lvb ${c}"><i class="p" style="width:${w(x.pace||x.now)}"></i><i class="v" style="width:${w(x.now)}"></i>${x.pre!=null?`<em style="left:${w(x.pre)}"></em>`:''}</div>
   <div class="lvl">${x.pre!=null?`<span style="left:clamp(42px,${w(x.pre)},calc(100% - 42px))">${x.pre} pregame</span>`:'<span style="left:50%">No pregame line posted</span>'}</div>
   <div class="lvo">${l?`<small>LIVE LINE</small><strong>${l.l}</strong><span>${side(l.o,'O')}</span><span>${side(l.u,'U')}</span>`:'<small>NO LIVE LINE RIGHT NOW</small>'}</div></button>`}
const TS=t=>{try{return window.NBAH.avs({t:tm(t)}).replace(/linear-gradient\([^,]+,([^ ]+) .*?\)(?=;)/,'$1')}catch(e){return''}};
function list(D){const u=ST.find(x=>x[0]===S.m)[2];const R=D.p.map(p=>[p,calc(p,S.m)]).filter(([,x])=>x.pre!=null||x.lv.length).sort((a,b)=>((b[1].pre||0)-(a[1].pre||0))||b[1].now-a[1].now);
  return`<div class="lvr"><b>${esc(D.g.a)} @ ${esc(D.g.h)}</b>${upd(D)}</div>${R.length?R.map(([p,x])=>card(p,x,u)).join(''):'<div class="lve"><p>No book has a line on this stat for players who have checked in yet.</p></div>'}<p class="lvf">Pace is his rate per minute so far times his usual minutes. Ahead, close and behind compare that to his pregame line. Live prices move fast, so check the price at the book.</p>`}
function graph(p,x,D){const Q=S.q[S.id],d=qn(D.g.q),B=[];let sum=0,ok=!!(Q&&Q.ok&&p.pid&&S.m!=='x');
  if(ok){const me=Q.P[p.pid]||{};for(let i=1;i<=Math.min(4,d.done);i++){const q=me[i]||{};sum+=S.m==='pra'?(q.pts||0)+(q.reb||0)+(q.ast||0):(q[S.m]||0);B.push([['Q1','Half','Q3','End 4'][i-1],sum])}
    if(sum>x.now+.01)B.length=0}
  if(!(d.brk&&B.length))B.push(['Now',x.now,'now']);else B[B.length-1][2]='now';
  if(x.pace!=null)B.push(['Finish',x.pace,'fin']);
  const l=x.lv[0],W=334,base=250,top=26,R=56,max=Math.max(...B.map(b=>b[1]),x.pre||0,l?l.l:0,1)*1.06,y=v=>base-(base-top)*v/max,sl=(W-R)/B.length,bw=Math.min(54,sl-16);
  let g='';const F=B.find(b=>b[2]==='fin');
  B.forEach((b,i)=>{const cx=sl*i+sl/2,h=base-y(b[1]);g+=`<path class="${b[2]||'q'}" d="${window.rjBar(cx-bw/2,base,bw,Math.max(1,h))}"/>`;
    let ty=y(b[1])-8;if(b[2]==='fin'){ty=y(b[1])+24;[x.pre,l&&l.l].forEach(v=>{if(v!=null&&Math.abs(y(v)-(ty-5))<13)ty=y(v)+24});if(ty>base-18)ty=y(b[1])-8}else[x.pre,l&&l.l].forEach(v=>{if(v!=null&&Math.abs(y(v)-(ty-5))<11)ty=y(v)-7});
    g+=`<text class="n ${b[2]||''}" x="${cx}" y="${ty}">${show(b[1])}</text><text class="f ${b[2]||''}" x="${cx}" y="${base+18}">${b[0]}</text>`});
  let ln='';const near=x.pre!=null&&l&&Math.abs(y(x.pre)-y(l.l))<38,hi=x.pre!=null&&l&&l.l>x.pre;
  const tag=(v,cls,t,up)=>{let yy=y(v);return`<line class="${cls}" x1="0" x2="${W-R+4}" y1="${yy}" y2="${yy}"/><g class="${cls}"><rect x="${W-R+4}" y="${yy-10}" width="46" height="20" rx="4"/><text class="tv" x="${W-R+27}" y="${yy+4.5}">${v}</text><text class="tl" x="${W-R+27}" y="${up?yy-15:yy+22}">${t}</text></g>`};
  if(x.pre!=null&&l&&Math.abs(y(x.pre)-y(l.l))<21)ln=tag(x.pre,'pre',l.l===x.pre?'both lines':`live ${l.l}`,false);
  else{if(l)ln+=tag(l.l,'liv','live line',near?hi:false);if(x.pre!=null)ln+=tag(x.pre,'pre','pregame',near?!hi:false)}
  return`<svg class="lvsvg" viewBox="0 0 ${W} 274" role="img" aria-label="${esc(p.n)}: ${show(x.now)} now${F?', on pace for '+show(x.pace):''}">${'<defs><linearGradient id="lvfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39ff88" stop-opacity=".2"/><stop offset="1" stop-color="#39ff88" stop-opacity=".38"/></linearGradient></defs>'}<line class="ax" x1="0" x2="${W-R}" y1="${base}" y2="${base}"/>${g}${ln}</svg>`}
function player(D){const p=D.p.find(q=>q.n===S.who);if(!p)return null;const x=calc(p,S.m),u=ST.find(z=>z[0]===S.m)[2],G=D.g,left=x.pre!=null?Math.floor(x.pre)+1-x.now:null;
  const oth=ST.filter(z=>z[0]!==S.m).map(z=>[z,calc(p,z[0])]).filter(([,o])=>o.pre!=null).slice(0,3);
  return`<div class="lvtop"><button type="button" class="lvback" data-lvback aria-label="Back to the live list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span><b>${esc(p.n)}</b>${x.pos?` <i>${esc(x.pos)}</i>`:''}<small>${mark}${esc(G.a)} ${G.as} &nbsp;${esc(G.h)} ${G.hs} · ${esc(when(G))}</small></span></div>${tabs()}
   <article class="lvc big">${nums(x,u)}<div class="lvm2"><span>${left==null?'No pregame line posted':left>0?`${left} more to clear ${x.pre}`:`Already over ${x.pre}`}</span>${pill(x)}</div>${graph(p,x,D)}<p class="lvf">${x.us?`Pace is his ${({pts:'points',reb:'rebounds',ast:'assists'})[u]||u} per minute times his usual ${Math.round(x.us)} minutes.`:'No usual minutes on file for him, so there is no pace.'}</p></article>
   <article class="lvc lvst"><span><small>Minutes</small><b>${Math.round(x.min)}</b>${x.us?` of ${Math.round(x.us)}`:''}</span><span><small>Fouls</small><b>${p.s.pf||0}</b></span><span><small>Shots</small><b>${p.s.fgm||0}/${p.s.fga||0}</b></span><span><small>Free throws</small><b>${p.s.ftm||0}/${p.s.fta||0}</b></span></article>
   <article class="lvc"><div class="lvr in"><b>Live odds</b>${upd(D).replace('Odds updated','Updated')}</div>${x.lv.length?x.lv.map(l=>`<div class="lvo"><strong>${l.l}</strong><span>${side(l.o,'O')}</span><span>${side(l.u,'U')}</span><small class="e">${l.n} book${l.n===1?'':'s'}</small></div>`).join(''):'<div class="lvo"><small>NO LIVE LINE RIGHT NOW</small></div>'}</article>
   ${oth.length?`<article class="lvc"><div class="lvr in"><b>His other stats</b><span>Now / pregame line</span></div><div class="lv3">${oth.map(([z,o])=>`<button type="button" data-lvm="${z[0]}"><small>${z[1]}</small><b class="${o.now>o.pre?'g':''}">${show(o.now)}</b> / ${o.pre}<span class="lvb g"><i class="v" style="width:${Math.min(100,o.now/o.pre*100).toFixed(0)}%"></i></span></button>`).join('')}</div></article>`:''}`}
function draw(){if(location.hash!=='#'+PG)return;let h='';
  if(!S.L)h=`<div class="lve"><p>${S.err?"Live games aren't loading right now. This page keeps trying.":'Loading live games…'}</p></div>`;
  else if(!S.L.g.length)h=empty();
  else{const D=S.g[S.id];const P=S.who&&D&&player(D);
    if(P)h=P;else h=games()+tabs()+(D?list(D):`<div class="lve"><p>${S.err?"This game's stats aren't loading right now. This page keeps trying.":'Loading this game…'}</p></div>`)}
  const sc=[...box.querySelectorAll('.lvg,.lvs')].map(e=>[e.className.split(' ').pop(),e.scrollLeft]);
  box.innerHTML=h;sc.forEach(([c,l])=>{const e=box.querySelector('.'+c);if(e)e.scrollLeft=l})}
const get=u=>fetch(u,{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());
let busy=false;
async function load(){if(!ON||busy||document.hidden||location.hash!=='#'+PG)return;busy=true;try{
  const L=await get('/api/live?sport=nba').catch(()=>null);
  if(L&&L.ok){S.L=L;S.err=false;if(!L.g.some(g=>g.id===S.id)){S.id=L.g.length?L.g[0].id:null;S.who=null}}else S.err=true;
  if(S.id){if(!S.g[S.id])draw();const id=S.id,D=await get('/api/live/game?sport=nba&id='+id).catch(()=>null);if(D&&D.ok){S.g[id]=D;S.err=false}else if(!S.g[id])S.err=true;if(S.who)await qtr(id)}
 }finally{busy=false;draw()}}
/* points by quarter: asked for once per quarter, only when a player is open */
async function qtr(id){const D=S.g[id],k=D&&D.g.q;if(!D||!qn(k).done||(S.q[id]&&S.q[id].q===k))return;const Q=await get('/api/live/quarters?sport=nba&id='+id).catch(()=>null);if(Q&&Q.ok)S.q[id]=Q}
box.addEventListener('click',e=>{const t=e.target.closest('[data-lvg],[data-lvm],[data-lvp],[data-lvback]');if(!t)return;
  if(t.dataset.lvg){S.id=t.dataset.lvg;draw();load()}
  else if(t.dataset.lvm){S.m=t.dataset.lvm;try{localStorage.setItem('rjb_live_m',S.m)}catch(_){}draw()}
  else if(t.dataset.lvp){S.y=scrollY;S.who=t.dataset.lvp;draw();scrollTo(0,0);qtr(S.id).then(draw)}
  else{S.who=null;draw();scrollTo(0,S.y||0)}});
const go=()=>{if(location.hash==='#'+PG){draw();load()}else S.who=null};
addEventListener('hashchange',go);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
setInterval(load,30e3);
setInterval(()=>{if(location.hash==='#'+PG)box.querySelectorAll('[data-lvt]').forEach(e=>{e.textContent=e.textContent.replace(/updated .*/,'updated '+ago(e.dataset.lvt))})},5e3);
go();
})();
