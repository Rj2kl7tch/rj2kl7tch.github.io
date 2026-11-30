/* Every player name on every page opens that player's graph */
(function(){
let MAP=null;
function build(){const m=new Map(),add=(sp,arr)=>(arr||[]).forEach(P=>{if(!P||!P.n)return;const k=P.n.trim();(m.get(k)||m.set(k,[]).get(k)).push({sp,id:P.t+'|'+P.n,pos:P.pos})});
  try{add('nba',window.NBAD&&window.NBAD.players)}catch(e){}try{add('nfl',window.NFLH&&window.NFLH.ND.players)}catch(e){}try{add('nhl',window.NHLH&&window.NHLH.HD.players)}catch(e){}return m}
const dm=(e,sp)=>sp==='nba'?'pts':sp==='nfl'?(e.pos==='QB'?'py':e.pos==='RB'?'ry':'rcy'):(window.NHLH&&window.NHLH.MK[0])||'sog';
const cur=()=>{const s=document.getElementById('sportsel');return s?s.value:'nba'};
function pick(name,pref){const L=MAP.get(name);if(!L)return null;return L.find(e=>e.sp===pref)||L[0]}
function scan(){if(!MAP)MAP=build();if(!MAP.size)return;const sp=cur();
  document.querySelectorAll('main.page:not([hidden]) :is(b,strong,.nm,span,td,div,h3,h4)').forEach(el=>{if(el.dataset.pl!==undefined||el.closest('button,a,label,input,[data-tool],[data-pl],.ph,select,option,.dh'))return;
    if(el.children.length>3)return;let t=el.firstChild&&el.firstChild.nodeType===3?el.firstChild.nodeValue:el.children.length===0?el.textContent:'';t=(t||'').trim().replace(/\s+[▾⌄]$/,'');if(t.length<5||t.length>60)return;
    let e=pick(t,el.dataset.plsp||(el.closest('[data-plsp]')||{dataset:{}}).dataset.plsp||sp);if(!e&&t.length<60){const w=t.split(/\s+/);for(let n=Math.min(4,w.length-1);n>=2&&!e;n--)e=pick(w.slice(0,n).join(' '),el.dataset.plsp||sp)}if(!e)return;el.dataset.pl=e.id;el.dataset.ps=e.sp;el.classList.add('plink')})}
let tm=null;const sched=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{scan()}catch(e){}},200)};
new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});addEventListener('hashchange',sched);
document.addEventListener('click',e=>{const el=e.target.closest('[data-pl]');if(!el||e.target.closest('button,a,label,input'))return;
  const id=el.dataset.pl,sp=el.dataset.ps,L=(MAP&&MAP.get(id.split('|')[1]))||[],ent=L.find(x=>x.id===id)||{pos:''};
  let m=(el.dataset.plm||"")||(el.closest('[data-plm]')||{dataset:{}}).dataset.plm||dm(ent,sp);
  e.preventDefault();e.stopPropagation();if(window.XT&&window.XT.openPlayer)window.XT.openPlayer(sp,id,m)},true);
sched();
})();
