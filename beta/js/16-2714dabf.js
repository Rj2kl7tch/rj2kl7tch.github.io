/* Hold and drag to reorder the bottom bar and the menu list; order is saved on the device */
(function(){
const LS=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const zones=[['dlist','#drawer .dlist','.ditem'],['nav-nba','#nav-nba .in','button'],['nav-nfl','#nav-nfl .in','button'],['nav-nhl','#nav-nhl .in','button']];
const items=(c,sel)=>[...c.children].filter(x=>x.matches(sel));
const key=b=>b.dataset.go||b.dataset.p;
function apply(id,c,sel){const o=LS('order:'+id);if(!o||!o.length)return;const els=items(c,sel);
  els.sort((a,b)=>{const i=o.indexOf(key(a)),j=o.indexOf(key(b));return(i<0?999:i)-(j<0?999:j)});els.forEach(e=>c.appendChild(e))}
function scrollParent(e){while(e&&e!==document.body){const s=getComputedStyle(e);if(/(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight)return e;e=e.parentElement}return null}
zones.forEach(([id,cs,sel])=>{const c=document.querySelector(cs);if(!c)return;apply(id,c,sel);
  let t=null,drag=null,sx=0,sy=0,moved=false,ghost=null,sp=null,raf=0,py=0;
  const end=()=>{clearTimeout(t);t=null;cancelAnimationFrame(raf);
    if(drag){drag.classList.remove('rdrag');if(ghost)ghost.remove();ghost=null;c.classList.remove('rmode');SV('order:'+id,items(c,sel).map(key));drag=null;
      const sup=e=>{e.stopPropagation();e.preventDefault()};document.addEventListener('click',sup,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',sup,true),400)}};
  const loop=()=>{if(!drag)return;if(sp){const r=sp.getBoundingClientRect();if(py<r.top+50)sp.scrollTop-=8;else if(py>r.bottom-50)sp.scrollTop+=8}raf=requestAnimationFrame(loop)};
  c.addEventListener('pointerdown',e=>{const b=e.target.closest(sel);if(!b||!c.contains(b)||e.button>0)return;sx=e.clientX;sy=e.clientY;moved=false;
    clearTimeout(t);t=setTimeout(()=>{drag=b;b.classList.add('rdrag');c.classList.add('rmode');sp=scrollParent(c);py=sy;
      const r=b.getBoundingClientRect();ghost=b.cloneNode(true);ghost.classList.add('rghost');ghost.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:100;pointer-events:none;margin:0`;document.body.appendChild(ghost);ghost._dx=sx-r.left;ghost._dy=sy-r.top;
      try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}raf=requestAnimationFrame(loop)},380)});
  const mv=e=>{if(!drag){if(t&&Math.hypot(e.clientX-sx,e.clientY-sy)>9){clearTimeout(t);t=null}return}
    e.preventDefault();py=e.clientY;ghost.style.left=(e.clientX-ghost._dx)+'px';ghost.style.top=(e.clientY-ghost._dy)+'px';
    const under=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x!==drag&&x!==ghost&&c.contains(x)&&x.closest(sel)&&x.closest(sel).parentElement===c);
    const o=under&&under.closest(sel);if(o&&o!==drag&&!o.hidden){const r=o.getBoundingClientRect(),horiz=c.scrollHeight<=c.clientHeight+2&&r.width<r.height*2.2&&c.getBoundingClientRect().height<120,after=horiz?e.clientX>r.left+r.width/2:e.clientY>r.top+r.height/2;c.insertBefore(drag,after?o.nextSibling:o)}};
  document.addEventListener('pointermove',mv,{passive:false});
  document.addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});
  ['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,end));
  c.addEventListener('contextmenu',e=>{if(t||drag)e.preventDefault()});
  c.style.webkitTouchCallout='none';
});
/* reset link in the menu */
const dl=document.querySelector('#drawer .dlist');if(dl){const p=document.createElement('p');p.className='rhint';p.innerHTML='Hold any item and drag it to reorder. <button type="button" id="rreset">Reset order</button>';dl.parentNode.insertBefore(p,dl.nextSibling);
  p.querySelector('#rreset').onclick=()=>{zones.forEach(([id])=>{try{localStorage.removeItem('order:'+id)}catch(e){}});location.reload()}}
})();
