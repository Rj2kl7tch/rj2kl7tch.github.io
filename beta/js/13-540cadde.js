/* Best ROI for NBA and NFL (NHL has its own page with supporting stats). Chance = half the player simulator, half the
   market's no-vig price; ROI = expected return of $1 at the best posted price. Also window.ROI.all() for phone alerts. */
(function(){
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const imp=a=>a>0?100/(a+100):-a/(-a+100),roiAt=(p,a)=>{const d=a>0?1+a/100:1+100/-a;return p*(d-1)-(1-p)},fp=a=>a==null?'–':(a>0?'+'+a:''+a);
function fair(bk){const R=(bk.bk||[]).filter(r=>r[1]!=null&&r[2]!=null).map(r=>{const o=imp(r[1]),u=imp(r[2]);return o/(o+u)});return R.length?R.reduce((x,y)=>x+y,0)/R.length:(bk.o!=null&&bk.u!=null?imp(bk.o)/(imp(bk.o)+imp(bk.u)):null)}
const tfmt=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(t||''));if(!m)return t||'';const h=+m[1];return((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')};
function pool(sp){const X=window.XT,F=window.NFLH;if(sp==='nba'){const D=window.NBAD,H=window.NBAH;return D.players.filter(P=>H.gameOf(P.t)).flatMap(P=>H.MKTS.map(([k,l])=>({P,id:P.t+'|'+P.n,m:k,lab:l,vals:H.logsOf(P,k,10).map(x=>x.v),opp:H.oppOf(P.t),time:tfmt((H.gameOf(P.t)||{}).tip||(H.gameOf(P.t)||{}).time)})))}
  if(sp==='nfl'){return F.ND.players.filter(P=>F.gameOf(P.t)).flatMap(P=>F.MK.map(k=>({P,id:P.t+'|'+P.n,m:k,lab:F.M[k].l,vals:F.vals(P,F.M[k]).slice(-10),opp:F.oppOf(P.t),time:tfmt((F.gameOf(P.t)||{}).time)})))}return[]}
function compute(sp){if(sp==='nhl'&&window.NHLROI)return window.NHLROI().map(x=>({sp,name:x.P.n,t:x.P.t,opp:'',lab:x.m.l,m:x.k,id:x.P.t+'|'+x.P.n,side:x.sd,line:x.line,pr:x.pr,book:x.bn,p:x.p,roi:x.roi,hr:x.hr,n:x.n}));
  const X=window.XT,F=window.NFLH,out=[];if(!X||!F)return out;
  pool(sp).forEach(c=>{const bk=X.bookFor(sp,c.P.n,c.m);if(!bk||bk.o==null||bk.u==null||bk.l==null)return;const ij=X.injOf&&X.injOf(sp,c.P.t,c.P.n);if(ij&&/out|suspen/i.test(ij[2]))return;
    const fo=fair(bk);if(fo==null)return;let mo;try{const l={sp,id:c.id,m:c.m,line:bk.l,side:'Over'},inf=F.legInfo(l);if(!inf)return;mo=F.legProb(l,inf,1500)}catch(e){return}
    const po=.5*mo+.5*fo;[['Over',po,bk.o,bk.ob,mo,fo],['Under',1-po,bk.u,bk.ub,1-mo,1-fo]].forEach(([sd,p,pr,bn,mp,fq])=>{if(pr==null)return;const r=roiAt(p,pr);if(r<=0)return;
      const h=c.vals.filter(v=>sd==='Over'?v>bk.l:v<bk.l).length;out.push({sp,name:c.P.n,t:c.P.t,opp:c.opp,time:c.time,lab:c.lab,m:c.m,id:c.id,side:sd,line:bk.l,pr,book:bn,p,mp,fp:fq,roi:r,hr:c.vals.length?h/c.vals.length:0,n:c.vals.length,inj:ij?ij[2]:''})})});
  return out.sort((a,b)=>b.roi-a.roi)}
const ST={k:'all',ls:false,res:{},sp:null};
function render(){const box=$('roiout');if(!box)return;const sp=(($('sportsel')||{}).value)||'nba';if(sp==='nhl'){location.hash='nhroi';return}
  if(!ST.res[sp]){box.innerHTML='<div class="empty">Running the numbers on every prop with a posted price…</div>';setTimeout(()=>{ST.res[sp]=compute(sp);render()},30);return}
  const all=ST.res[sp],L=all.filter(x=>(ST.k==='all'||x.m===ST.k)&&(ST.ls||(x.pr>=-200&&x.pr<=137))),mk=[...new Set(all.map(x=>x.m+'|'+x.lab))];
  box.innerHTML=`<div class="scroll" id="roik2"><button class="mk${ST.k==='all'?' on':''}" data-k="all" type="button">All</button>${mk.map(s=>{const[k,l]=s.split('|');return`<button class="mk${ST.k===k?' on':''}" data-k="${k}" type="button">${esc(l)}</button>`}).join('')}</div>
  <label class="ck" style="margin:4px 0 8px"><input type="checkbox" id="roils2" ${ST.ls?'checked':''}> Show long shots (outside your -200 to +137 range)</label>
  <p class="mu">${L.length} ${sp.toUpperCase()} plays with a positive expected return, best first. Chance = half the player simulator and half the market's no-vig price, so one hot streak can't fake an edge. ROI = expected return of $1 at the best posted price (Kalshi${sp==='nhl'?', FanDuel, DraftKings, Caesars':''}). Last 10 = his hit rate at tonight's line.</p>`+
  (L.slice(0,30).map((x,i)=>`<article class="pc"><div class="podw"><div style="min-width:0"><div class="nm"><button type="button" class="lname" data-r="${i}">${esc(x.name)} ›</button></div><div class="mu">${esc(x.t)} vs ${esc(x.opp)}${x.time?' · '+esc(x.time):''}${x.inj?' · <b class="d">'+esc(x.inj)+'</b>':''}</div></div>${window.NBAH.starBtn(sp,x.id,x.m)}</div>
   <div class="podp"><b class="${x.side==='Over'?'ov':'un'}">${x.side} ${x.line}</b> ${esc(x.lab)} <span class="mu" style="font-size:14px">${fp(x.pr)} ${esc(x.book||'')}</span></div>
   <div class="evgrid"><div><span>ROI</span><b class="u">+${(x.roi*100).toFixed(1)}%</b></div><div><span>Chance</span><b>${(x.p*100).toFixed(0)}%</b><small class="mu" style="display:block;font-size:10.5px">sim ${(x.mp*100).toFixed(0)} · mkt ${(x.fp*100).toFixed(0)}</small></div><div><span>Last 10</span><b>${Math.round(x.hr*x.n)}/${x.n}</b></div></div>
   ${x.roi>.2?'<p class="mu" style="margin:6px 0 0">Very big edge: double-check the line and injuries before betting.</p>':''}</article>`).join('')||`<div class="empty">No ${sp.toUpperCase()} prices posted yet. Kalshi player props usually open in the afternoon; odds update every 2 hours.</div>`);
  box.querySelectorAll('#roik2 .mk').forEach(b=>b.onclick=()=>{ST.k=b.dataset.k;render()});$('roils2').onchange=e=>{ST.ls=e.target.checked;render()};
  box.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.r];window.SIDE=x.side;try{localStorage.setItem('side',x.side)}catch(_){}window.PAR.ret='roi';window.NFLH.openLeg({sp,id:x.id,m:x.m})})}

/* ---------- RJ's 5-step checklist, scored for every prop with a posted price ----------
 1 Matchup: opponent bottom 10 in the stat for an over (rank 21+ of 30 / 23+ of 32), top 10 for an under
 2 Role: over = top-2 option on his team in that stat with big minutes; under = lower-volume role
 3 Hit rate: 70%+ of the last 10 for the side AND trending his way (last 5 at least as good as the 5 before)
 4 Supporting cast (closest data proxy): NBA minutes steady/rising; NFL receivers need the QB playing well, rushers steady carries,
   QBs their top receiver healthy; NHL overs: skates with (or is) a top-3 team scorer AND 2+ power-play minutes
 5 Game total: over when the game total is at or above tonight's typical total for that sport, under when at or below
 Odds must be in RJ's -200 to +137 range. */
const SUMK={pra:['pts','reb','ast'],pr:['pts','reb'],pa:['pts','ast'],ra:['reb','ast'],stocks:['stl','blk']};
const nbaStat=(P,k,w)=>(SUMK[k]||[k]).reduce((a,x)=>a+((P[w]||{})[x]||0),0);
function totals(sp){const X=window.XT,T={};let G=[];if(sp==='nba')G=(window.NBAD.games||[]);else if(sp==='nfl')G=(window.NFLH.ND.games||[]);else G=(window.NHLH.HD.games||[]);
  const gof=t=>sp==='nba'?window.NBAH.gameOf(t):sp==='nfl'?window.NFLH.gameOf(t):window.NHLH.gameOf(t);
  return{of:t=>{const g=gof(t);if(!g)return null;const o=X.gameOdds(sp,g.away,g.home);return o&&o.tot?o.tot.o[0]:(g.total||null)}}}
function median(a){a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null}
function cands(sp){if(sp==='nhl'){const H=window.NHLH;return H.HD.players.filter(P=>H.gameOf(P.t)).flatMap(P=>H.MK.map(k=>({P,id:P.t+'|'+P.n,m:k,lab:H.M[k].l,vals:H.vals(P,H.M[k]).slice(-10),opp:H.oppOf(P.t),time:(H.gameOf(P.t)||{}).time||''})))}return pool(sp)}
function checklist(sp){const X=window.XT,TT=totals(sp),out=[];if(!X)return out;const C=cands(sp);
  const med=median([...new Set(C.map(c=>c.P.t))].map(t=>TT.of(t))),sz=sp==='nba'?30:32,soft=sp==='nba'?21:23;
  const team={};C.forEach(c=>{(team[c.P.t+'|'+c.m]=team[c.P.t+'|'+c.m]||[]).push(c)});
  C.forEach(c=>{const bk=X.bookFor(sp,c.P.n,c.m);if(!bk||bk.l==null)return;const ij=X.injOf&&X.injOf(sp,c.P.t,c.P.n);if(ij&&/out|suspen|doubt/i.test(ij[2]))return;
    const P=c.P,line=bk.l,tot=TT.of(P.t);
    let rk=16;try{rk=sp==='nba'?window.NBAH.mscore(P,c.m):sp==='nfl'?window.NFLH.oppRank(P,window.NFLH.M[c.m]):window.NHLH.oppRank(P,window.NHLH.M[c.m])}catch(e){}
    const mates=(team[P.t+'|'+c.m]||[]).map(x=>({n:x.P.n,v:sp==='nba'?nbaStat(x.P,c.m,'l10'):x.vals.length?x.vals.reduce((a,b)=>a+b,0)/x.vals.length:0})).sort((a,b)=>b.v-a.v),pos=mates.findIndex(x=>x.n===P.n)+1;
    let pp=0,tl=false,ql=null;if(sp==='nhl'){const L=P.logs.slice(-10);pp=L.reduce((a,l)=>a+(+l[15]||0),0)/Math.max(L.length,1);tl=!!(P.logs[P.logs.length-1]||[])[17]}
    ['Over','Under'].forEach(sd=>{const pr=sd==='Over'?bk.o:bk.u;if(pr==null||pr<-200||pr>137)return;const ov=sd==='Over',S=[];
      S.push({k:'Matchup',ok:ov?rk>=soft:rk<=10,why:`opp. rank #${Math.round(rk)} of ${sz}`});
      let role,rw;if(sp==='nba'){role=ov?pos>0&&pos<=2&&P.mp10>=28:(pos>=3||P.mp10<24);rw=`#${pos} on ${P.t} in this stat · ${P.mp10} min`}
        else if(sp==='nfl'){role=ov?pos===1:pos>=2;rw=`#${pos} on ${P.t} in this stat`}
        else{role=ov?pos>0&&pos<=2&&pp>=1.5:(pos>=4&&pp<1);rw=`#${pos} on ${P.t} · ${pp.toFixed(1)} PP min`}
      S.push({k:'Role',ok:!!role,why:rw});
      const v=c.vals,hit=x=>ov?x>line:x<line,h=v.filter(hit).length,h5=v.slice(-5).filter(hit).length,hp=v.slice(-10,-5).filter(hit).length;
      S.push({k:'Hit rate',ok:v.length>=8&&h/v.length>=.7&&h5>=hp,why:`${h}/${v.length} · last 5: ${h5}/5`});
      let cs=false,cw='';if(sp==='nba'){cs=ov?P.mp5>=P.mp-1:P.mp5<=P.mp+1;cw=`minutes ${P.mp5} last 5 vs ${P.mp} season`}
      else if(sp==='nfl'){const F=window.NFLH,TM=F.ND.players.filter(x=>x.t===P.t),avgK=(x,i,n)=>{const L=n?x.logs.slice(-n):x.logs;return L.length?L.reduce((a,l)=>a+(+l[i]||0),0)/L.length:0};
        if(['rcy','rec'].includes(c.m)){const qb=TM.filter(x=>x.pos==='QB').sort((a,b)=>avgK(b,3)-avgK(a,3))[0];if(qb){const r3=avgK(qb,3,3),se=avgK(qb,3);cs=ov?r3>=.9*se:r3<.9*se;cw=`QB ${qb.n} ${r3.toFixed(0)} pass yds last 3 vs ${se.toFixed(0)}`}}
        else if(c.m==='py'){const wr=TM.filter(x=>x.pos!=='QB').sort((a,b)=>avgK(b,12)-avgK(a,12))[0],wi=wr&&X.injOf&&X.injOf('nfl',P.t,wr.n);cs=ov?!wi:!!wi;cw=wr?`top target ${wr.n} ${wi?wi[2]:'healthy'}`:''}
        else{const c3=avgK(P,9,3),cse=avgK(P,9);cs=ov?c3>=cse:c3<cse;cw=`carries ${c3.toFixed(1)} last 3 vs ${cse.toFixed(1)}`}}
      else{const t3=(P.lmt||[]).length<3;cs=ov?(tl||t3)&&pp>=2:(!tl&&pp<1);cw=(tl?'skates with a top-3 scorer':t3?'is a top-3 team scorer':'not with a top-3 scorer')+' · '+(pp>=2?'top power play':pp.toFixed(1)+' PP min')}
      S.push({k:'Supporting cast',ok:!!cs,why:cw});
      S.push({k:'Game total',ok:tot!=null&&med!=null&&(ov?tot>=med:tot<=med),why:tot!=null?`total ${tot} (tonight's typical ${med})`:'no total posted'});
      const sc=S.filter(x=>x.ok).length;if(sc>=4)out.push({sp,name:P.n,t:P.t,opp:c.opp,time:c.time,lab:c.lab,m:c.m,id:c.id,side:sd,line,pr,book:sd==='Over'?bk.ob:bk.ub,score:sc,steps:S,hr:v.length?h/v.length:0,inj:ij?ij[2]:''})})});
  return out.sort((a,b)=>b.score-a.score||b.hr-a.hr)}
const CK={k:'all',res:{}};
function renderCheck(){const box=$('ckout');if(!box)return;const sp=(($('sportsel')||{}).value)||'nba';
  if(!CK.res[sp]){box.innerHTML='<div class="empty">Checking every prop against your 5 steps…</div>';setTimeout(()=>{CK.res[sp]=checklist(sp);renderCheck()},30);return}
  const all=CK.res[sp],L=all.filter(x=>CK.k==='all'||String(x.score)===CK.k);
  box.innerHTML=`<div class="segs" id="ckk" style="margin:4px 0 10px">${[['all','All'],['5','5 of 5'],['4','4 of 5']].map(([k,l])=>`<button class="seg${CK.k===k?' on':''}" data-k="${k}" type="button">${l} (${k==='all'?all.length:all.filter(x=>String(x.score)===k).length})</button>`).join('')}</div>
  <p class="mu">Every ${sp.toUpperCase()} prop with a posted price in your -200 to +137 range, run through your 5 steps. Step 4 uses the closest stat we have (see each card).</p>`+
  (L.slice(0,40).map((x,i)=>`<article class="pc"><div class="podw"><span class="pbad ${x.score===5?'g':'y'}" style="margin:0">${x.score}/5</span><div style="min-width:0"><div class="nm"><button type="button" class="lname" data-c="${i}">${esc(x.name)} ›</button></div><div class="mu">${esc(x.t)} vs ${esc(x.opp)}${x.time?' · '+esc(x.time):''}</div></div>${window.NBAH.starBtn(sp,x.id,x.m)}</div>
   <div class="podp"><b class="${x.side==='Over'?'ov':'un'}">${x.side} ${x.line}</b> ${esc(x.lab)} <span class="mu" style="font-size:14px">${fp(x.pr)} ${esc(x.book||'')}</span></div>
   <div class="ckl">${x.steps.map((s,j)=>`<div class="${s.ok?'ok':'no'}"><b>${s.ok?'✓':'✗'} ${j+1}. ${s.k}</b> <small>${esc(s.why)}</small></div>`).join('')}</div></article>`).join('')||`<div class="empty">No ${sp.toUpperCase()} props hit 4 of 5 yet. Kalshi player props usually open in the afternoon.</div>`);
  box.querySelectorAll('#ckk .seg').forEach(b=>b.onclick=()=>{CK.k=b.dataset.k;renderCheck()});
  box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.c];window.SIDE=x.side;try{localStorage.setItem('side',x.side)}catch(_){}window.PAR.ret='check';if(sp==='nhl'){window.NBAH.setSport('nhl');location.hash='nhprops';window.NHLH.open(x.id,x.m)}else window.NFLH.openLeg({sp,id:x.id,m:x.m})})}
addEventListener('hashchange',()=>{if(location.hash==='#check')renderCheck()});{const ss2=$('sportsel');if(ss2)ss2.addEventListener('change',()=>{CK.k='all';if(location.hash==='#check')setTimeout(renderCheck,40)})}
if(location.hash==='#check')setTimeout(renderCheck,80);
/* ---------- phone alerts (run headless by the 2-hour odds task via alerts.js) ---------- */
const nmK=n=>String(n||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z ]/g,' ').trim().split(/\s+/);
const sameP=(a,b)=>{const x=nmK(a),y=nmK(b);return x.length&&y.length&&x[x.length-1]===y[y.length-1]&&x[0][0]===y[0][0]};
function watched(){let T=[];try{T=JSON.parse($('topdata').textContent)||[]}catch(e){}const W=[];T.filter(p=>p.res==='pending').forEach(p=>{
  const names=p.watch&&p.watch.length?p.watch:String(p.player||'').split('+').map(x=>x.replace(/\s+[OU]\s+[\d.]+.*$/,'').trim()).filter(Boolean);names.forEach(n=>W.push({sp:p.sp,name:n,play:p}))});return W}
function injFind(sp,name){const I=((window.XT.news().inj||{})[sp])||{};for(const[t,L]of Object.entries(I)){const r=L.find(x=>sameP(x[0],name));if(r)return Object.assign({t},{r})}return null}
window.ALERTS=(prev)=>{prev=prev||{};const day=new Date(Date.now()-5*3600e3).toISOString().slice(0,10),fresh=prev.day!==day,st={day,inj:{},gl:{},roi:fresh?{}:Object.assign({},prev.roi||{}),mv:fresh?{}:Object.assign({},prev.mv||{})},out=[];
  // 1) injuries on players in your pending plays
  watched().forEach(w=>{const f=injFind(w.sp,w.name),k=w.sp+'|'+w.name,s=f?f.r[2]:'healthy';st.inj[k]=s;const was=(prev.inj||{})[k];
    if(was!==undefined&&was!==s)out.push(f?`⚠️ ${w.name} is now ${s}: ${f.r[3]}`:`✅ ${w.name} is off the injury report`);
    else if(was===undefined&&f&&/out|doubt/i.test(s))out.push(`⚠️ ${w.name} is listed ${s}: ${f.r[3]}`)});
  // 2) NHL goalies: switches and confirmations
  const G=(window.XT.news().nhlg)||{},conf=[];Object.entries(G).forEach(([t,g])=>{st.gl[t]={n:g.n,st:g.st};const p=(prev.gl||{})[t];if(!p)return;
    if(p.n!==g.n)out.push(`🥅 Goalie switch: ${t} now ${g.n} (was ${p.n}, ${g.st})`);else if(g.st==='Confirmed'&&p.st!=='Confirmed')conf.push(`${t} ${g.n}`)});
  if(conf.length)out.push('🥅 Confirmed: '+conf.join(', '));
  // 3) props that meet 5 of RJ's 5 steps (all new ones) or 4 of 5 with the hit-rate step passed (best 3 a run), at most 12 a day
  const CL=[];['nba','nfl','nhl'].forEach(sp=>{try{CL.push(...checklist(sp))}catch(e){}});const key=x=>x.sp+'|'+x.id+'|'+x.m+'|'+x.side+'|'+x.line,left=()=>Math.max(0,12-Object.keys(st.roi).length);
  const n5=CL.filter(x=>x.score===5&&!st.roi[key(x)]).slice(0,left()),n4=CL.filter(x=>x.score===4&&x.steps[2].ok&&!st.roi[key(x)]).sort((a,b)=>b.hr-a.hr).slice(0,Math.min(3,Math.max(0,left()-n5.length)));
  n5.concat(n4).forEach(x=>{st.roi[key(x)]=1;const miss=x.steps.filter(s=>!s.ok).map(s=>s.k);out.push(`${x.score===5?'✅ 5/5':'☑️ 4/5'} ${x.sp.toUpperCase()}: ${x.name} ${x.side} ${x.line} ${x.lab} ${fp(x.pr)} ${x.book||''}${miss.length?' · missing: '+miss.join(', '):''}`)});
  // 4) lines moving on your posted single plays
  const HI=window.HIST;if(HI){watched().forEach(w=>{const p=w.play;if(/parlay/i.test(p.mkt||''))return;const r=HI.clv(p);if(!r||!r.c)return;const k=p.id+'|'+r.c.l+'|'+(p.side==='Under'?r.c.u:r.c.o);
    const po=parseInt(String(p.odds||'').match(/[+-]?\d+/)||'',10),cp=p.side==='Under'?r.c.u:r.c.o,big=Math.abs(r.c.l-(+p.line))>.01||(isFinite(po)&&cp!=null&&Math.abs(imp(cp)-imp(po))>=.05);
    if(big&&!st.mv[k]){st.mv[k]=1;out.push(`📈 Your play ${p.player} ${p.side} ${p.line} ${p.mkt}: ${r.txt}`)}})}
  return{lines:out,state:st}};
window.ROI={compute,checklist,all(){const o=[];['nba','nfl','nhl'].forEach(sp=>{try{o.push(...compute(sp))}catch(e){}});return o}};
addEventListener('hashchange',()=>{if(location.hash==='#roi')render()});const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>{ST.k='all';if(location.hash==='#roi')setTimeout(render,40)});
if(location.hash==='#roi')setTimeout(render,80);
})();
