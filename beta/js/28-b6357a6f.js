/* Results + tracker for Prop of the Day and Tonight's 3 to Watch (all sports) */
(function(){
const $=id=>document.getElementById(id);
const RESET='2026-11-23',BASE={pod:{w:3,l:0}}; /* start-of-record baselines RJ set on Nov 23 */ /* records restart 0-0 on this date */
let H=[];try{H=JSON.parse($('pickhist').textContent).filter(x=>x.d>=RESET)}catch(e){}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
const rec=L=>{const w=L.filter(x=>x.res==='W').length,l=L.filter(x=>x.res==='L').length;return{w,l,pct:w+l?Math.round(w/(w+l)*100):null}};
const fmt=v=>v==null?'':(Math.round(v*10)/10).toString();
function card(x){
  const cls=x.res==='W'?'tkw':x.res==='L'?'tkl':x.res==='P'||x.res==='V'?'tkp':'tkn';
  const tag=x.res==='W'?'<span class="tkb">✓ CASH</span>':x.res==='L'?'<span class="tkb">✗ MISSED</span>':x.res==='P'?'<span class="tkb">PUSH</span>':x.res==='V'?'<span class="tkb">DID NOT PLAY</span>':'<span class="tkb">GAME NOT FINAL</span>';
  return `<div class="tkc ${cls}"><div class="tkt"><span class="tks">${SPN[x.sp]}${x.kind==='three'?' · #'+(x.rank+1):''} · ${esc(x.d.slice(5))}</span>${tag}</div>
  <div class="tkn1" data-plm="${esc(x.m)}">${esc(x.name)} <span class="${x.side==='Over'?'tko':'tku'}">${x.side} ${x.line}</span> ${esc(x.lab)}</div>
  <div class="tks2">${esc(x.team)} ${x.home?'vs':'@'} ${esc(x.opp)}${x.act!=null?' · finished with <b>'+fmt(x.act)+'</b>':''}</div></div>`}
function stat(L){const r=rec(L);return `<b>${r.w}-${r.l}</b><span>${r.pct==null?'–':r.pct+'%'}</span>`}
function streak(L){const f=L.filter(x=>x.res==='W'||x.res==='L').sort((a,b)=>b.d.localeCompare(a.d)||a.rank-b.rank);if(!f.length)return '–';const k=f[0].res;let n=0;for(const x of f){if(x.res===k)n++;else break}return (k==='W'?'W':'L')+n}
function render(kind,boxId){const box=$(boxId);if(!box)return;
  const cur=($('sportsel')||{}).value||'nba';
  const sortf=(a,b)=>b.d.localeCompare(a.d)||a.rank-b.rank;
  const mine=H.filter(x=>x.kind===kind&&x.sp===cur).sort(sortf);
  const uniq=L=>{const s=new Set();return L.filter(x=>{const k=[x.d,x.name,x.m,x.side,x.line].join('|');if(s.has(k))return false;s.add(k);return true})};
  const trk=sp=>{const R=H.filter(x=>x.sp===sp),P=R.filter(x=>x.kind==='pod'),T=R.filter(x=>x.kind==='three'),M=kind==='pod'?P:T;
    return `<div class="tkcard tkcur"><div class="tkcap"><b>${SPN[sp]} · ${kind==='pod'?'Prop of the Day':"Tonight's 3"}</b><span>streak ${streak(M)} · its own record</span></div>
    <div class="tkrow"><div><span>Record</span>${stat(M)}</div><div><span>Graded</span><b>${M.filter(x=>x.res==='W'||x.res==='L').length}</b></div><div><span>Pending</span><b>${M.filter(x=>!x.res).length}</b></div></div></div>`};
  const order=[cur,...['nba','nfl','nhl'].filter(s=>s!==cur)];
  const all=H.filter(x=>x.kind==='pod'),ar=rec(all),bw=BASE.pod.w+ar.w,bl=BASE.pod.l+ar.l;
  const ovr=kind==='pod'?`<div class="tkcard tkcur"><div class="tkcap"><b>Prop of the Day · all sports</b><span>its own record</span></div><div class="tkrow"><div><span>Record</span><b>${bw}-${bl}</b><span>${bw+bl?Math.round(bw/(bw+bl)*100)+'%':'–'}</span></div><div><span>Started at</span><b>${BASE.pod.w}-${BASE.pod.l}</b></div><div><span>Since then</span><b>${ar.w}-${ar.l}</b></div></div></div>`:'';
  box.innerHTML=ovr+`<h2 class="tkh">${SPN[cur]} results</h2>${mine.length?`<div class="tkl">${mine.slice(0,12).map(card).join('')}</div>`:'<div class="empty">Results show up here after the games are final. Cash = green with a check, missed = red with an X.</div>'}
  <h2 class="tkh">${SPN[cur]} tracker</h2>${trk(cur)}`}
const run=()=>{if(location.hash==='#pod')render('pod','podtrk');if(location.hash==='#three')render('three','thtrk')};
addEventListener('hashchange',run);run();const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(run,0));
})();
