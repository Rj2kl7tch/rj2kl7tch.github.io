/* Graph section layout for NBA, NFL and NHL player pages (RJ, Dec 23): one clean graph card, then one small filter card.
   This file only draws the pieces around the graph. The games, lines, prices and ranks all come from the site's own data. */
window.GC=(function(){
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tone=(h,n)=>!n?'n':h/n>=.6?'g':h/n>=.4?'y':'r';
const hit=(v,l)=>window.hitS?window.hitS(v,l):v>l;
const n1=v=>v==null||isNaN(v)?'—':(Math.round(v*10)/10).toFixed(1);
const MORE={};
/* one big number: how often he got there. Averages sit small beside it, each with how far above or below the line it is. */
function hero(d,l,side){const vals=d.vals?d.vals.split(',').map(Number):[],n=vals.length,h=vals.filter(v=>hit(v,l)).length,av=n?vals.reduce((a,b)=>a+b,0)/n:null,sea=d.season===''?null:+d.season;
  const row=(t,v)=>{const k=v==null||isNaN(v)?null:Math.round((v-l)*10)/10;return`<div><span>${esc(t)}</span><b>${n1(v)}</b><em class="gt-${k==null?'n':hit(v,l)?'g':'r'}">${k==null?'':k===0?'even':(k>0?'▲ ':'▼ ')+Math.abs(k).toFixed(1)}</em></div>`};
  return`<div class="ghbig"><b class="gt-${tone(h,n)}">${n?Math.round(h/n*100)+'%':'—'}</b><span><strong>${h} of ${n}</strong> went ${side==='Under'?'under':'over'}</span></div><div class="ghavg">${row(d.sl,sea)}${row('These games',av)}</div>`}
function stats(o){const d={vals:o.vals.join(','),season:o.season==null||isNaN(o.season)?'':String(o.season),sl:(o.sl||'Season avg').replace(/ avg$/,'')};
  return`<div class="ghero" data-vals="${d.vals}" data-season="${d.season}" data-sl="${esc(d.sl)}" data-side="${o.side==='Under'?'Under':'Over'}">${hero(d,o.line,o.side)}</div>`}
/* L5 / L10 / L20 / All, each with its own hit rate (these replace the old L5 and L10 row above the bars) */
function ranges(id,ks,cur,vals,line){return`<div class="granges" id="${id}" role="group" aria-label="How many games">${ks.map(k=>{const a=k>=99?vals:vals.slice(-k),h=a.filter(v=>hit(v,line)).length;
  return`<button type="button" class="seg${k===cur?' on':''}" data-v="${k}" data-n="${k}" aria-pressed="${k===cur}" data-vals="${a.join(',')}"><span>${k>=99?'All':'L'+k}</span><em class="gt-${tone(h,a.length)}">${a.length?Math.round(h/a.length*100)+'%':'—'}</em></button>`}).join('')}</div>`}
/* called by graphdrag.js while the line moves */
function live(box,l){if(!box)return;box.querySelectorAll('.granges [data-vals]').forEach(b=>{const a=b.dataset.vals?b.dataset.vals.split(',').map(Number):[],h=a.filter(v=>hit(v,l)).length,e=b.querySelector('em');if(e){e.textContent=a.length?Math.round(h/a.length*100)+'%':'—';e.className='gt-'+tone(h,a.length)}});
  const g=box.querySelector('.ghero');if(g)g.innerHTML=hero(g.dataset,l,g.dataset.side)}
/* filter card. c: sp, logs, opp, io, ih, main, more, def(id)->{l,rk,mx,now,st}, val(id,log), flt, fm(), setFm(id), redraw() */
function full(c,id){const d=c.def(id);if(d.rk)return[1,d.mx];const v=c.logs.map(l=>c.val(id,l)),st=d.st||1;return v.length?[Math.floor(Math.min(...v)/st)*st,Math.ceil(Math.max(...v)/st)*st]:[0,1]}
const rng=(d,r)=>d.rk?`#${r[0]} to #${r[1]}`:`${r[0]} to ${r[1]}`;
const rkc=d=>d.now==null?'':d.now>d.mx*2/3?'g':d.now<=d.mx/3?'r':'y';
function pass(c,L){for(const[id,[lo,hi]]of Object.entries(c.flt))L=L.filter(l=>{const v=c.val(id,l);return v>=lo-1e-9&&v<=hi+1e-9});return L}
function pills(c){const el=document.getElementById('gact');if(!el)return;const ids=Object.keys(c.flt),X=window.XT||{};
  if(!ids.length){el.innerHTML='';return}
  const n=pass(c,X.splitOf?X.splitOf(c.logs,c.opp,c.io,c.ih):c.logs).length;
  el.innerHTML=ids.map(id=>{const d=c.def(id);return`<button type="button" class="gpill" data-rm="${id}" aria-label="Remove filter ${esc(d.l)}">${esc(d.l)}: ${rng(d,c.flt[id])} <i>✕</i></button>`}).join('')+`<span class="gcount">${n} of ${c.logs.length} games fit</span>`;
  el.onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;delete c.flt[b.dataset.rm];c.redraw();filters(c)}}
function filters(c){const el=document.getElementById('dflt');if(!el)return;pills(c);const X=window.XT,fm=c.fm(),extra=c.more.filter(id=>!c.main.includes(id));
  if(fm&&extra.includes(fm))MORE[c.sp]=true;
  const ids=c.main.concat(MORE[c.sp]?extra:[]);
  const chip=id=>{const d=c.def(id);return`<button class="fchip${c.flt[id]?' on':''}${fm===id?' view':''}" type="button" data-f="${id}" aria-expanded="${fm===id}">${esc(d.l)}${d.rk&&d.now!=null?` <b class="gt-${rkc(d)}">#${Math.round(d.now)}</b>`:''}</button>`};
  let sl='';if(fm){const d=c.def(fm),[a,b]=full(c,fm),[lo,hi]=c.flt[fm]||[a,b],q=Math.floor(d.mx/3),st=d.st||1;
    const eq=r=>c.flt[fm]&&c.flt[fm][0]===r[0]&&c.flt[fm][1]===r[1];
    sl=`<div class="gsl" data-s="${fm}"><div class="slh"><b>${esc(d.l)}</b><span class="mu">${rng(d,[lo,hi])}</span></div><div class="dual"><div class="trk"><div class="fill"></div></div><input type="range" class="lo" min="${a}" max="${b}" step="${st}" value="${lo}" aria-label="${esc(d.l)} from"><input type="range" class="hi" min="${a}" max="${b}" step="${st}" value="${hi}" aria-label="${esc(d.l)} to"></div><div class="axr"><span>${d.rk?'#1 toughest':a}</span><span>${d.rk?'#'+d.mx+' easiest':b}</span></div>
    ${d.rk?`<div class="gquick"><button type="button" class="seg${eq([1,q])?' on':''}" data-q="1,${q}">Tough matchups</button><button type="button" class="seg${eq([d.mx-q+1,d.mx])?' on':''}" data-q="${d.mx-q+1},${d.mx}">Good matchups</button></div>`:''}</div>`}
  el.innerHTML=`<div class="gfcard"><div class="gfh"><b>Filters</b><small>Tap one, then drag</small></div>${X.splitBar(c.logs,c.opp,c.io,c.ih,'dsp')}<div class="fchips">${ids.map(chip).join('')}${extra.length?`<button type="button" class="fchip gmore" data-more="1" aria-expanded="${!!MORE[c.sp]}">${MORE[c.sp]?'Less':'More'}</button>`:''}</div>${sl}</div>`;
  const set=(id,lo,hi)=>{const[a,b]=full(c,id);if(lo<=a&&hi>=b)delete c.flt[id];else c.flt[id]=[lo,hi]};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.sp){X.spl=b.dataset.sp;c.redraw();filters(c);return}
    if(b.dataset.more){MORE[c.sp]=!MORE[c.sp];if(!MORE[c.sp]&&extra.includes(c.fm())){c.setFm(null);c.redraw()}filters(c);return}
    if(b.dataset.f){c.setFm(c.fm()===b.dataset.f?null:b.dataset.f);c.redraw();filters(c);return}
    if(b.dataset.q){const[lo,hi]=b.dataset.q.split(',').map(Number),id=c.fm();if(b.classList.contains('on'))delete c.flt[id];else set(id,lo,hi);c.redraw();filters(c)}};
  const s=el.querySelector('.gsl');if(!s)return;const id=s.dataset.s,d=c.def(id),lo=s.querySelector('.lo'),hi=s.querySelector('.hi'),fill=s.querySelector('.fill'),lab=s.querySelector('.mu'),a=+lo.min,b=+lo.max;
  const paint=()=>{const l=Math.min(+lo.value,+hi.value),h=Math.max(+lo.value,+hi.value);fill.style.left=((l-a)/(b-a||1)*100)+'%';fill.style.width=((h-l)/(b-a||1)*100)+'%';lab.textContent=rng(d,[l,h]);return[l,h]};
  paint();const upd=()=>{const[l,h]=paint();set(id,l,h);const ch=el.querySelector(`[data-f="${id}"]`);if(ch)ch.classList.toggle('on',!!c.flt[id]);s.querySelectorAll('[data-q]').forEach(x=>x.classList.toggle('on',x.dataset.q===l+','+h));c.redraw();pills(c)};
  lo.oninput=upd;hi.oninput=upd}
/* what proChart needs to draw the open filter as a row of numbers under the bars */
function overlay(c,L){const id=c.fm();if(!id||!L.length)return{};const d=c.def(id),mv=L.map(l=>c.val(id,l));
  return{mv,mvo:{l:d.l,rk:!!d.rk,lo:d.rk?1:Math.min(...mv),hi:d.rk?d.mx:Math.max(...mv),now:d.rk?d.now:null}}}
return{stats,ranges,filters,pass,overlay,live,tone}})();
