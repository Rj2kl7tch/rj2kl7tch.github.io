/* Swipe cards under the player graph (RJ picked idea 3, Dec 23): small sim, one merged matchup card, then the chart
   (NBA shots, NFL passes or targets, NHL key stats, each exactly as its own code draws it). Goes with the "swipe cards" part of graphcard.css.
   This file only lays out and swipes. The numbers come from each sport's own code. */
window.SWP=(function(){
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=id=>document.getElementById(id);
const S={key:'',i:0,open:false,sim:null,full:null},GAP=10;
let RO=null;
const cards=()=>[...document.querySelectorAll('#rsw .rsc')].filter(c=>!c.hidden);
const pc=x=>(x*100).toFixed(1)+'%';
/* rank colors: high rank = easy defense */
const tone=(rk,n)=>rk==null?'':rk>n*2/3?'gt-g':rk<=n/3?'gt-r':'gt-y';
const cell=(l,v,cls,sub)=>`<div><span>${l}</span><b class="${cls||''}">${v}${sub?`<small>${sub}</small>`:''}</b></div>`;
const matchup=o=>`<div class="rsh">Matchup vs ${esc(o.opp)} <i class="${/^[AB]/.test(o.grade)?'':/^C/.test(o.grade)?'y':'r'}">${o.grade}</i><small>#${o.n} = easiest defense</small></div><div class="rsg${o.cols===3?' c3':''}">${o.cells.join('')}</div>${o.note?`<p class="rsn">${o.note}</p>`:''}`;
/* o: key, matchup html, chart html, full html (the full sim, kept closed until asked for) */
function html(o){if(S.key!==o.key){S.key=o.key;S.i=0;S.open=false}
  const c=(k,l,h)=>`<section class="rsc" data-c="${k}" aria-label="${l}">${h}</section>`;
  return`<div id="rsw"><div class="rst" tabindex="0" role="group" aria-label="Swipe for sim, matchup and ${esc(o.chartName)}">${c('sim','Sim','<div id="rsim"></div>')}${c('mu','Matchup',o.matchup)}${c('chart',esc(o.chartName),o.chart)}</div><div class="rsd"></div></div>
  <div id="rsfull"${S.open?'':' hidden'}><div class="rsh rsfh">Full sim<button type="button" data-rsfull="0">Close</button></div>${o.full}</div>`}
function dots(){const d=document.querySelector('#rsw .rsd');if(!d)return;const C=cards();
  if(d.children.length!==C.length)d.innerHTML=C.map((c,i)=>`<button type="button" data-rsi="${i}" aria-label="${c.getAttribute('aria-label')}"><i></i></button>`).join('');
  [...d.children].forEach((b,i)=>{b.classList.toggle('on',i===S.i);b.setAttribute('aria-current',i===S.i)})}
/* The strip slides with its own code, not the browser's sideways scroll: on iPhone that scroll could skip a card, stop off the
   edge and jump the page while the finger was down. One swipe = one card, and the height changes once, after the finger lifts. */
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const step=t=>t.getBoundingClientRect().width+GAP;
let drag=false,run=0,late=0;/* run: id of the glide that is going, 0 when still */
const slide=x=>document.querySelectorAll('#rsw .rsc').forEach(c=>{c.style.transform=x?`translate3d(${-x}px,0,0)`:''});
/* where the strip is right now, also in the middle of a glide */
const at=t=>{const c=cards()[0];return c?t.getBoundingClientRect().left-c.getBoundingClientRect().left:0};
/* the strip is as tall as the card in view */
function fit(){const t=document.querySelector('#rsw .rst');if(!t||!t.clientWidth||drag||run)return;const c=cards()[S.i];if(c)t.style.height=Math.ceil(c.offsetHeight)+'px'}
const stop=()=>{cancelAnimationFrame(run);clearTimeout(late);run=0};
/* glide to card i: cards and height move together, frame by frame, and always end exactly on the edge */
function go(i,smooth){const t=document.querySelector('#rsw .rst');if(!t)return;drag=false;stop();S.i=Math.max(0,Math.min(cards().length-1,i));dots();
  if(!smooth||calm()){slide(S.i*step(t));fit();return}
  const x0=at(t),h0=t.getBoundingClientRect().height,c=cards()[S.i],t0=performance.now(),land=()=>{stop();if(t.isConnected){slide(S.i*step(t));fit()}};
  const tick=now=>{const k=Math.min(1,Math.max(0,(now-t0)/280)),q=1-Math.pow(1-k,3);
    if(k===1||!t.isConnected){land();return}
    slide(x0+(S.i*step(t)-x0)*q);t.style.height=h0+(Math.ceil(c.offsetHeight)-h0)*q+'px';run=requestAnimationFrame(tick)};
  run=requestAnimationFrame(tick);late=setTimeout(land,420)}/* a busy phone can skip frames: land on the card anyway */
/* finger: decide sideways or up-and-down in the first few pixels; up-and-down stays a normal page scroll */
function swipe(t){let f=null;
  t.addEventListener('touchstart',e=>{if(e.touches.length>1){if(f&&f.on)go(S.i,true);f=null;return}
    const p=e.touches[0];f={x:p.clientX,y:p.clientY,on:false,h:[]};if(e.target.closest&&e.target.closest('input,select,textarea'))f=null},{passive:true});
  t.addEventListener('touchmove',e=>{if(!f)return;const p=e.touches[0],dx=p.clientX-f.x,dy=p.clientY-f.y;
    if(!f.on){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;if(Math.abs(dy)>=Math.abs(dx)){f=null;return}
      f.on=true;f.from=at(t);f.x0=p.clientX;drag=true;stop()}
    if(e.cancelable)e.preventDefault();
    const w=step(t),n=cards().length-1,lo=Math.max(0,S.i-1)*w,hi=Math.min(n,S.i+1)*w;let x=f.from-(p.clientX-f.x0);
    if(x<lo)x=lo+(x-lo)*.25;if(x>hi)x=hi+(x-hi)*.25;slide(x);
    f.h.push([e.timeStamp,p.clientX]);while(f.h.length>2&&e.timeStamp-f.h[0][0]>90)f.h.shift()},{passive:false});
  const end=e=>{const g=f;f=null;if(!g||!g.on)return;const l=g.h[g.h.length-1],a=g.h[0],dx=l[1]-g.x,dt=l[0]-a[0];
    const v=dt>0&&e.timeStamp-l[0]<80?(l[1]-a[1])/dt:0,w=step(t);
    const d=e.type==='touchcancel'?0:Math.abs(v)>.25?(v*dx>0?-Math.sign(v):0):Math.abs(dx)>w*.25?-Math.sign(dx):0;go(S.i+d,true)};
  t.addEventListener('touchend',end,{passive:true});t.addEventListener('touchcancel',end,{passive:true});
  /* laptop: trackpad sideways, arrow keys, and tabbing into a card that is out of view */
  let wx=0,wt=0,done=false;t.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();
    if(e.timeStamp-wt>160){wx=0;done=false}wt=e.timeStamp;wx+=e.deltaX;if(!done&&Math.abs(wx)>40){done=true;go(S.i+Math.sign(wx),true)}},{passive:false});
  t.addEventListener('keydown',e=>{if(e.target!==t)return;const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();go(S.i+d,true)}});
  t.addEventListener('focusin',e=>{const i=cards().findIndex(c=>c.contains(e.target));if(i>=0&&i!==S.i)go(i)});
  t.addEventListener('scroll',()=>{if(t.scrollLeft)t.scrollLeft=0},{passive:true})}
/* call when a card's content appears or goes away */
function sync(){const c=document.querySelector('#rsw .rsc[data-c="chart"]');if(!c)return;const z=c.querySelector('[data-zslot]');
  if(z){const was=c.hidden;c.hidden=!z.firstElementChild;
    if(was!==c.hidden){if(S.i>=cards().length)S.i=cards().length-1;go(S.i)}}
  dots();fit()}
function mount(){const t=document.querySelector('#rsw .rst');if(!t)return;
  drag=false;stop();swipe(t);
  if(RO)RO.disconnect();if(window.ResizeObserver){let w=t.clientWidth;RO=new ResizeObserver(()=>{if(t.clientWidth!==w){w=t.clientWidth;go(S.i)}else fit()});t.querySelectorAll('.rsc').forEach(c=>RO.observe(c));RO.observe(t)}
  sync();go(S.i)}
/* small sim. s: score(line) gives {over,under,push}, plus proj, med, n and lab. It never re-runs when the line moves, it re-counts. */
function sim(s,line){S.sim=s;paint(line)}
function paint(line){const el=$('rsim'),s=S.sim;if(!el||!s)return;const r=s.score(line),un=window.SIDE==='Under',p=un?r.under:r.over,ln=Number.isInteger(+line)?String(line):(+line).toFixed(1);
  const k=p>=.5?'g':p>=.4?'y':'r',bar=(x,on)=>x>0?`<i class="${on?'on':''}" style="flex:${x.toFixed(4)} 1 0"></i>`:'';
  el.innerHTML=`<div class="rsh">Sim<small>${s.n.toLocaleString()} runs</small></div><div class="rss"><div class="rsb"><b class="gt-${k}">${Math.round(p*100)}%</b><span>${un?'under':'over'} ${ln}</span></div><div class="rsr"><div class="rsp">${bar(r.over,!un)}${bar(r.push,false)}${bar(r.under,un)}</div><div class="rsl"><span>Over ${pc(r.over)}</span>${r.push>0?`<span>Push ${pc(r.push)}</span>`:''}<span>Under ${pc(r.under)}</span></div></div></div><div class="rsf"><span>Projection <b>${s.proj}</b></span><span>Median <b>${s.med}</b></span><button type="button" data-rsfull="${S.open?0:1}" aria-expanded="${S.open}">${S.open?'Close sim':'Full sim'}</button></div>`;
  fit()}
function toggle(on){S.open=on;const f=$('rsfull');if(!f)return;f.hidden=!on;document.querySelectorAll('#rsim [data-rsfull]').forEach(b=>{b.dataset.rsfull=on?0:1;b.textContent=on?'Close sim':'Full sim';b.setAttribute('aria-expanded',on)});if(on&&S.full)S.full()}
document.addEventListener('click',e=>{const f=e.target.closest('[data-rsfull]');if(f){toggle(f.dataset.rsfull==='1');return}
  const d=e.target.closest('[data-rsi]');if(d){go(+d.dataset.rsi,true);return}});
return{html,mount,sync,sim,line:paint,cell,tone,matchup,get open(){return S.open},onFull:f=>{S.full=f}}})();
