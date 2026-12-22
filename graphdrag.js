/* Draggable line on the player graph (RJ, Dec 22): grab the dashed line or its number and slide it up or down.
   Bars, L5/L10 rates, the hit-rate box and the price follow while it moves; on release the graph redraws at that line.
   It's a "view line" only (XT.VL): it never changes the posted line, prop cards, Tonight's 3, saved picks or the sim. */
(function(){
const X=()=>window.XT||{},GC='#22dd91',RC='#f05a45';
const snap=v=>Math.max(.5,Math.round(v-.5)+.5);
const fp=v=>v==null?'':v>0?'+'+v:String(v);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let D=null;
function info(svg){const d=svg.dataset;return{sp:d.sp,n:d.n,mk:d.mk,posted:+d.posted,line:+d.line,side:d.side,top:+d.top,pt:+d.pt,base:+d.base,H:+d.h}}
function yOf(I,v){return I.pt+(I.base-I.pt)*(1-v/I.top)}
function vOf(I,y){return I.top*(1-(y-I.pt)/(I.base-I.pt))}
function hit(I,v,l){return window.hitS?window.hitS(v,l):(I.side==='Under'?v<l:v>l)}
function paint(svg,I,l){const y=yOf(I,l);
  const L=svg.querySelector('.pcll');if(L){L.setAttribute('y1',y);L.setAttribute('y2',y)}
  const r=svg.querySelector('.pcpr');if(r)r.setAttribute('y',y-11);const t=svg.querySelector('.pcpt');if(t){t.setAttribute('y',y+4.5);const s=Number.isInteger(l)?String(l):l.toFixed(1);t.textContent=s;t.style.fontSize=s.length>4?'10.5px':'12px'}
  const h=svg.querySelector('.pclh');if(h)h.setAttribute('y',y-22);
  const u=svg.querySelector('.pcu'),d=svg.querySelector('.pcd');if(u)u.setAttribute('height',Math.max(0,y-I.pt));if(d){d.setAttribute('y',y);d.setAttribute('height',Math.max(0,I.base-y))}
  svg.querySelectorAll('.axv').forEach(a=>{a.style.opacity=Math.abs(+a.dataset.y-y)<13?'0':''});
  const G=[...svg.querySelectorAll('.pcg')];G.forEach(g=>{const v=+g.dataset.v,ok=hit(I,v,l),c=ok?GC:RC,b=g.querySelector('.pcb'),tv=g.querySelector('.pcv');if(b){b.setAttribute('fill',c);b.classList.toggle('bg',ok);b.classList.toggle('br',!ok)}if(tv)tv.style.fill=c});
  const on=G.filter(g=>g.dataset.on!=='0').map(g=>+g.dataset.v),root=svg.closest('#dchart,#dchartbox,.chart')||svg.parentNode,hd=root.querySelector('.prohd')||svg.parentNode.querySelector('.prohd');
  if(hd)hd.querySelectorAll('span[data-k]').forEach(sp=>{const k=+sp.dataset.k,a=G.slice(-k).filter(g=>g.dataset.on!=='0').map(g=>+g.dataset.v),p=a.length?Math.round(a.filter(v=>hit(I,v,l)).length/a.length*100):null,b=sp.querySelector('b');if(b){b.textContent=p==null?'–':p+'%';b.style.color=p>=50?GC:RC}});
  /* the hit-rate box above the graph (NBA/NFL) or the "Last N" row (NHL) */
  const box=svg.closest('#dchart')||svg.closest('#dchartbox');if(box){const n=on.length,hh=on.filter(v=>hit(I,v,l)).length,pc=n?Math.round(hh/n*100):null;
    const s3=[...box.querySelectorAll('.stat3 > div')].find(x=>/hit rate/i.test((x.querySelector('span')||{}).textContent||''));
    if(s3){const b=s3.querySelector('b');if(b){b.innerHTML=(pc==null?'—':pc+'%')+` <small style="font-size:12px;color:var(--muted)">${hh}/${n}</small>`;b.style.color=`var(--${!n?'muted':hh/n>=.6?'g':hh/n>=.4?'y':'red'})`}}
    const hr=box.querySelector('.hit .hr');if(hr){hr.textContent=`${hh}/${n} ${I.side.toLowerCase()}`;hr.className='hr '+(hh/n>=.6?'h':hh/n>=.4?'m':'l')}}
  const vb=(svg.parentNode&&svg.parentNode.querySelector('.vlbar'));if(vb){const s=Number.isInteger(l)?String(l):l.toFixed(1);vb.querySelector('.vll b').textContent=s;
    const pz=X().vlPrice?X().vlPrice(I.sp,I.n,I.mk,l):null,pv=pz?(I.side==='Under'?pz.u:pz.o):null,pb=pz?(I.side==='Under'?pz.ub:pz.ob):'',p=vb.querySelector('.vlp');
    if(p){p.classList.toggle('none',pv==null);p.innerHTML=pv!=null?`${I.side==='Under'?'U':'O'} ${fp(pv)} <i>${esc(pb)}${pz.old?' · old':''}</i>`:'No book has posted this line'}}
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
