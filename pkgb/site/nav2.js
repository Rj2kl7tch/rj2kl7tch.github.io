/* RJ2KLTCH Sports Research navigation (beta): 8 sections. Phones: bottom bar (Home, Live, Props, Games, More) + a More sheet.
   Desktop (900px+): one top bar with every section. Each section has sub-tabs at the top of its pages. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sp=()=>($('sportsel')||{}).value||'nba';
const HOMEP={nba:'home',nfl:'nhome',nhl:'nhhome'};
const G={
 home:{l:'Home',nba:[['home','Today'],['brief','Briefing'],['alerts','Alerts'],['three',"Tonight's 3"],['topplays','Top Plays'],['pod','Prop of the Day']],
       nfl:[['nhome','Today'],['brief','Briefing'],['alerts','Alerts'],['three',"Tonight's 3"],['topplays','Top Plays'],['pod','Prop of the Day']],
       nhl:[['nhhome','Today'],['brief','Briefing'],['alerts','Alerts'],['three',"Tonight's 3"],['topplays','Top Plays'],['pod','Prop of the Day']]},
 live:{l:'Live',nba:[['live','Live games'],['moves','Line moves']],nfl:[['live','Live games'],['moves','Line moves']],nhl:[['live','Live games'],['moves','Line moves']]},
 props:{l:'Props',nba:[['props','All props'],['ptable','Props table'],['check','My 5 steps'],['roi','Best ROI'],['ev','+EV props'],['finder','Filter'],['streaks','Streaks'],['trends','Trending'],['fb','1st Basket'],['lines','Paste lines']],
        nfl:[['nprops','All props'],['ptable','Props table'],['check','My 5 steps'],['roi','Best ROI'],['ev','+EV props'],['td','TD Finder'],['finder','Filter'],['streaks','Streaks'],['ntrend','Trending'],['lines','Paste lines']],
        nhl:[['nhprops','All props'],['ptable','Props table'],['check','My 5 steps'],['nhroi','Best ROI'],['ev','+EV props'],['finder','Filter'],['streaks','Streaks'],['lines','Paste lines']]},
 games:{l:'Games',nba:[['matchups','Matchups'],['h2h','Side by side'],['slate','Slate'],['pace','Pace & totals'],['sim','Simulator']],
        nfl:[['nmatch','Matchups'],['h2h','Side by side'],['nsim','Simulator'],['ndeep','Deep data'],['nblitz','Blitz']],
        nhl:[['nhmatch','Matchups'],['h2h','Side by side'],['pace','Pace & totals'],['nhsim','Simulator']]},
 players:{l:'Players',nba:[['player','Profile'],['injimp','Injury impact'],['milestones','Milestones'],['teammate','Teammate out'],['role','Minutes & usage'],['compare','Compare'],['psplit','Splits']],
          nfl:[['player','Profile'],['injimp','Injury impact'],['milestones','Milestones'],['teammate','Teammate out'],['compare','Compare']],
          nhl:[['player','Profile'],['injimp','Injury impact'],['milestones','Milestones'],['teammate','Teammate out'],['role','Minutes & usage'],['compare','Compare']]},
 research:{l:'Research',nba:[['dvp','Defense vs pos'],['corr','Correlated'],['builder','Parlay ideas'],['evcalc','EV calculator'],['cards','Cards & videos']],
           nfl:[['dvp','Defense vs pos'],['corr','Correlated'],['builder','Parlay ideas'],['evcalc','EV calculator'],['cards','Cards & videos']],
           nhl:[['dvp','Defense vs pos'],['corr','Correlated'],['builder','Parlay ideas'],['evcalc','EV calculator'],['cards','Cards & videos']]},
 watch:{l:'Watchlist',nba:[['watch','Watchlist']],nfl:[['watch','Watchlist']],nhl:[['watch','Watchlist']]},
 board:{l:'Leaderboard',nba:[['board','Leaderboard']],nfl:[['board','Leaderboard']],nhl:[['board','Leaderboard']]},
 parlay:{l:'My Parlay',nba:[['parlay','My Parlay']],nfl:[['parlay','My Parlay']],nhl:[['parlay','My Parlay']]},
 bets:{l:'My Bets',nba:[['plays','My Bets'],['record','My Record'],['backtest','Pick tracker']],nfl:[['plays','My Bets'],['record','My Record'],['backtest','Pick tracker']],nhl:[['plays','My Bets'],['record','My Record'],['backtest','Pick tracker']]}};
const ORDER=['home','live','props','games','players','research','watch','board','parlay','bets'],BOTTOM=['home','live','props','games'];
const MORE_DESC={players:'Milestones, teammate-out boosts, minutes, compare',research:'Defense vs position, correlations, parlay ideas, EV calculator, cards',watch:'Players you starred, with tonight\'s props and injury news',board:'Your record, the pick tracker and the most consistent props',parlay:'Your saved legs, payout and hit chance',bets:'Your bets, record and the pick tracker'};
const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',live:'<circle cx="12" cy="12" r="3"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7"/>',
 props:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',games:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M3 12h18"/>',watch:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',board:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',players:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 research:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',parlay:'<path d="M6 3h12v18l-6-4-6 4z"/>',bets:'<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
 more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
function groupOf(p,s){for(const g of ORDER){if((G[g][s]||[]).some(x=>x[0]===p))return g}return null}
const last={};try{Object.assign(last,JSON.parse(localStorage.getItem('navlast')||'{}'))}catch(e){}
function goGroup(g){const s=sp(),L=G[g][s]||[];if(!L.length)return;const k=last[s+'|'+g];location.hash=(k&&L.some(x=>x[0]===k))?k:L[0][0];closeMore()}
/* bars */
const bn=document.createElement('nav');bn.id='rjbar';bn.className='rjbar';bn.setAttribute('aria-label','Sections');
bn.innerHTML=`<div class="in">${BOTTOM.map(g=>`<button type="button" data-g="${g}">${svg(g)}<span>${G[g].l}</span></button>`).join('')}<button type="button" data-g="more" aria-haspopup="dialog">${svg('more')}<span>More</span></button></div>`;
const tn=document.createElement('nav');tn.id='rjtop';tn.className='rjtop';tn.setAttribute('aria-label','Sections');
tn.innerHTML=ORDER.map(g=>`<button type="button" data-g="${g}">${G[g].l}</button>`).join('');
const sh=document.createElement('div');sh.id='rjmore';sh.className='rjmore';sh.hidden=true;sh.setAttribute('role','dialog');sh.setAttribute('aria-label','More sections');
sh.innerHTML=`<div class="rjm-scrim" data-close></div><div class="rjm-sheet"><div class="rjm-h"><b>More</b><button type="button" class="rjm-x" data-close aria-label="Close">✕</button></div>
 ${['players','research','watch','board','parlay','bets'].map(g=>`<button type="button" class="rjm-i" data-g="${g}">${svg(g)}<span><b>${G[g].l}${g==='bets'?' / Record':''}</b><small>${MORE_DESC[g]}</small></span></button>`).join('')}
 <button type="button" class="rjm-i" data-go2="settings">${svg('more')}<span><b>Settings</b><small>Theme, data and app info</small></span></button></div>`;
document.body.appendChild(bn);document.body.appendChild(sh);
const top=document.querySelector('.top');if(top)top.after(tn);else document.body.prepend(tn);
function openMore(){sh.hidden=false;requestAnimationFrame(()=>sh.classList.add('open'));const b=sh.querySelector('.rjm-i');if(b)b.focus()}
function closeMore(){if(sh.hidden)return;sh.classList.remove('open');setTimeout(()=>{sh.hidden=true},180)}
document.addEventListener('click',e=>{const c=e.target.closest('[data-close]');if(c&&sh.contains(c)){closeMore();return}
  const g=e.target.closest('[data-g]');if(g&&(bn.contains(g)||tn.contains(g)||sh.contains(g))){if(g.dataset.g==='more')openMore();else goGroup(g.dataset.g);return}
  const b=e.target.closest('[data-go2]');if(b){closeMore();location.hash=b.dataset.go2}});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMore()});
/* record + play of the day on Home */
function potd(){let T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}if(!T.length)return'';
  const dec=o=>{o=parseInt(String(o).replace(/[^\d+-]/g,''),10);if(!isFinite(o)||Math.abs(o)<100)o=-110;return o>0?1+o/100:1+100/-o};
  let w=0,l=0,pr=0;T.forEach(x=>{if(x.res==='W'){w++;pr+=10*(dec(x.odds)-1)}else if(x.res==='L'){l++;pr-=10}});
  const lst=T[T.length-1],r=lst.res==='W'?['WIN','g']:lst.res==='L'?['LOSS','r']:['TONIGHT','y'];
  return `<button type="button" class="pc potd" data-go2="topplays"><div class="potdl"><span class="k">Play of the day · ${esc(lst.date||'')}</span><b>${esc(lst.player)} ${esc(lst.side)} ${esc(lst.line)} ${esc(lst.mkt)}</b><small>${esc(lst.time||'')}</small></div>
   <div class="potdr"><span class="pbad ${r[1]}">${r[0]}</span><span class="rec">${w}-${l} · ${pr>=0?'+':'−'}$${Math.abs(pr).toFixed(2)}</span></div></button>`}
function paint(){const h=(location.hash||'#').slice(1),s=sp(),g=groupOf(h,s);
  if(g){last[s+'|'+g]=h;try{localStorage.setItem('navlast',JSON.stringify(last))}catch(e){}}
  const mark=(root)=>root.querySelectorAll('[data-g]').forEach(b=>{const on=b.dataset.g===g||(b.dataset.g==='more'&&g&&!BOTTOM.includes(g));b.classList.toggle('on',on);if(b.closest('#rjmore'))return;b.setAttribute('aria-current',on?'page':'false')});
  mark(bn);mark(tn);mark(sh);
  if(!g)return;const pg=$('pg-'+h);if(!pg)return;
  let sn=pg.querySelector(':scope > .subnav');if(!sn){sn=document.createElement('div');sn.className='subnav';sn.setAttribute('role','tablist');pg.prepend(sn)}
  const L=G[g][s];sn.hidden=L.length<2;
  sn.innerHTML=L.map(([p,l])=>`<button type="button" class="snb${p===h?' on':''}" data-go2="${p}" role="tab" aria-selected="${p===h}">${esc(l)}</button>`).join('');
  const on=sn.querySelector('.on');if(on)try{on.scrollIntoView({block:'nearest',inline:'center'})}catch(e){}
  if(h===HOMEP[s]){let c=pg.querySelector(':scope > .potdw');if(!c){c=document.createElement('div');c.className='potdw';sn.after(c)}c.innerHTML=potd()}}
addEventListener('hashchange',()=>setTimeout(paint,0));
const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(paint,30));
setTimeout(paint,0);
window.NAV2={G,goGroup,groupOf};
})();
