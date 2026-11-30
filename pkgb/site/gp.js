/* Spreads & totals tab on the NBA, NFL and NHL props pages */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PG={nba:['pg-props','phead'],nfl:['nwrap',null],nhl:['nhwrap',null]};
const ON={nba:false,nfl:false,nhl:false};
const f1=x=>(+x).toFixed(1),sl=v=>(v>0?'+':v<0?'':'')+v;
const half=x=>Math.floor(x)+.5;                      // totals land on .5
const r2=x=>{let v=Math.round(x*2)/2;if(Math.abs(v)<.5)v=x>=0?.5:-.5;return v};
function av(sp,t){try{return window.XT.av(sp,{t})}catch(e){return'background:var(--card2)'}}
const sv=o=>esc(JSON.stringify(o));
const fmtT=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(t));if(!m)return t;const h=+m[1];return((h%12)||12)+':'+m[2]+(h>=12?' PM':' AM')};
const BM='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
function rows(sp){let g=[];try{g=window.GROWS(sp)||[]}catch(e){}
  return g.map(r=>{const a=r.x.away,h=r.x.home,mm=r.hm-r.aw;let hl,tl,src='model',lean={};
    if(sp==='nfl'&&r.x.spread!=null){hl=-r.x.spread;src='line'}else if(sp==='nhl'){hl=mm>=0?-1.5:1.5}else hl=-r2(mm);
    if(sp==='nfl'&&r.x.total!=null)tl=r.x.total;else tl=half(r.tot);
    if(src==='line'){const edge=mm-(-hl);lean.sp=edge>=1.5?h:edge<=-1.5?a:'';const te=r.tot-tl;lean.t=te>=2?'Over':te<=-2?'Under':''}
    return{r,a,h,hl,al:-hl,tl,src,lean,mm,time:fmtT(r.time||r.x.time||r.x.tip||'')}})}
function card(sp,g){const fav=g.mm>=0?g.h:g.a,by=Math.abs(g.mm);
  const btn=(lab,o,on)=>`<button type="button" class="seg gpb${on?' on':''}" data-savebet="${sv(Object.assign({sp,ga:g.a,gh:g.h,odds:'-110'},o))}">${BM}<span>${lab}</span></button>`;
  return`<div class="leg gpc"><div class="legh"><span class="gpav"><span class="av" style="${av(sp,g.a)}">${esc(g.a)}</span><span class="av" style="${av(sp,g.h)}">${esc(g.h)}</span></span>
   <div class="who"><b>${esc(g.a)} @ ${esc(g.h)}</b><span>${esc(g.time)} · model ${esc(fav)} by ${f1(by)} · total ${f1(g.r.tot)}</span></div></div>
   <div class="gprow"><span class="gpl">Spread${g.src==='line'?'':' <i>model line</i>'}</span>${btn(`${g.a} ${sl(g.al)}`,{type:'spread',pick:'a',line:String(g.al),player:g.a,tm:g.a},g.lean.sp===g.a)}${btn(`${g.h} ${sl(g.hl)}`,{type:'spread',pick:'h',line:String(g.hl),player:g.h,tm:g.h},g.lean.sp===g.h)}</div>
   <div class="gprow"><span class="gpl">Total${g.src==='line'?'':' <i>model line</i>'}</span>${btn(`Over ${g.tl}`,{type:'total',side:'Over',line:String(g.tl),player:g.a+' @ '+g.h},g.lean.t==='Over')}${btn(`Under ${g.tl}`,{type:'total',side:'Under',line:String(g.tl),player:g.a+' @ '+g.h},g.lean.t==='Under')}</div>
   <button type="button" class="btn alt gpdet" data-gpd="${esc(g.a+'|'+g.h)}">Matchup data, ranks &amp; cover graph ›</button>
   ${g.lean.sp||g.lean.t?`<div class="mu gplean">Model leans ${[g.lean.sp?g.lean.sp+' '+sl(g.lean.sp===g.h?g.hl:g.al):'',g.lean.t?g.lean.t+' '+g.tl:''].filter(Boolean).join(' and ')} (highlighted).</div>`:''}</div>`}
function render(sp){const host=$(PG[sp][0]);if(!host)return;const out=host.querySelector('.gpout');if(!out)return;
  const L=rows(sp);if(DT.sp===sp&&DT.k){const g=L.find(x=>x.a+'|'+x.h===DT.k);if(g){out.innerHTML=detail(sp,g);wireD(sp,out,g);return}DT.k=null}
  out.innerHTML=(L.length?L.map(g=>card(sp,g)).join(''):'<div class="empty">No games on the slate right now.</div>')
   +`<p class="note">${sp==='nfl'?'NFL lines are the posted spread and total from the schedule.':'Lines are the model\'s projected margin and total'+(sp==='nhl'?' (puck line ±1.5)':'')+'.'} Tap any side to save it to My Bets, then change the line and odds to your book's. Model: each team's scoring and what the opponent allows${sp==='nba'?', with pace':''}.</p>`}
function set(sp,on){ON[sp]=on;const host=$(PG[sp][0]);if(!host)return;host.classList.toggle('gpon',on);
  host.querySelectorAll('[data-gpv]').forEach(b=>{const v=b.dataset.gpv==='g';b.classList.toggle('on',v===on);b.setAttribute('aria-pressed',v===on)});
  if(on)render(sp)}
function init(){for(const sp in PG){const[hid,after]=PG[sp],host=$(hid);if(!host||host.querySelector('.gptog'))continue;
  const tog=document.createElement('div');tog.className='segs gptog';tog.setAttribute('role','group');tog.setAttribute('aria-label','Bet type');
  tog.innerHTML=`<button type="button" class="seg on" data-gpv="p" aria-pressed="true">Player props</button><button type="button" class="seg" data-gpv="g" aria-pressed="false">Spreads &amp; totals</button>`;
  const out=document.createElement('div');out.className='gpout';
  const ref=after?$(after):host.querySelector('h1');ref.after(tog);tog.after(out);
  tog.onclick=e=>{const b=e.target.closest('[data-gpv]');if(b){DT.k=null;set(sp,b.dataset.gpv==='g')}};
  out.addEventListener('click',e=>{const b=e.target.closest('[data-gpd]');if(!b)return;DT.sp=sp;DT.k=b.dataset.gpd;DT.adj=0;render(sp);host.scrollIntoView({block:'start'})})}}

/* ---------- matchup detail: team stats, ranks and cover graphs ---------- */
const DT={sp:null,k:null,rng:10,split:'all',mk:'spread',adj:0};
let TD=null;const TDj=()=>{if(!TD){try{TD=JSON.parse($('teamdata').textContent)}catch(e){TD={}}}return TD};
const STATS={nba:[['Points','pf','pa',1],['Pace (poss.)','pace','pace',0],['3-pointers','tpm','otpm',1],['Rebounds','reb','oreb',1],['Assists','ast','oast',1],['Turnovers','tov','otov',-1],['Paint points','paint','opaint',1]],
 nfl:[['Points','pf','pa',1],['Total yards','yds','oyds',1],['Pass yards','pass','opass',1],['Rush yards','rush','orush',1],['Yards per play','ypp','oypp',1],['3rd down %','3d','o3d',1],['Turnovers','to','oto',-1]],
 nhl:[['Goals','pf','pa',1],['Shots on goal','sog','osog',1],['Power-play goals','ppg','oppg',1],['Hits','hits','ohits',1],['Blocked shots','blk','oblk',1]]};
function logs(sp,t,venue){const T=TDj()[sp];if(!T||!T.teams[t])return[];const C=T.cols;let L=T.teams[t].map(r=>{const o={};C.forEach((c,i)=>o[c]=r[i]);return o});
  if(venue!=null)L=L.filter(x=>x.h===venue);return DT.rng==='all'?L:L.slice(-DT.rng)}
const mean=(L,k)=>L.length?L.reduce((a,x)=>a+(+x[k]||0),0)/L.length:null;
function ranks(sp,k,hi){const T=TDj()[sp];if(!T)return{};const v=Object.keys(T.teams).map(t=>[t,mean(logs(sp,t,null),k)]).filter(x=>x[1]!=null);
  v.sort((a,b)=>hi?b[1]-a[1]:a[1]-b[1]);const r={};v.forEach(([t],i)=>r[t]=i+1);r._n=v.length;return r}
function fmtV(v,k){return v==null?'–':(k.includes('3d')?v.toFixed(1)+'%':k==='ypp'||k==='oypp'?v.toFixed(2):v.toFixed(1))}
function side(sp,off,def,offVen,defVen){/* off team with the ball vs def team */
  const Lo=logs(sp,off,offVen),Ld=logs(sp,def,defVen);
  return STATS[sp].map(([lab,ko,kd,dir])=>{const a=mean(Lo,ko),b=mean(Ld,kd);
    const ro=ranks(sp,ko,dir>=0),rd=ranks(sp,kd,dir<0);   // offense: 1 = best; defense: 1 = toughest
    const n=ro._n||30,soft=rd[def]>n-10,tough=rd[def]<=10,good=ro[off]<=10,bad=ro[off]>n-10;
    if(ko==='pace')return`<div class="gst"><span>${lab}</span><b>${fmtV(a,ko)} <i class="rk">#${ro[off]}</i></b><b>${fmtV(b,kd)} <i class="rk">#${ranks(sp,kd,true)[def]}</i></b></div>`;
    return`<div class="gst"><span>${lab}</span><b class="${dir===0?'':good?'u':bad?'d':''}">${fmtV(a,ko)} <i class="rk">#${ro[off]}</i></b><b class="${dir===0?'':soft?'u':tough?'d':''}">${fmtV(b,kd)} <i class="rk">#${rd[def]}</i></b></div>`}).join('')}
function chart(items,thr,lab){/* bars from 0, dashed line at the threshold; green = above the line */
  const W=360,H=230,pl=30,pr=8,pt=26,pb=48,n=Math.max(items.length,1),slot=(W-pl-pr)/n,bw=Math.min(slot*.72,34);
  const vs=items.map(x=>x.v).concat([thr,0]),lo=Math.min(...vs),hi=Math.max(...vs),pad=(hi-lo)*.12||1,mn=lo<0?lo-pad:0,mx=hi+pad,y=v=>pt+(H-pt-pb)*(1-(v-mn)/(mx-mn)),y0=y(0),yt=y(thr);
  let g=`<line x1="${pl}" x2="${W-pr}" y1="${y0}" y2="${y0}" stroke="var(--muted)" stroke-opacity=".5"/>`;
  items.forEach((x,i)=>{const cx=pl+slot*i+slot/2,yv=y(x.v),top=Math.min(yv,y0),h=Math.max(Math.abs(y0-yv),2),hit=x.v>thr,c=x.push?'var(--muted)':hit?'#22dd91':'#f05a45';
    g+=`<rect x="${(cx-bw/2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(6,bw/2).toFixed(1)}" fill="${c}"/>
    <text x="${cx.toFixed(1)}" y="${(x.v>=0?top-5:top+h+12).toFixed(1)}" text-anchor="middle" style="fill:${c};font-size:${slot<26?9:11}px;font-weight:900">${x.v>0&&lab==='m'?'+':''}${Number.isInteger(x.v)?x.v:x.v.toFixed(1)}</text>
    <text x="${cx.toFixed(1)}" y="${H-pb+16}" text-anchor="middle" style="fill:var(--muted);font-size:${slot<26?7.5:9.5}px;font-weight:700">${x.d}</text>
    <text x="${cx.toFixed(1)}" y="${H-pb+29}" text-anchor="middle" style="fill:var(--muted);font-size:${slot<26?7.5:9}px;font-weight:700">${x.h?'vs':'@'}</text>
    <text x="${cx.toFixed(1)}" y="${H-pb+41}" text-anchor="middle" style="fill:var(--fg);font-size:${slot<26?7.5:9.5}px;font-weight:900">${x.opp}</text>`});
  const tl=(thr>0&&lab==='m'?'+':'')+thr;
  g+=`<line x1="${pl}" x2="${W-pr}" y1="${yt}" y2="${yt}" stroke="#d9d9e0" stroke-width="1.6" stroke-dasharray="8 5"/><rect x="1" y="${yt-10}" width="${String(tl).length*7.4+12}" height="20" rx="10" style="fill:var(--card2);stroke:var(--line)"/><text x="${1+(String(tl).length*7.4+12)/2}" y="${yt+4}" text-anchor="middle" style="fill:var(--fg);font-size:11px;font-weight:900">${tl}</text>`;
  return`<svg viewBox="0 0 ${W} ${H}" class="gch" role="img" aria-label="Game by game chart">${g}</svg>`}
function teamBlock(sp,g,t,isHome){const ven=DT.split==='venue'?(isHome?1:0):null,L=logs(sp,t,ven),mk=DT.mk;
  const unit=sp==='nhl'?'goals':'pts';let items,thr,head,sub='',lab='v';
  if(mk==='spread'){const line=(isHome?g.hl:g.al)+(isHome?DT.adj:-DT.adj);thr=-line;lab='m';
    items=L.map(x=>({v:x.pf-x.pa,d:x.d,opp:x.opp,h:x.h,push:x.pf-x.pa===thr}));const c=items.filter(x=>x.v>thr).length,p=items.filter(x=>x.push).length;
    head=`${t} ${sl(line)}: covered in <b>${c} of ${items.length}</b>${p?` (${p} push)`:''}`;sub=`Bars are ${t}'s final margin each game. The dashed line (${thr>0?'+':''}${thr}) is the margin ${t} needs to cover ${sl(line)}: green bars covered.`;
    if(sp==='nfl'){const a=L.filter(x=>x.sl!=null).map(x=>x.pf-x.pa+x.sl),w=a.filter(v=>v>0).length,l=a.filter(v=>v<0).length,pu=a.filter(v=>v===0).length;sub+=` Against each game's closing spread ${t} went <b>${w}-${l}${pu?'-'+pu:''}</b> ATS.`}}
  else if(mk==='total'){thr=g.tl+DT.adj;items=L.map(x=>({v:x.pf+x.pa,d:x.d,opp:x.opp,h:x.h,push:x.pf+x.pa===thr}));const c=items.filter(x=>x.v>thr).length;
    head=`${t} games over ${thr}: <b>${c} of ${items.length}</b> · under ${items.filter(x=>x.v<thr).length}`;sub=`Bars are the combined score of each ${t} game.`;
    if(sp==='nfl'){const a=L.filter(x=>x.tl!=null).map(x=>x.pf+x.pa-x.tl),o=a.filter(v=>v>0).length,u=a.filter(v=>v<0).length;sub+=` Against each game's closing total: <b>${o} over, ${u} under</b>.`}}
  else{const opp=isHome?g.a:g.h,Lo=logs(sp,opp,null),pr=((mean(L,'pf')||0)+(mean(Lo,'pa')||0))/2;thr=(sp==='nhl'?Math.round(pr*2)/2:half(pr))+DT.adj;
    items=L.map(x=>({v:x.pf,d:x.d,opp:x.opp,h:x.h,push:x.pf===thr}));head=`${t} team total ${thr}: over in <b>${items.filter(x=>x.v>thr).length} of ${items.length}</b>`;sub=`Bars are ${t}'s ${unit} each game. Line = average of what ${t} scores and what ${opp} allows, rounded.`}
  return`<div class="gtm"><div class="gtmh"><span class="av" style="${av(sp,t)}">${esc(t)}</span><div>${head}</div></div>${items.length?chart(items,thr,lab):'<div class="empty">No games in this filter.</div>'}<p class="mu">${sub}</p></div>`}
function detail(sp,g){const a=g.a,h=g.h,unit=sp==='nhl'?'goals':'pts';
  const ven=DT.split==='venue',La=logs(sp,a,ven?0:null),Lh=logs(sp,h,ven?1:null);
  const pa=((mean(La,'pf')||0)+(mean(Lh,'pa')||0))/2,ph=((mean(Lh,'pf')||0)+(mean(La,'pa')||0))/2;
  const ch=(id,items,cur)=>`<div class="segs gseg" data-gk="${id}">${items.map(([k,l])=>`<button type="button" class="seg${String(cur)===String(k)?' on':''}" data-gv="${k}">${l}</button>`).join('')}</div>`;
  const btn=(lab,o)=>`<button type="button" class="seg gpb" data-savebet="${sv(Object.assign({sp,ga:a,gh:h,odds:'-110'},o))}">${BM}<span>${lab}</span></button>`;
  const al=g.al-DT.adj,hl=g.hl+DT.adj,tl=g.tl+DT.adj,lineTxt=DT.mk==='spread'?`${h} ${sl(hl)}`:DT.mk==='total'?`O/U ${tl}`:`team totals ${DT.adj?sl(DT.adj):''}`;
  return`<button type="button" class="back gpback" data-gpback="1" aria-label="Back to games">‹ All games</button>
  <div class="leg gpc"><div class="legh"><span class="gpav"><span class="av" style="${av(sp,a)}">${esc(a)}</span><span class="av" style="${av(sp,h)}">${esc(h)}</span></span><div class="who"><b>${esc(a)} @ ${esc(h)}</b><span>${esc(g.time)}${g.src==='line'?' · line '+esc(h)+' '+sl(g.hl)+' · O/U '+g.tl:' · model line'}</span></div></div>
   <div class="gproj"><div><span>${esc(a)} projected</span><b>${f1(pa)}</b></div><div><span>${esc(h)} projected</span><b>${f1(ph)}</b></div><div><span>Total</span><b>${f1(pa+ph)}</b></div><div><span>Margin</span><b>${esc(ph>=pa?h:a)} ${f1(Math.abs(ph-pa))}</b></div></div>
   <p class="mu" style="margin:6px 0 0">Projection = what each team scores averaged with what the other allows (${DT.rng==='all'?'season':'last '+DT.rng}${ven?', road/home games only':''}).</p></div>
  ${ch('rng',[[5,'Last 5'],[10,'Last 10'],['all','Season']],DT.rng)}${ch('split',[['all','All games'],['venue',`${a} road · ${h} home`]],DT.split)}
  <div class="gsec"><h3>When ${esc(a)} has the ball</h3><div class="gst gsth"><span></span><b>${esc(a)} gets</b><b>${esc(h)} allows</b></div>${side(sp,a,h,ven?0:null,ven?1:null)}</div>
  <div class="gsec"><h3>When ${esc(h)} has the ball</h3><div class="gst gsth"><span></span><b>${esc(h)} gets</b><b>${esc(a)} allows</b></div>${side(sp,h,a,ven?1:null,ven?0:null)}</div>
  <p class="mu">Per game. Offense rank: #1 = most. Defense rank: #1 = allows the least (toughest), #${(TDj()[sp]&&Object.keys(TDj()[sp].teams).length)||30} = allows the most. Green = good for the team with the ball. Ranks use the same game range.</p>
  ${ch('mk',[['spread','Spread'],['total','Total'],['team','Team totals']],DT.mk)}
  <div class="glin"><span>Line</span><div class="lnbox"><button class="seg st" data-gadj="-0.5" type="button" aria-label="Lower line">−</button><span>${esc(lineTxt)}</span><button class="seg st" data-gadj="0.5" type="button" aria-label="Raise line">+</button></div></div>
  ${teamBlock(sp,g,a,false)}${teamBlock(sp,g,h,true)}
  <div class="gprow"><span class="gpl">Save</span>${DT.mk==='total'?btn(`Over ${tl}`,{type:'total',side:'Over',line:String(tl),player:a+' @ '+h})+btn(`Under ${tl}`,{type:'total',side:'Under',line:String(tl),player:a+' @ '+h}):btn(`${a} ${sl(al)}`,{type:'spread',pick:'a',line:String(al),player:a,tm:a})+btn(`${h} ${sl(hl)}`,{type:'spread',pick:'h',line:String(hl),player:h,tm:h})}</div>`}
function wireD(sp,out,g){out.querySelectorAll('[data-gk]').forEach(box=>box.onclick=e=>{const b=e.target.closest('[data-gv]');if(!b)return;const k=box.dataset.gk;let v=b.dataset.gv;if(k==='rng'&&v!=='all')v=+v;DT[k]=v;if(k==='mk')DT.adj=0;const y=scrollY;render(sp);scrollTo(0,y)});
  out.querySelectorAll('[data-gadj]').forEach(b=>b.onclick=()=>{DT.adj+= +b.dataset.gadj;const y=scrollY;render(sp);scrollTo(0,y)});
  const bk=out.querySelector('[data-gpback]');if(bk)bk.onclick=()=>{DT.k=null;render(sp)}}
init();
})();
