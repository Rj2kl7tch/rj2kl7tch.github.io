/* Draggable line on the player graph (RJ, Dec 22): grab the dashed line or its number and slide it up or down.
   Bars, L5/L10 rates, the hit-rate box and the price follow while it moves; on release the graph redraws at that line.
   It's a "view line" only (XT.VL): it never changes the posted line, prop cards, Tonight's 3 or saved picks. The sim on the player's own page follows it. */
(function(){
const X=()=>window.XT||{};
const snap=v=>Math.max(.5,Math.round(v-.5)+.5);
const fp=v=>v==null?'':v>0?'+'+v:String(v);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let D=null;
function info(svg){const d=svg.dataset;return{sp:d.sp,n:d.n,mk:d.mk,posted:+d.posted,line:+d.line,side:d.side,top:+d.top,pt:+d.pt,base:+d.base,H:+d.h}}
function yOf(I,v){return I.pt+(I.base-I.pt)*(1-v/I.top)}
function vOf(I,y){return I.top*(1-(y-I.pt)/(I.base-I.pt))}
function hit(I,v,l){return window.hitS?window.hitS(v,l):(I.side==='Under'?v<l:v>l)}
function paint(svg,I,l){const y=yOf(I,l);
  svg.querySelectorAll('.pcll').forEach(L=>{L.setAttribute('y1',y);L.setAttribute('y2',y)});
  const gr=svg.querySelector('.pcgr');if(gr)gr.setAttribute('transform','translate(0 '+y+')');
  const r=svg.querySelector('.pcpr');if(r)r.setAttribute('y',y-11);const t=svg.querySelector('.pcpt');if(t){t.setAttribute('y',y+4.5);const s=Number.isInteger(l)?String(l):l.toFixed(1);t.textContent=s;t.style.fontSize=s.length>4?'11.5px':'13px'}
  const h=svg.querySelector('.pclh');if(h)h.setAttribute('y',y-22);
  const N=svg.querySelectorAll('.pcv');svg.querySelectorAll('.pcg').forEach((g,i)=>{const ok=hit(I,+g.dataset.v,l);[g.querySelector('.pcb'),N[i]].forEach(e=>{if(e){e.classList.toggle('hit',ok);e.classList.toggle('miss',!ok)}})});
  if(window.rjNum)N.forEach(e=>{const q=window.rjNum(I.base,+e.dataset.ht,+e.dataset.fs,y);e.setAttribute('y',q.y.toFixed(1));e.style.fontSize=q.fs.toFixed(1)+'px';e.classList.toggle('in',q.in)});
  const pj=svg.querySelector('.pcpj');if(pj&&window.rjPj){const yp=+pj.dataset.y,up=window.rjPj(yp,y,I.base),T=pj.querySelectorAll('text');T[0].setAttribute('y',up[0]);T[1].setAttribute('y',up[1])}
  /* the big hit rate, the averages against the line and the L5/L10 rates */
  const box=svg.closest('#dchart')||svg.closest('#dchartbox');if(box&&window.GC)window.GC.live(box,l);if(window.SWP)window.SWP.line(l);
  const vb=(svg.parentNode&&svg.parentNode.querySelector('.vlbar'));if(vb){vb.classList.add('mvd');const s=Number.isInteger(l)?String(l):l.toFixed(1);vb.querySelector('.vll b').textContent=s;
    const pz=X().vlPrice?X().vlPrice(I.sp,I.n,I.mk,l):null,pv=pz?(I.side==='Under'?pz.u:pz.o):null,pb=pz?(I.side==='Under'?pz.ub:pz.ob):'',p=vb.querySelector('.vlp');
    if(p){p.classList.toggle('none',pv==null);p.innerHTML=pv!=null?`${I.side==='Under'?'U':'O'} ${fp(pv)} <i>${esc(pb)}${pz.old?' · old':''}</i>`:'No book has this line'}}
  const g=svg.querySelector('.pcl');if(g)g.setAttribute('aria-valuenow',l)}
function commit(svg,I,l){if(X().vlSet)X().vlSet(I.sp,I.n,I.mk,I.posted,l);const f=(X().vlRedraw||{})[I.sp];if(f)try{f()}catch(e){console.error(e)}
  setTimeout(()=>{const s=document.querySelector(`.prochart[data-sp="${I.sp}"]`);const g=s&&s.querySelector('.pcl');if(g&&D===null&&document.activeElement===document.body&&I.kb)g.focus()},0)}
function start(e){const h=e.target.closest('.prochart[data-sp] .pclh, .prochart[data-sp] .pcpr, .prochart[data-sp] .pcpt');if(!h)return;const svg=h.closest('svg');
  e.preventDefault();e.stopPropagation();const I=info(svg),R=svg.getBoundingClientRect();D={svg,I,R,id:e.pointerId,l:I.line,sc:I.H/R.height};try{h.setPointerCapture(e.pointerId)}catch(_){}
  svg.classList.add('vldrag')}
function move(e){if(!D||e.pointerId!==D.id)return;e.preventDefault();const y=(e.clientY-D.R.top)*D.sc,v=snap(Math.max(0,Math.min(D.I.top,vOf(D.I,y))));if(v!==D.l){D.l=v;paint(D.svg,D.I,v)}}
function end(e){if(!D||e.pointerId!==D.id)return;const d=D;D=null;d.svg.classList.remove('vldrag');if(d.l!==d.I.line)commit(d.svg,d.I,d.l)}
document.addEventListener('pointerdown',start,{passive:false});
document.addEventListener('pointermove',move,{passive:false});
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
/* touch: stop the page from scrolling while the line is held (iOS ignores touch-action on some SVG nodes) */
document.addEventListener('touchmove',e=>{if(D)e.preventDefault()},{passive:false});
/* keyboard: arrow keys move by 1 (Shift: 10), Home/Escape go back to the posted line */
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('.prochart[data-sp] .pcl');if(!g)return;const svg=g.closest('svg'),I=info(svg);let l=I.line;
  if(e.key==='ArrowUp')l=snap(l+(e.shiftKey?10:1));else if(e.key==='ArrowDown')l=snap(Math.max(.5,l-(e.shiftKey?10:1)));else if(e.key==='Home'||e.key==='Escape')l=I.posted;else return;
  e.preventDefault();I.kb=1;commit(svg,I,l);setTimeout(()=>{const s=document.querySelector(`.prochart[data-sp="${I.sp}"] .pcl`);if(s)s.focus()},30)});
/* Reset */
document.addEventListener('click',e=>{const b=e.target.closest('.vlreset');if(!b)return;const svg=b.closest('.vlbar').parentNode.querySelector('.prochart[data-sp]');if(!svg)return;const I=info(svg);commit(svg,I,I.posted)});
})();
