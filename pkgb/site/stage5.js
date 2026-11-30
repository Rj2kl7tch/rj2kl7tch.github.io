/* RJ2KLTCH Sports Research (beta) Stages 5-6: alerts center, daily briefing, injury impact, watchlist, leaderboard, share cards.
   Built only from the site's data (player logs, Kalshi/Polymarket/sportsbook prices, ESPN injuries, RJ's Top Plays and pick tracker). */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sp=()=>($('sportsel')||{}).value||'nba';
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
const fo=a=>a==null?'–':(a>0?'+'+a:''+a),pc=x=>x==null||!isFinite(x)?'–':Math.round(x*100)+'%',f1=x=>x==null||!isFinite(x)?'–':(Math.round(x*10)/10).toFixed(1);
const avg=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
const dec=a=>{a=parseInt(String(a).replace(/[^\d+-]/g,''),10);if(!isFinite(a)||Math.abs(a)<100)a=-110;return a>0?1+a/100:1+100/-a};
const ready=()=>window.S3&&window.NBAD&&window.NFLH&&window.NHLH&&window.XT&&window.ROI;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b\.?/g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
const tile=(s,t)=>`<span class="tt" style="${S3.avs(s,t)}">${esc(t)}</span>`;
const pav=(s,t,n)=>`<span class="pav" data-pk="${s}|${esc(n)}" style="${S3.avs(s,t)}">${esc(S3.ini(n))}</span>`;
const MAIN={nba:[['pts','Points'],['reb','Rebounds'],['ast','Assists']],nfl:null,nhl:[['pts','Points'],['sog','Shots on Goal']]};
const nflMain=P=>P.pos==='QB'?[['py','Pass Yds']]:P.pos==='RB'?[['ry','Rush Yds'],['rcy','Rec Yds']]:[['rcy','Rec Yds'],['rec','Receptions']];
const mainOf=(s,P)=>s==='nfl'?nflMain(P):MAIN[s];
const dateOf=(s,l)=>s==='nba'?l[11]:l[0];
const go=(s,id)=>`data-prof="${esc(s+'|'+id)}"`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-prof]');if(!b||!window.PROFILE)return;const [s,...r]=b.dataset.prof.split('|');PROFILE.open(s,r.join('|'))});

/* ---------- watchlist (this device) ---------- */
let WL=[];try{WL=JSON.parse(localStorage.getItem('watch')||'[]')||[]}catch(e){}
const saveW=()=>{try{localStorage.setItem('watch',JSON.stringify(WL))}catch(e){}};
window.WATCH={has:(s,id)=>WL.some(w=>w.sp===s&&w.id===id),toggle(s,id){const i=WL.findIndex(w=>w.sp===s&&w.id===id);if(i>=0)WL.splice(i,1);else WL.push({sp:s,id});saveW();return i<0},list:()=>WL.slice()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-star]');if(!b)return;const [s,...r]=b.dataset.star.split('|');const on=WATCH.toggle(s,r.join('|'));b.textContent=on?'★ Watching':'☆ Watch';if(location.hash==='#watch')renderWatch()});
function renderWatch(){const o=$('watchout');if(!o||!ready())return;if(!WL.length){o.innerHTML='<div class="empty">No players yet. Open any player profile and tap ☆ Watch. Your list is saved on this device.</div>';return}
  o.innerHTML=WL.map(w=>{const P=S3.findP(w.sp,w.id);if(!P)return'';let ij=null;try{ij=XT.injOf(w.sp,P.t,P.n)}catch(e){}const g=S3.H(w.sp).gameOf(P.t);
    const R=S3.markets(w.sp,P).map(([m,l])=>S3.row(w.sp,P,m,l)).filter(Boolean).sort((a,b)=>((b.best||[])[1]??-9)-((a.best||[])[1]??-9)).slice(0,3);
    return `<article class="wl"><div class="wlh" ${go(w.sp,w.id)} role="button" tabindex="0">${pav(w.sp,P.t,P.n)}<div><b>${esc(P.n)}</b><small>${SPN[w.sp]} · ${esc(P.t)} · ${g?'plays today':'no game today'}</small></div><button type="button" class="wlx" data-star="${esc(w.sp+'|'+w.id)}">★ Watching</button></div>
     ${ij?`<p class="wlinj">${esc(ij[2])}: ${esc(ij[3]||'')}</p>`:''}
     ${R.length?`<div class="wlr">${R.map(r=>{const b=r.best||[];return`<div><span>${esc(r.lab)} ${r.line}</span><b>${pc(r.h10)} L10</b><small>${b[1]!=null?`${b[0]} ${fo(b[2])} · EV ${b[1]>=0?'+':''}${(b[1]*100).toFixed(1)}%`:''}</small></div>`}).join('')}</div>`:`<p class="mu">${g?'No posted lines yet.':''}</p>`}</article>`}).join('')}

/* ---------- alerts center ---------- */
function streaks(s){const out=[];let R=[];try{R=S3.allRows(s)}catch(e){}R.forEach(r=>{const v=r.last;let o=0,u=0;for(let i=v.length-1;i>=0&&v[i]>r.line;i--)o++;for(let i=v.length-1;i>=0&&v[i]<r.line;i--)u++;
  if(o>=5)out.push({r,side:'Over',n:o,pr:r.o});else if(u>=5)out.push({r,side:'Under',n:u,pr:r.u})});return out.sort((a,b)=>b.n-a.n)}
function moves(s){let H=null;try{H=JSON.parse($('oddshist').textContent)}catch(e){}if(!H||!H.p||!H.p[s])return[];const out=[];
  for(const [k,v] of Object.entries(H.p[s])){if(v.length<2)continue;const a=v[0],b=v[v.length-1];const dl=b[1]-a[1],dp=(b[2]!=null&&a[2]!=null)?b[2]-a[2]:0;
    if(Math.abs(dl)>=1||Math.abs(dp)>=25)out.push({k,a,b,dl,dp,score:Math.abs(dl)*30+Math.abs(dp)})}
  return out.sort((x,y)=>y.score-x.score).slice(0,12)}
function topPlayIssues(){let T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}const out=[];
  T.filter(p=>p.res==='pending'||!p.res).forEach(p=>{const names=p.watch&&p.watch.length?p.watch:[p.player];names.forEach(n=>{for(const s of['nba','nfl','nhl']){const pl=(S3.D(s).players||[]).find(x=>norm(x.n)===norm(n));if(!pl)continue;let ij=null;try{ij=XT.injOf(s,pl.t,pl.n)}catch(e){}if(ij)out.push({s,P:pl,ij,why:'In your pending Top Play'});break}})});
  WL.forEach(w=>{const P=S3.findP(w.sp,w.id);if(!P)return;let ij=null;try{ij=XT.injOf(w.sp,P.t,P.n)}catch(e){}if(ij&&!out.some(x=>x.P===P))out.push({s:w.sp,P,ij,why:'On your watchlist'})});return out}
function alertData(s){let ck=[];try{ck=ROI.checklist(s)}catch(e){}const five=ck.filter(x=>x.score===5),four=ck.filter(x=>x.score===4&&x.steps.some(t=>t.k==='Hit rate'&&t.ok));
  return{five,four,st:streaks(s),mv:moves(s),inj:topPlayIssues()}}
window.ALERTCOUNT=s=>{try{const a=alertData(s);return a.five.length+a.inj.length}catch(e){return 0}};
function ckRow(s,x){return `<button type="button" class="al" ${go(s,x.id)}>${pav(s,x.t,x.name)}<span><b>${esc(x.name)} ${x.side} ${x.line} ${esc(x.lab)}</b><small>${esc(x.t)} vs ${esc(x.opp||'')} · ${fo(x.pr)} ${esc(x.book||'')} · ${x.steps.filter(t=>t.ok).map(t=>t.k).join(', ')}</small></span><em class="alb g">${x.score}/5</em></button>`}
function renderAlerts(){const o=$('alertout');if(!o||!ready())return;const s=sp();o.innerHTML='<div class="empty">Checking every prop…</div>';
  setTimeout(()=>{const A=alertData(s);
    o.innerHTML=`<section class="dk2"><h3>✅ Pass all 5 of your steps <small>${A.five.length}</small></h3>${A.five.slice(0,12).map(x=>ckRow(s,x)).join('')||'<p class="mu">None right now.</p>'}</section>
     <section class="dk2"><h3>4 of 5, hit-rate step passed <small>${A.four.length}</small></h3>${A.four.slice(0,8).map(x=>ckRow(s,x)).join('')||'<p class="mu">None right now.</p>'}</section>
     <section class="dk2"><h3>🩹 Injury news on your players <small>${A.inj.length}</small></h3>${A.inj.map(x=>`<button type="button" class="al" ${go(x.s,x.P.t+'|'+x.P.n)}>${pav(x.s,x.P.t,x.P.n)}<span><b>${esc(x.P.n)} · ${esc(x.ij[2])}</b><small>${esc(x.why)} · ${esc(x.ij[3]||'')}</small></span></button>`).join('')||'<p class="mu">Nothing on your pending Top Plays or watchlist.</p>'}</section>
     <section class="dk2"><h3>🔥 Streaks vs tonight's line <small>${A.st.length}</small></h3>${A.st.slice(0,12).map(x=>`<button type="button" class="al" ${go(s,x.r.P.t+'|'+x.r.P.n)}>${pav(s,x.r.P.t,x.r.P.n)}<span><b>${esc(x.r.P.n)} ${x.side} ${x.r.line} ${esc(x.r.lab)}</b><small>${x.side==='Over'?'Over':'Under'} in ${x.n} straight · ${fo(x.pr)}</small></span><em class="alb ${x.side==='Over'?'g':'r'}">${x.n}</em></button>`).join('')||'<p class="mu">No 5-game streaks on posted lines.</p>'}</section>
     <section class="dk2"><h3>📈 Line moves today <small>${A.mv.length}</small></h3>${A.mv.map(m=>{const [n,mk]=m.k.split('|');return`<div class="al"><span><b>${esc(n.replace(/\b\w/g,c=>c.toUpperCase()))} · ${esc(mk)}</b><small>${m.a[1]} (${fo(m.a[2])}) → ${m.b[1]} (${fo(m.b[2])}) · ${esc(m.b[4]||'')}</small></span><em class="alb ${m.dl>0||m.dp<0?'g':'r'}">${m.dl?((m.dl>0?'+':'')+m.dl):(m.dp>0?'+':'')+m.dp}</em></div>`}).join('')||'<p class="mu">No big moves since the first price check today. Prices are checked every 2 hours.</p>'}<a class="almore" href="#moves">All line moves →</a></section>
     <p class="note">Phone alerts for these still come from the 2-hour scheduled check. This page updates every time you open it.</p>`},20)}

/* ---------- injury impact ---------- */
function impact(s){const D=S3.D(s),out=[];const teams=[...new Set((D.games||[]).flatMap(g=>[g.away,g.home]))];
  teams.forEach(t=>{let L=[];try{L=XT.injList(s,t)}catch(e){}const team=(D.players||[]).filter(p=>p.t===t);const tdates=new Set(team.flatMap(p=>p.logs.map(l=>dateOf(s,l))));
    L.filter(r=>/out|doubt/i.test(r[2])).forEach(r=>{const P0=team.find(p=>norm(p.n)===norm(r[0]));if(!P0||P0.logs.length<3)return;const pd=new Set(P0.logs.map(l=>dateOf(s,l)));
      const miss=[...tdates].filter(d=>!pd.has(d));if(miss.length<2)return;const ms=new Set(miss);
      const mates=team.filter(p=>p!==P0).map(p=>{const best=mainOf(s,p).map(([m,l])=>{const v=S3.series(s,p,m),w=[],wo=[];p.logs.forEach((lg,i)=>{if(v[i]==null)return;(ms.has(dateOf(s,lg))?wo:w).push(v[i].v)});
          if(w.length<3||wo.length<2)return null;return{m,l,w:avg(w),wo:avg(wo),n:wo.length,d:avg(wo)-avg(w)}}).filter(Boolean).sort((a,b)=>b.d-a.d)[0];return best?{p,...best}:null}).filter(x=>x&&x.d>0).sort((a,b)=>b.d-a.d).slice(0,5);
      if(mates.length)out.push({t,P0,st:r[2],note:r[3],miss:miss.length,mates})})});
  return out.sort((a,b)=>b.mates[0].d-a.mates[0].d)}
function renderInj(){const o=$('injout');if(!o||!ready())return;const s=sp(),R=impact(s);
  o.innerHTML=R.length?R.map(x=>`<section class="dk2"><div class="ijh">${tile(s,x.t)}<div><b>${esc(x.P0.n)} · ${esc(x.st)}</b><small>${esc(x.note||'')}</small></div></div>
   <p class="mu">${x.miss} games without him this season. Teammates' averages with him vs without him:</p>
   ${x.mates.map(m=>`<button type="button" class="al" ${go(s,m.p.t+'|'+m.p.n)}>${pav(s,m.p.t,m.p.n)}<span><b>${esc(m.p.n)} · ${esc(m.l)}</b><small>${f1(m.w)} with · ${f1(m.wo)} without (${m.n} games)</small></span><em class="alb g">+${f1(m.d)}</em></button>`).join('')}</section>`).join('')
   :'<div class="empty">No players listed out or doubtful today have missed enough games to measure their teammates.</div>';
  o.innerHTML+='<p class="note">Injury status from ESPN. "Without" uses the games this season the player did not appear in; small samples can swing.</p>'}

/* ---------- daily briefing ---------- */
function renderBrief(){const o=$('briefout');if(!o||!ready())return;const s=sp(),D=S3.D(s),G=(D.games||[]).filter(g=>s!=='nfl'||!g.done);
  let L=[];try{L=DASH.props(s)}catch(e){}let ck=[];try{ck=ROI.checklist(s).filter(x=>x.score===5)}catch(e){}
  const od=G.map(g=>{let x=null;try{x=XT.gameOdds(s,g.away,g.home)}catch(e){}return{g,x}});
  const tot=od.filter(q=>q.x&&q.x.tot&&q.x.tot.o).sort((a,b)=>b.x.tot.o[0]-a.x.tot.o[0]);
  const fav=od.filter(q=>q.x&&q.x.ml&&q.x.ml.a&&q.x.ml.h).map(q=>{const a=q.x.ml.a[0],h=q.x.ml.h[0];return a<h?{t:q.g.away,o:q.g.home,p:a}:{t:q.g.home,o:q.g.away,p:h}}).sort((a,b)=>a.p-b.p);
  const inj=[];G.forEach(g=>[g.away,g.home].forEach(t=>{let r=[];try{r=XT.injList(s,t)}catch(e){}r.filter(x=>/out|doubt/i.test(x[2])).forEach(x=>{const P=(D.players||[]).find(p=>p.t===t&&norm(p.n)===norm(x[0]));if(!P)return;const m=mainOf(s,P)[0];const v=avg(S3.series(s,P,m[0]).map(y=>y.v));inj.push({P,st:x[2],v,l:m[1]})})}));
  inj.sort((a,b)=>(b.v||0)-(a.v||0));
  let T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}let w=0,l=0,pr=0;T.forEach(x=>{if(x.res==='W'){w++;pr+=10*(dec(x.odds)-1)}else if(x.res==='L'){l++;pr-=10}});
  const day=new Date().toLocaleDateString('en-US',{timeZone:'America/New_York',weekday:'long',month:'long',day:'numeric'});
  o.innerHTML=`<section class="dk2 brief"><p class="bk">${esc(day)} · ${SPN[s]}</p><h3>${G.length} game${G.length===1?'':'s'} on the board</h3>
   <ul>${tot[0]?`<li>Highest total: <b>${esc(tot[0].g.away)} @ ${esc(tot[0].g.home)} ${tot[0].x.tot.o[0]}</b>${tot.length>1?`; lowest: <b>${esc(tot[tot.length-1].g.away)} @ ${esc(tot[tot.length-1].g.home)} ${tot[tot.length-1].x.tot.o[0]}</b>`:''}.</li>`:''}
   ${fav[0]?`<li>Biggest favorite: <b>${esc(fav[0].t)} ${fo(fav[0].p)}</b> vs ${esc(fav[0].o)}.</li>`:''}
   ${L[0]?`<li>Biggest model edge: <b>${esc(L[0].name)} ${L[0].side} ${L[0].line} ${esc(L[0].lab)} ${fo(L[0].pr)}</b>, +${(L[0].edge*100).toFixed(1)}% over the price.</li>`:''}
   <li>${ck.length} prop${ck.length===1?'':'s'} pass all 5 of your steps${ck[0]?`, led by <b>${esc(ck[0].name)} ${ck[0].side} ${ck[0].line} ${esc(ck[0].lab)}</b>`:''}.</li>
   ${inj.length?`<li>Biggest names out or doubtful: ${inj.slice(0,4).map(x=>`<b>${esc(x.P.n)}</b> (${esc(x.P.t)}, ${esc(x.st)}, ${f1(x.v)} ${esc(x.l.toLowerCase())})`).join(', ')}.</li>`:''}
   <li>Your Top Plays record: <b>${w}-${l}</b>, ${pr>=0?'+':'−'}$${Math.abs(pr).toFixed(2)} at $10 a play.</li></ul></section>
   ${L.length?`<section class="dk2"><h3>Top edges</h3>${L.slice(0,5).map(x=>`<button type="button" class="al" ${go(s,x.id)}>${pav(s,x.t,x.name)}<span><b>${esc(x.name)} ${x.side} ${x.line} ${esc(x.lab)}</b><small>${fo(x.pr)} ${esc(x.book||'')} · model ${pc(x.p)} vs price ${pc(x.ip)}</small></span><em class="alb g">+${(x.edge*100).toFixed(1)}%</em></button>`).join('')}</section>`:''}
   <p class="note">Written from today's data each time you open it. Research only, not a guarantee.</p>`}

/* ---------- leaderboard ---------- */
function renderBoard(){const o=$('boardout');if(!o||!ready())return;const s=sp();
  let T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}let PH=[];try{PH=JSON.parse($('pickhist').textContent)}catch(e){}
  const rec=L=>{let w=0,l=0,pr=0;L.forEach(x=>{if(x.res==='W'){w++;pr+=10*(dec(x.odds)-1)}else if(x.res==='L'){l++;pr-=10}});return{w,l,pr}};
  const tp=['all','nba','nfl','nhl'].map(k=>[k,rec(k==='all'?T:T.filter(x=>x.sp===k))]).filter(([k,r])=>r.w+r.l);
  const KN={pod:'Prop of the Day',three:"Tonight's 3"};const grp={};PH.forEach(x=>{if(x.res!=='W'&&x.res!=='L')return;const k=(KN[x.kind]||x.kind)+' · '+String(x.sp).toUpperCase();(grp[k]=grp[k]||{w:0,l:0});grp[k][x.res==='W'?'w':'l']++});
  const tr=Object.entries(grp).sort((a,b)=>(b[1].w/(b[1].w+b[1].l))-(a[1].w/(a[1].w+a[1].l)));
  let R=[];try{R=S3.allRows(s)}catch(e){}const hot=R.filter(r=>r.n>=10&&r.h10!=null).map(r=>({r,h:Math.max(r.h10,1-r.h10),side:r.h10>=.5?'Over':'Under'})).sort((a,b)=>b.h-a.h||(b.r.n-a.r.n)).slice(0,12);
  o.innerHTML=`<section class="dk2"><h3>🏆 Your Top Plays</h3><div class="lbg">${tp.map(([k,r])=>`<div><span>${k==='all'?'All sports':k.toUpperCase()}</span><b>${r.w}-${r.l}</b><small class="${r.pr>=0?'gt':'rt'}">${r.pr>=0?'+':'−'}$${Math.abs(r.pr).toFixed(2)}</small></div>`).join('')||'<p class="mu">No graded plays yet.</p>'}</div></section>
   <section class="dk2"><h3>📊 Site pick tracker</h3>${tr.map(([k,r],i)=>`<div class="lbr"><em>${i+1}</em><span>${esc(k)}</span><b>${r.w}-${r.l}</b><small>${Math.round(r.w/(r.w+r.l)*100)}%</small></div>`).join('')||'<p class="mu">No graded picks yet.</p>'}</section>
   <section class="dk2"><h3>🔥 Most consistent posted props (${SPN[s]}, last 10)</h3>${hot.map((x,i)=>`<button type="button" class="al" ${go(s,x.r.P.t+'|'+x.r.P.n)}><em class="lbn">${i+1}</em>${pav(s,x.r.P.t,x.r.P.n)}<span><b>${esc(x.r.P.n)} ${x.side} ${x.r.line} ${esc(x.r.lab)}</b><small>${fo(x.side==='Over'?x.r.o:x.r.u)} · avg ${f1(x.r.sea)}</small></span><em class="alb g">${Math.round(x.h*10)}/10</em></button>`).join('')||'<p class="mu">No posted lines yet.</p>'}</section>
   <p class="note">Records come from your graded Top Plays ($10 a play) and the site's locked picks. No accounts or contests; nothing here involves money.</p>`}

/* ---------- share card (image) ---------- */
window.SHARECARD=function(s,r){const W=1080,Hh=1350,c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,Hh);g.addColorStop(0,'#0B1422');g.addColorStop(1,'#050B14');x.fillStyle=g;x.fillRect(0,0,W,Hh);
  const rg=x.createRadialGradient(150,120,10,150,120,700);rg.addColorStop(0,'rgba(8,169,255,.28)');rg.addColorStop(1,'rgba(8,169,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,Hh);
  const F=(w,sz)=>`${w} ${sz}px Inter, "Helvetica Neue", Arial, sans-serif`;
  x.fillStyle='#08A9FF';[[0,40],[34,62],[68,86],[102,110]].forEach(([dx,h])=>{x.fillRect(70+dx,150-h,24,h)});
  x.fillStyle='#fff';x.font=F('900 italic',58);x.fillText('RJ2KLTCH',210,118);x.fillStyle='#8D9BAD';x.font=F('700',22);x.fillText('S P O R T S   R E S E A R C H',212,150);
  const b=r.best||[];x.fillStyle='#fff';x.font=F('900',76);x.fillText(r.P.n,70,300);x.fillStyle='#8D9BAD';x.font=F('600',34);x.fillText(`${r.P.t} · ${SPN[s]} · ${r.lab}`,70,352);
  x.fillStyle='#FF8A00';x.font=F('900',96);const side=b[0]||'Over';x.fillText(`${side.toUpperCase()} ${r.line}`,70,478);
  x.fillStyle='#fff';x.font=F('800',44);x.fillText(`${fo(side==='Over'?r.o:r.u)}  ${(side==='Over'?r.ob:r.ub)||''}`,70,540);
  const hs=v=>side==='Over'?v:(v==null?null:1-v),sd=side==='Over'?'over':'under';const tiles=[['L5 '+sd,pc(hs(r.h5))],['L10 '+sd,pc(hs(r.h10))],['L15 '+sd,pc(hs(r.h15))],['Avg',f1(r.sea)],['Proj.',f1(r.proj)],['Model '+sd,pc(hs(r.po))]];
  tiles.forEach(([k,v],i)=>{const tx=70+(i%3)*320,ty=600+Math.floor(i/3)*170;x.fillStyle='#101C2C';x.strokeStyle='rgba(8,169,255,.35)';x.lineWidth=3;x.beginPath();x.roundRect?x.roundRect(tx,ty,300,150,22):x.rect(tx,ty,300,150);x.fill();x.stroke();
    x.fillStyle='#8D9BAD';x.font=F('700',28);x.fillText(k,tx+26,ty+50);x.fillStyle='#fff';x.font=F('900',58);x.fillText(v,tx+26,ty+120)});
  const v=r.last,mx=Math.max(...v,r.line,1)*1.15,bx=70,by=1180,bh=200,bw=(W-140)/Math.max(v.length,1);
  x.fillStyle='#8D9BAD';x.font=F('700',26);x.fillText(`LAST ${v.length} vs ${r.line}`,70,960);
  v.forEach((y,i)=>{const h=Math.max(0,y/mx*bh);x.fillStyle=y>r.line?'#16E77A':'#FF5364';x.fillRect(bx+i*bw+8,by-h,bw-16,h);x.fillStyle='#fff';x.font=F('800',24);x.textAlign='center';x.fillText(String(y),bx+i*bw+bw/2,by+34);x.textAlign='left'});
  const ly=by-r.line/mx*bh;x.strokeStyle='rgba(255,255,255,.7)';x.setLineDash([12,10]);x.lineWidth=3;x.beginPath();x.moveTo(70,ly);x.lineTo(W-70,ly);x.stroke();x.setLineDash([]);
  x.fillStyle='#8D9BAD';x.font=F('600',24);x.fillText('rj2kl7tch.github.io · research only, not a guarantee',70,1300);
  const ph=window.PIMG&&PIMG.src(s+'|'+r.P.n);
  const drawPh=()=>new Promise(ok=>{if(!ph)return ok();const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const tc=document.createElement('canvas');tc.width=tc.height=2;tc.getContext('2d').drawImage(im,0,0,2,2);tc.toDataURL()}catch(e){return ok()}try{x.save();x.beginPath();x.arc(890,250,120,0,Math.PI*2);x.closePath();x.clip();const m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,Math.max(0,(im.height-m)*.15),m,m,770,130,240,240);x.restore();
      x.strokeStyle='#08A9FF';x.lineWidth=6;x.beginPath();x.arc(890,250,120,0,Math.PI*2);x.stroke()}catch(e){try{x.restore()}catch(_){}}ok()};im.onerror=()=>ok();im.src=ph.u});
  drawPh().then(()=>c.toBlob(async blob=>{const name=(r.P.n+'_'+r.lab).replace(/[^A-Za-z0-9]+/g,'_')+'.png';const file=new File([blob],name,{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:`${r.P.n} ${side} ${r.line} ${r.lab}`});return}}catch(e){}
    const url=URL.createObjectURL(blob);const ov=document.createElement('div');ov.className='shov';ov.innerHTML=`<div class="shbox"><img src="${url}" alt="Share card"><div class="shb"><a class="btn" href="${url}" download="${name}">Download</a><button type="button" class="btn alt" data-shx>Close</button></div></div>`;
    document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-shx]')){ov.remove();URL.revokeObjectURL(url)}})},'image/png'))};

/* ---------- routing + bell ---------- */
const PAGES={alerts:renderAlerts,brief:renderBrief,injimp:renderInj,watch:renderWatch,board:renderBoard};
const run=()=>{if(!ready())return;const f=PAGES[location.hash.slice(1)];if(f)f()};
addEventListener('hashchange',()=>setTimeout(run,10));const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(run,80));setTimeout(run,0);
})();
