/* Swipe cards under the player graph (RJ picked idea 3, Dec 23): small sim, one merged matchup card, then the chart
   (NBA shots, NFL passes or targets, NHL key stats, each exactly as its own code draws it). Goes with the "swipe cards" part of graphcard.css.
   This file only lays out and swipes. The numbers come from each sport's own code. */
window.SWP=(function(){
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=id=>document.getElementById(id);
const S={key:'',i:0,open:false,sim:null,full:null},GAP=10;
let RO=null,hold=0;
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
/* the strip is as tall as the card in view, and eases between two cards while you swipe */
function fit(){const t=document.querySelector('#rsw .rst');if(!t||!t.clientWidth)return;const C=cards();if(!C.length)return;
  const x=Math.max(0,Math.min(C.length-1,t.scrollLeft/(t.clientWidth+GAP))),a=Math.floor(x),b=Math.min(C.length-1,a+1);
  const h=C[a].offsetHeight+(C[b].offsetHeight-C[a].offsetHeight)*(x-a);t.style.height=Math.ceil(h)+'px';return x}
function go(i,smooth){const t=document.querySelector('#rsw .rst');if(!t)return;S.i=i;t.scrollTo({left:i*(t.clientWidth+GAP),behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});dots();fit()}
/* call when a card's content appears or goes away */
function sync(){const c=document.querySelector('#rsw .rsc[data-c="chart"]');if(!c)return;const z=c.querySelector('[data-zslot]');
  if(z){const was=c.hidden;c.hidden=!z.firstElementChild;
    if(was!==c.hidden){if(S.i>=cards().length)S.i=cards().length-1;go(S.i)}}
  dots();fit()}
function mount(){const t=document.querySelector('#rsw .rst');if(!t)return;
  t.addEventListener('scroll',()=>{const x=fit();if(x==null||performance.now()<hold)return;const i=Math.round(x);if(i!==S.i){S.i=i;dots()}},{passive:true});
  t.addEventListener('touchstart',()=>{hold=0},{passive:true});
  if(RO)RO.disconnect();if(window.ResizeObserver){let w=t.clientWidth;RO=new ResizeObserver(()=>{if(t.clientWidth!==w){w=t.clientWidth;go(S.i)}else fit()});t.querySelectorAll('.rsc').forEach(c=>RO.observe(c));RO.observe(t)}
  sync();go(S.i)}
/* small sim. s: score(line) gives {over,under,push}, plus proj, med, n and lab. It never re-runs when the line moves, it re-counts. */
function sim(s,line){S.sim=s;paint(line)}
function paint(line){const el=$('rsim'),s=S.sim;if(!el||!s)return;const r=s.score(line),un=window.SIDE==='Under',p=un?r.under:r.over,ln=Number.isInteger(+line)?String(line):(+line).toFixed(1);
  const k=p>=.5?'g':p>=.4?'y':'r',bar=(x,on)=>x>0?`<i class="${on?'on':''}" style="flex:${x.toFixed(4)} 1 0"></i>`:'';
  el.innerHTML=`<div class="rsh">Sim<small>${s.n.toLocaleString()} runs</small></div><div class="rss"><div class="rsb"><b class="gt-${k}">${Math.round(p*100)}%</b><span>${un?'under':'over'} ${ln}</span></div><div class="rsr"><div class="rsp">${bar(r.over,!un)}${bar(r.push,false)}${bar(r.under,un)}</div><div class="rsl"><span>Over ${pc(r.over)}</span>${r.push>0?`<span>Push ${pc(r.push)}</span>`:''}<span>Under ${pc(r.under)}</span></div></div></div><div class="rsf"><span>Projection <b>${s.proj}</b></span><span>Median <b>${s.med}</b></span><button type="button" data-rsfull="${S.open?0:1}" aria-expanded="${S.open}">${S.open?'Close sim':'Full sim'}</button></div>`;
  fit()}
function toggle(on){S.open=on;const f=$('rsfull');if(!f)return;f.hidden=!on;document.querySelectorAll('#rsim [data-rsfull]').forEach(b=>{b.dataset.rsfull=on?0:1;b.textContent=on?'Close sim':'Full sim';b.setAttribute('aria-expanded',on)});if(on&&S.full)S.full()}
/* turning the phone or resizing can nudge the strip: that isn't a swipe, so stay on the same card */
addEventListener('resize',()=>{if(!document.querySelector('#rsw .rst'))return;const h=hold=performance.now()+400;setTimeout(()=>{if(hold===h){hold=0;go(S.i)}},380)});
document.addEventListener('click',e=>{const f=e.target.closest('[data-rsfull]');if(f){toggle(f.dataset.rsfull==='1');return}
  const d=e.target.closest('[data-rsi]');if(d){go(+d.dataset.rsi,true);return}});
return{html,mount,sync,sim,line:paint,cell,tone,matchup,get open(){return S.open},onFull:f=>{S.full=f}}})();
