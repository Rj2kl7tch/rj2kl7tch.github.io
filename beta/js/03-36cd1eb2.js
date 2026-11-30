/* Scoreboard: sport chips, day arrows, scrolling game cards with live and final scores */
(function(){
const $=id=>document.getElementById(id);
let D=null;try{D=JSON.parse($('scoresdata').textContent)}catch(e){}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'},GO={nba:'props',nfl:'nprops',nhl:'nhprops'};
const etDate=()=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date())}catch(e){return new Date().toISOString().slice(0,10)}};
const ST={d:null,sp:'all'};
const days=()=>[...new Set(D.games.map(g=>g.d))].sort();
function t12(t){const[h,m]=t.split(':').map(Number);return((h%12)||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM')}
function nice(d){const x=new Date(d+'T12:00:00Z');return x.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}
function short(d){const x=new Date(d+'T12:00:00Z');return x.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})}
function card(g){const fin=g.st==='final',live=g.st==='live',aw=fin&&g.as>g.hs,hw=fin&&g.hs>g.as;
  const row=(t,s,w,l)=>`<div class="sbt${w?' win':fin&&!w?' lose':''}"><b>${esc(t)}</b><span>${s==null?'':s}</span></div>`;
  return`<button type="button" class="sbc${fin?' fin':''}${live?' live':''}" data-sp="${g.sp}"><div class="sbh"><em>${SPN[g.sp]}</em><small>${fin?'FINAL':live?'LIVE':t12(g.t)+' ET'}</small></div>${row(g.a,g.as,aw)}${row(g.h,g.hs,hw)}</button>`}

/* slow auto-scroll ticker: seamless loop, pauses while touched or hovered, off for reduced motion */
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function drift(el){if(RM||el.dataset.dr)return;el.dataset.dr='1';
  const kids=[...el.children];if(kids.length<2)return;
  let pos=0,last=0,hold=0,half=0;
  const setup=()=>{if(el.scrollWidth<=el.clientWidth+4){half=0;return}
    if(!el.dataset.cl){kids.forEach(k=>{const c=k.cloneNode(true);c.setAttribute('aria-hidden','true');c.tabIndex=-1;el.appendChild(c)});el.dataset.cl='1'}
    half=el.scrollWidth/2};
  const stop=()=>{hold=Date.now()+4000;pos=el.scrollLeft};
  ['touchstart','pointerdown','wheel','mouseenter'].forEach(ev=>el.addEventListener(ev,stop,{passive:true}));
  el.addEventListener('scroll',()=>{if(Date.now()<hold)pos=el.scrollLeft},{passive:true});
  setup();
  const tick=t=>{if(!el.isConnected)return;const dt=Math.min(64,t-last);last=t;
    if(el.offsetParent&&Date.now()>=hold&&!document.hidden){if(!half)setup();
      if(half){pos+=dt*0.028;if(pos>=half)pos-=half;el.scrollLeft=pos}}
    requestAnimationFrame(tick)};
  requestAnimationFrame(t=>{last=t;tick(t)})}
function render(){if(!D||!D.games||!D.games.length)return;
  const ds=days(),today=etDate();
  if(!ST.d){ST.d=ds.includes(today)?today:(ds.find(x=>x>=today)||ds[ds.length-1])}
  const all=D.games.filter(g=>g.d===ST.d),cnt=s=>all.filter(g=>s==='all'||g.sp===s).length;
  const list=all.filter(g=>ST.sp==='all'||g.sp===ST.sp),nf=list.filter(g=>g.st==='final').length,nl=list.filter(g=>g.st==='live').length,nu=list.length-nf-nl;
  const i=ds.indexOf(ST.d);
  const chips=['all','nba','nfl','nhl'].map(s=>`<button type="button" class="sbchip${ST.sp===s?' on':''}" data-s="${s}">${s==='all'?'All':SPN[s]} <i>${cnt(s)}</i></button>`).join('');
  const html=`<div class="sb"><div class="sbtop"><div><div class="sbtt">${ST.sp==='all'?'Scores':SPN[ST.sp]}</div><div class="sbd">${nice(ST.d)}${ST.d===today?' · Today':''}</div></div><div class="sbnav"><button type="button" data-n="-1" aria-label="Previous day"${i<=0?' disabled':''}>‹</button><button type="button" data-n="1" aria-label="Next day"${i>=ds.length-1?' disabled':''}>›</button></div></div>
  <div class="sbcnt">${list.length} game${list.length===1?'':'s'}${nf?` · ${nf} final`:''}${nl?` · ${nl} live`:''}${nu?` · ${nu} upcoming`:''}</div>
  <div class="sbchips">${chips}</div>
  <div class="sbstrip">${list.length?list.map(card).join(''):'<div class="mu" style="padding:14px">No games on '+short(ST.d)+'.</div>'}</div>
  <div class="sbfoot">Scores update with each refresh. Times are Eastern.${D.asof?' Updated '+esc(D.asof)+' ET.':''}</div></div>`;
  document.querySelectorAll('.scorebox').forEach(b=>b.innerHTML=html);document.querySelectorAll('.sbstrip').forEach(drift)}
document.addEventListener('click',e=>{const b=e.target.closest('.scorebox button');if(!b||!D)return;
  if(b.dataset.s){ST.sp=b.dataset.s;render();return}
  if(b.dataset.n){const ds=days(),i=ds.indexOf(ST.d)+(+b.dataset.n);if(ds[i]){ST.d=ds[i];render()}return}
  if(b.dataset.sp){const s=b.dataset.sp,sel=$('sportsel');sel.value=s;sel.dispatchEvent(new Event('change'));location.hash=GO[s]}});
try{render()}catch(e){console.error(e)}
})();
