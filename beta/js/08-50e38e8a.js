/* NFL anytime-touchdown predictor */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let T=null;const ST={g:'all',pos:'all',n:40};
const odds=v=>v>0?'+'+v:String(v);
const POSN={RB:'RBs',WR:'WRs',TE:'TEs',QB:'QBs'};
function when(r){try{const d=new Date(r.day+'T'+(r.time||'13:00')+':00');return d.toLocaleDateString('en-US',{weekday:'short'})+' '+(r.time?((+r.time.slice(0,2)%12)||12)+':'+r.time.slice(3)+(+r.time.slice(0,2)>=12?' PM':' AM'):'')}catch(e){return r.day}}
function tier(p){return p>=.5?'Strong':p>=.35?'Good':p>=.2?'Live':'Long shot'}
function card(r){const pct=Math.round(r.p*100),soft=r.opprk>=23,tough=r.opprk<=10;
  return `<article class="pc tdc"><div class="tdh"><div class="tdl"><div class="nm">${esc(r.n)}</div><div class="mu">${esc(r.t)} · ${esc(r.pos)} · ${r.home?'vs':'@'} ${esc(r.opp)} · ${esc(when(r))}</div></div>
  <div class="tdp"><b>${pct}%</b><span>fair ${odds(r.fair)}</span></div></div>
  <div class="tdbar" role="img" aria-label="${pct}% chance to score"><i style="width:${Math.min(100,pct)}%"></i></div>
  <div class="tdgrid">
   <div><span>Red zone looks / g</span><b>${r.rz.toFixed(1)}</b><small>${r.rzt.toFixed(1)} tgt · ${r.rzc.toFixed(1)} car</small></div>
   <div><span>Inside the 10 / g</span><b>${r.i10.toFixed(1)}</b><small>${r.g5.toFixed(1)} inside the 5</small></div>
   <div><span>TDs this year</span><b>${r.tds}</b><small>in ${r.gp} games</small></div>
   <div><span>${esc(r.opp)} allows to ${POSN[r.pos]||r.pos}</span><b class="${soft?'u':tough?'d':''}">${r.oppa.toFixed(2)} / g</b><small>rank #${r.opprk} of 32 (32 = most)</small></div>
   <div><span>${esc(r.t)} implied pts</span><b>${r.imp?r.imp.toFixed(1):'—'}</b><small>total ${r.total??'—'}</small></div>
   <div><span>Read</span><b>${tier(r.p)}</b><small>${soft?'soft TD defense':tough?'tough TD defense':'average TD defense'}</small></div>
  </div><button type="button" class="btn alt bsave" data-savebet="${esc(JSON.stringify(saveObj(r)))}">Save this TD bet</button></article>`}
function saveObj(r){
  return{sp:'nfl',type:'td',player:r.n,tm:r.t,tdk:'Anytime TD',ga:r.home?r.opp:r.t,gh:r.home?r.t:r.opp,odds:'',note:`Model: ${Math.round(r.p*100)}%, fair ${odds(r.fair)}. Enter your book's odds; anything better than ${odds(r.fair)} is value.`}}
function view(){const o=$('tdout');if(!o)return;if(!T){try{T=JSON.parse($('tddata').textContent)}catch(e){T={rows:[]}}}
  const R=T.rows||[];if(!R.length){o.innerHTML='<div class="empty">No NFL games left this week.</div>';return}
  const games=[...new Map(R.map(r=>{const k=[r.t,r.opp].sort().join('-');return[k,{k,lab:(r.home?r.opp+' @ '+r.t:r.t+' @ '+r.opp),day:r.day,time:r.time||''}]})).values()].sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time));
  let L=R.filter(r=>(ST.g==='all'||[r.t,r.opp].sort().join('-')===ST.g)&&(ST.pos==='all'||r.pos===ST.pos));
  const bt=T.bt||{},cal=(bt.cal||[]).map(c=>`<tr><td>${Math.round(c.lo*100)}–${Math.round(c.hi*100)}%</td><td>${c.n}</td><td>${Math.round(c.pred*100)}%</td><td><b>${Math.round(c.act*100)}%</b></td></tr>`).join('');
  o.innerHTML=`<div class="tdf"><label class="mu" for="tdg">Game</label><select id="tdg" class="sel"><option value="all">All games (${games.length})</option>${games.map(g=>`<option value="${esc(g.k)}"${ST.g===g.k?' selected':''}>${esc(g.lab)}</option>`).join('')}</select></div>
  <div class="segs" role="group" aria-label="Position">${['all','RB','WR','TE','QB'].map(p=>`<button type="button" class="seg${ST.pos===p?' on':''}" data-tdp="${p}" aria-pressed="${ST.pos===p}">${p==='all'?'All':p}</button>`).join('')}</div>
  <p class="mu">Week ${T.week} · ${L.length} players · data through Week ${T.thru}</p>
  ${L.slice(0,ST.n).map(card).join('')||'<div class="empty">Nobody in this filter.</div>'}
  ${L.length>ST.n?`<button type="button" class="btn alt" id="tdmore">Show more</button>`:''}
  <section class="pc tdhow"><h3>How the chance is built</h3>
  <ol><li><b>Looks near the goal line.</b> His targets and carries per game over his last 6 games, split into inside the 5, inside the 10, the rest of the red zone and the open field, each multiplied by how often that kind of look turns into a TD league-wide this season.</li>
  <li><b>His own scoring rate</b> is blended in at 25%. Players with few games are pulled toward the average for their position.</li>
  <li><b>The defense.</b> TDs the opponent has given up to his position per game vs league average (counted halfway, so one weird game doesn't swing it).</li>
  <li><b>The game script.</b> His team's implied points from the spread and total. More expected points, more TD chances.</li></ol>
  <h3>Backtest (weeks ${esc(bt.weeks||'')})</h3><p class="mu">Every week was predicted using only the games before it: ${bt.n||0} player-games.</p>
  <div class="tblw"><table class="tdt"><thead><tr><th>Chance</th><th>Players</th><th>Predicted</th><th>Scored</th></tr></thead><tbody>${cal}</tbody></table></div>
  <p class="mu">Each week's top 10 scored ${Math.round((bt.top10||0)*100)}% of the time (${bt.top10n||0} picks). Accuracy score ${bt.brier} vs ${bt.base} for guessing the average for everyone (lower is better). Fair odds are what the chance is worth with no vig; it isn't a sportsbook line. Research only, 21+.</p></section>`;
  const sel=$('tdg');if(sel)sel.onchange=()=>{ST.g=sel.value;ST.n=40;view()};
  const m=$('tdmore');if(m)m.onclick=()=>{ST.n+=40;view()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tdp]');if(!b)return;ST.pos=b.dataset.tdp;ST.n=40;view()});
const run=()=>{if(location.hash==='#td')try{view()}catch(e){console.error(e)}};addEventListener('hashchange',run);run();
})();
