/* Backtest page: how the simulator's probabilities held up on past games, plus the live pick record */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let B=null;try{B=JSON.parse($('btdata').textContent)}catch(e){}
const ST={sp:'all'},SPN={all:'All sports',nba:'NBA',nfl:'NFL',nhl:'NHL'},MK={pts:'Points',reb:'Rebounds',ast:'Assists',tpm:'3-pointers',py:'Pass yds',ry:'Rush yds',rcy:'Rec yds',rec:'Receptions',sog:'Shots',pra:'PRA'};
const tbl=(head,rows)=>`<div class="tw"><table style="min-width:0"><thead><tr>${head.map((h,i)=>`<th${i?'':' style="text-align:left"'}>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const gap=(p,r)=>{const d=r-p;return`<span class="oc ${Math.abs(d)<=3?'g':d<0?'r':'y'}">${d>=0?'+':''}${d.toFixed(0)}</span>`};
function view(){const o=$('btout');if(!o||!B)return;let H=[];try{H=JSON.parse($('pickhist').textContent)}catch(e){}
  const S=ST.sp==='all'?{all:B.all,buckets:B.all_b,top:B.top,mk:{},over:null,under:null}:B.sp[ST.sp];
  if(ST.sp==='all'){const mk={};Object.entries(B.sp).forEach(([sp,s])=>Object.entries(s.mk).forEach(([m,x])=>mk[sp+':'+m]=x));S.mk=mk}
  const a=S.all,seg=Object.entries(SPN).map(([k,l])=>`<button type="button" class="seg${ST.sp===k?' on':''}" data-bt="${k}">${l}</button>`).join('');
  const bk=(S.buckets||[]).map(b=>`<tr><td style="text-align:left"><b>${b.lo}-${b.hi>=100?100:b.hi}%</b><small> ${b.n.toLocaleString()} picks</small></td><td>${b.p.toFixed(0)}%</td><td><b>${b.r.toFixed(0)}%</b></td><td>${gap(b.p,b.r)}</td></tr>`);
  const mk=Object.entries(S.mk||{}).sort((x,y)=>y[1].n-x[1].n).map(([m,x])=>`<tr><td style="text-align:left"><b>${esc(m.includes(':')?SPN[m.split(':')[0]]+' '+(MK[m.split(':')[1]]||m):(MK[m]||m))}</b><small> ${x.n.toLocaleString()}</small></td><td>${x.p.toFixed(0)}%</td><td><b>${x.r.toFixed(0)}%</b></td><td>${gap(x.p,x.r)}</td></tr>`);
  const t=S.top;
  const RESET='2026-11-23';let TP=[];try{TP=JSON.parse($('topdata').textContent)}catch(e){}
  const mp={'receiving yards':'rcy','receptions':'rec','passing yards':'py','rushing yards':'ry','points':'pts','rebounds':'reb','assists':'ast','threes':'tpm'};
  const all=H.filter(x=>x.d>=RESET&&x.kind==='three').map(x=>({...x,src:'Top 3'}));
  TP.filter(p=>(p.res==='W'||p.res==='L'||p.res==='P')).forEach(p=>all.push({d:String(p.date),name:p.player,side:p.side,line:p.line,lab:p.mkt,res:p.res,sp:p.sp,m:mp[String(p.mkt).toLowerCase()]||p.mkt,src:'My Top Plays'}));
  const seen=new Set(),live=all.filter(x=>(x.res==='W'||x.res==='L'||x.res==='V')&&(k=>seen.has(k)?false:seen.add(k))([x.d,x.name,x.m,x.side,x.line].join('|'))),w=live.filter(x=>x.res==='W').length,l=live.filter(x=>x.res==='L').length,v=live.filter(x=>x.res==='V').length;
  const lrow=x=>`<tr><td style="text-align:left"><b>${esc(x.name)}</b><small> ${esc(x.d.slice(5))} · ${x.src}</small></td><td>${esc(x.side||'')} ${x.line==null?'':x.line} ${esc(x.lab||'')}</td><td><span class="oc ${x.res==='W'?'g':x.res==='L'?'r':'y'}">${x.res==='V'?'Void':x.res==='W'?'Hit':'Miss'}</span></td></tr>`;
  o.innerHTML=`<div class="segs" style="margin:8px 0">${seg}</div>
  <article class="pc"><div class="nm">${SPN[ST.sp]} · ${a.n.toLocaleString()} past picks tested</div>
  <div class="evgrid" style="grid-template-columns:repeat(3,1fr)"><div><span>Model said</span><b>${a.p.toFixed(0)}%</b></div><div><span>Actually hit</span><b>${a.r.toFixed(0)}%</b></div><div><span>Most confident 10%</span><b class="u">${t?t.r.toFixed(0)+'%':'-'}</b></div></div>
  <p class="mu" style="margin-top:8px">${a.r>=a.p-3?'The probabilities are close to what really happened overall.':'The model runs a bit confident here: it said '+a.p.toFixed(0)+'% on average and hit '+a.r.toFixed(0)+'%.'}${(()=>{const w=(S.buckets||[]).filter(b=>b.r<b.p-5).sort((x,y)=>(x.r-x.p)-(y.r-y.p))[0];return w?' Its '+w.lo+'%+ calls run hot: claimed '+w.p.toFixed(0)+'%, hit '+w.r.toFixed(0)+'%, so trim those in your head.':''})()} Its top-confidence tenth (about ${t?Math.round(t.p):'-'}% claimed) hit ${t?t.r.toFixed(0):'-'}%.</p></article>
  <article class="pc"><div class="nm">Calibration by confidence</div><div class="mu">When the model said 60-65%, how often did it hit? Green means within 3 points.</div>${tbl(['Model said','Avg claim','Hit','Gap'],bk)}</article>
  ${mk.length?`<article class="pc"><div class="nm">By stat</div>${tbl(['Stat','Avg claim','Hit','Gap'],mk)}</article>`:''}
  <article class="pc"><div class="nm">Live record · Tonight's 3 + My Top Plays combined</div>
  <div class="evgrid" style="grid-template-columns:repeat(3,1fr)"><div><span>Hit</span><b class="u">${w}</b></div><div><span>Miss</span><b class="d">${l}</b></div><div><span>Void</span><b>${v}</b></div></div>
  ${live.length?tbl(['Pick','Line','Result'],live.slice().sort((a,b)=>a.d<b.d?1:-1).slice(0,12).map(lrow)):'<div class="mu">No graded picks yet.</div>'}</article>
  <p class="note">How the test works: for every player-game this season, the simulator only used the games before it. The test line is the median of his last 10 games, a number the books also post, so about half of all picks should win by luck alone. The test is whether the higher-confidence picks win more often, and whether the model's percentages match reality. Hit rate is not profit: books price a line like this with juice, so check the +EV page for real prices. Games since the start of the 2026 season; future results can differ.</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('#pg-backtest [data-bt]');if(!b)return;ST.sp=b.dataset.bt;view()});
const run=()=>{if(location.hash==='#backtest')try{view()}catch(e){console.error(e)}};addEventListener('hashchange',run);run();
})();
