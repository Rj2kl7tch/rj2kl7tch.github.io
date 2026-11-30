/* Global search (beta): players in all three sports, teams playing today, and every page/tool. Opens on the 🔍 button or "/" key. */
(function(){
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nrm=s=>String(s||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();
let IDX=null;
function build(){const R=[];
  try{(window.NBAD.players||[]).forEach(P=>R.push({k:'p',sp:'nba',n:P.n,sub:`NBA · ${P.t}${P.pos?' · '+P.pos:''}`,id:P.t+'|'+P.n,m:'pts'}))}catch(e){}
  try{(window.NFLH.ND.players||[]).forEach(P=>R.push({k:'p',sp:'nfl',n:P.n,sub:`NFL · ${P.t} · ${P.pos||''}`,id:P.t+'|'+P.n,m:P.pos==='QB'?'py':P.pos==='RB'?'ry':'rcy'}))}catch(e){}
  try{(window.NHLH.HD.players||[]).forEach(P=>R.push({k:'p',sp:'nhl',n:P.n,sub:`NHL · ${P.t} · ${P.pos||''}`,id:P.t+'|'+P.n,m:'sog'}))}catch(e){}
  const tm=new Set();try{(window.NBAD.games||[]).forEach(g=>{tm.add('nba|'+g.away);tm.add('nba|'+g.home)})}catch(e){}
  try{(window.NFLH.ND.games||[]).forEach(g=>{tm.add('nfl|'+g.away);tm.add('nfl|'+g.home)})}catch(e){}
  try{(window.NHLH.HD.games||[]).forEach(g=>{tm.add('nhl|'+g.away);tm.add('nhl|'+g.home)})}catch(e){}
  tm.forEach(x=>{const[s,t]=x.split('|');if(t)R.push({k:'t',sp:s,n:t,sub:`${s.toUpperCase()} team · plays today · open matchups`})});
  const G=(window.NAV2||{}).G||{};Object.entries(G).forEach(([g,v])=>['nba','nfl','nhl'].forEach(s=>(v[s]||[]).forEach(([p,l])=>R.push({k:'g',sp:s,n:l,sub:`${v.l} · ${s.toUpperCase()}`,p}))));
  const seen=new Set();IDX=R.filter(r=>{const k=r.k+r.sp+r.n+(r.p||'');if(seen.has(k))return false;seen.add(k);return true}).map(r=>Object.assign(r,{q:nrm(r.n)}));return IDX}
function find(q){q=nrm(q).trim();if(!q)return[];const I=IDX||build(),w=q.split(/\s+/);
  return I.map(r=>{let s=0;if(r.q===q)s=100;else if(r.q.startsWith(q))s=80;else if(w.every(x=>r.q.includes(x)))s=60;else if(r.q.split(/\s+/).some(x=>x.startsWith(w[0])))s=40;if(!s)return null;if(r.k==='p')s+=5;return[s,r]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,25).map(x=>x[1])}
function open(r){close();if(r.k==='p'){if(window.PROFILE){const cur=(document.getElementById('sportsel')||{}).value;if(cur!==r.sp){window.NBAH.setSport(r.sp);setTimeout(()=>PROFILE.open(r.sp,r.id),60)}else PROFILE.open(r.sp,r.id);return}window.NFLH.openLeg({sp:r.sp,id:r.id,m:r.m});return}
  window.NBAH.setSport(r.sp);setTimeout(()=>{if(r.k==='t')location.hash=({nba:'matchups',nfl:'nmatch',nhl:'nhmatch'})[r.sp];else location.hash=r.p},30)}
const ov=document.createElement('div');ov.id='rjsearch';ov.className='rjsearch';ov.hidden=true;ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Search');
ov.innerHTML=`<div class="rjs-box"><div class="rjs-in"><input id="rjsq" type="search" placeholder="Search players, teams, tools…" autocomplete="off" aria-label="Search"><button type="button" class="rjs-x" aria-label="Close search">✕</button></div><div id="rjsr" class="rjs-r" role="listbox"></div></div>`;
document.body.appendChild(ov);
let cur=[];
function draw(){const q=$('rjsq').value;cur=find(q);const B={p:'Player',t:'Team',g:'Tool'};
  $('rjsr').innerHTML=q.trim()?(cur.map((r,i)=>`<button type="button" class="rjs-i" data-i="${i}" role="option"><span class="rjs-t ${r.k}">${B[r.k]}</span><span><b>${esc(r.n)}</b><small>${esc(r.sub)}</small></span></button>`).join('')||'<div class="mu" style="padding:14px">No matches. Try a last name or a team code like BOS.</div>'):'<div class="mu" style="padding:14px">Type a player (e.g. “Gilgeous”), a team (e.g. “TOR”) or a tool (e.g. “line moves”).</div>'}
function show(){IDX=null;ov.hidden=false;$('rjsq').value='';draw();setTimeout(()=>$('rjsq').focus(),20)}
function close(){ov.hidden=true}
$('rjsq').addEventListener('input',draw);
$('rjsq').addEventListener('keydown',e=>{if(e.key==='Enter'&&cur[0]){e.preventDefault();open(cur[0])}});
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.rjs-x')){close();return}const b=e.target.closest('[data-i]');if(b)open(cur[+b.dataset.i])});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)close();if(e.key==='/'&&ov.hidden&&!/input|textarea|select/i.test((document.activeElement||{}).tagName||'')){e.preventDefault();show()}});
const tr=document.querySelector('.top .tr')||document.querySelector('.top');const sb=document.createElement('button');sb.type='button';sb.className='rjs-btn';sb.setAttribute('aria-label','Search');
sb.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';sb.onclick=show;
const gear=tr&&tr.querySelector('[data-go="settings"],#gearbtn,.gear');if(gear)gear.before(sb);else if(tr)tr.prepend(sb);
window.RJSEARCH={show,find};
})();
