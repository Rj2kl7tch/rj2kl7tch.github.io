(function(){
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,f1=x=>x.toFixed(1),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const NB=window.NBAH,F=window.NFLH,H=window.NHLH,D=window.NBAD,A=window.FA,PAR=window.PAR;
const SP=()=>$('sportsel').value,pid=P=>P.t+'|'+P.n;
const SN={nba:'NBA',nfl:'NFL',nhl:'NHL',wnba:'WNBA',mlb:'MLB'};
const offs=b=>{b.innerHTML='<div class="empty">This sport is in its off-season, so there is nothing to show yet.</div>'};
const isOff=sp=>sp==='wnba'||sp==='mlb';
const roster=sp=>sp==='nba'?D.players:sp==='nfl'?F.ND.players:H.HD.players;
const rows=(sp,P,k)=>{if(sp==='nba')return NB.logsOf(P,k,P.logs.length).map(x=>({key:x.d,v:x.v,opp:x.opp,home:!!x.home}));
  const m=sp==='nfl'?F.M[k]:H.M[k];return P.logs.map(l=>({key:l[0],v:m.g(l),opp:l[1],home:!!l[2]}))};
const hit=(v,line,side)=>side==='Over'?v>line:v<line;
const sq=(vals,line,side)=>vals.slice(-10).map(v=>`<i class="sq ${hit(v,line,side)?'g':'r'}" title="${v}"></i>`).join('');
const mcls=(sc,side)=>{const soft=sc>=21?1:sc<=11?-1:0,x=side==='Over'?soft:-soft;return x>0?'g':x<0?'r':'y'};
const OPN=[];let curBox=null;
function reg(sp,P,k){OPN.push({sp,id:pid(P),m:k});return OPN.length-1}
function card(sp,P,mk,line,right,body,ix){const a=A[sp];return `<article class="pc"><div class="podw"><span class="av" data-pk="?|${P.n}" style="${a.avs(P)}">${NB.initials(P.n)}</span><div><div class="nm"><button type="button" class="lname" data-tool="${ix}">${esc(P.n)}</button></div><div class="mu">${P.t} · ${esc(mk.l)} · line ${line}</div></div>${right}</div>${window.XT.bk(sp,P.n,mk.k,line)}${body}</article>`}
window.XT=window.XT||{};window.XT.openPlayer=(sp,id,m)=>{PAR.ret=location.hash.slice(1);F.openLeg({sp,id,m})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;const o=OPN[+b.dataset.tool];if(!o)return;PAR.ret=location.hash.slice(1);F.openLeg({sp:o.sp,id:o.id,m:o.m})});
const tabs=(id,items,cur)=>`<div class="scroll" id="${id}">${items.map(([k,l])=>`<button class="mk${k===cur?' on':''}" data-k="${k}" type="button">${esc(l)}</button>`).join('')}</div>`;
const segs=(id,items,cur)=>`<div class="segs" id="${id}" style="margin:8px 0">${items.map(([k,l])=>`<button class="seg${String(k)===String(cur)?' on':''}" data-k="${k}" type="button">${esc(l)}</button>`).join('')}</div>`;
const wire=(box,id,fn)=>{const el=box.querySelector('#'+id);if(el)el.onclick=e=>{const b=e.target.closest('[data-k]');if(b)fn(b.dataset.k)}};

/* ---------- 1. Streak finder ---------- */
const ST={side:'all',min:4,k:'all'};
function renderStreaks(){const sp=SP(),box=$('stkout');if(isOff(sp))return offs(box);OPN.length=0;const a=A[sp],mk=a.mk();if(ST.sp!==sp){ST.sp=sp;ST.k='all'}
  const out=[];a.pl().forEach(P=>mk.forEach(m=>{if(ST.k!=='all'&&ST.k!==m.k)return;const v=a.vals(P,m.k);if(!a.ok(P,m.k,v))return;const line=a.line(P,m.k);
    ['Over','Under'].forEach(side=>{if(ST.side!=='all'&&ST.side!==side)return;let n=0;for(let i=v.length-1;i>=0&&hit(v[i],line,side);i--)n++;if(n>=ST.min)out.push({P,m,v,line,side,n,sc:a.match(P,m.k),opp:a.opp(P)})})}));
  out.sort((x,y)=>y.n-x.n);const show=out.slice(0,40);
  box.innerHTML=tabs('stkm',[['all','All stats']].concat(mk.map(m=>[m.k,m.l])),ST.k)+segs('stks',[['all','Both'],['Over','Overs'],['Under','Unders']],ST.side)+segs('stkn',[3,4,5,6,8].map(n=>[n,n+'+ in a row']),ST.min)
   +`<h4>${out.length.toLocaleString()} active streaks</h4>`+(show.map(r=>card(sp,r.P,r.m,r.line,`<b class="hcn ${r.side==='Over'?'u':'d'}">${r.side} ×${r.n}</b>`,`<div class="frm"><span class="oc ${mcls(r.sc,r.side)}">vs ${r.opp} · rank <b>${Math.round(r.sc)}</b></span><span class="sqs">${sq(r.v,r.line,r.side)}</span></div>`,reg(sp,r.P,r.m.k))).join('')||'<div class="empty">No streaks that long. Try a shorter one.</div>')
   +'<p class="note">A streak is how many games in a row he has gone over (or under) today\'s line. Lines are the model\'s unless you pasted real ones. Streaks end all the time, so use them with the matchup.</p>';
  wire(box,'stkm',k=>{ST.k=k;renderStreaks()});wire(box,'stks',k=>{ST.side=k;renderStreaks()});wire(box,'stkn',k=>{ST.min=+k;renderStreaks()})}

/* ---------- 2. Teammate out boost ---------- */
const TM={team:null,out:null,sp:null};
function renderTeammate(){const sp=SP(),box=$('tmout');if(isOff(sp))return offs(box);OPN.length=0;const a=A[sp],gs=a.games(),teams=[...new Set(gs.flatMap(g=>[g.away,g.home]))].sort();
  if(TM.sp!==sp){TM.sp=sp;TM.team=teams[0]||null;TM.out=null}if(!teams.includes(TM.team))TM.team=teams[0]||null;
  const R=roster(sp).filter(P=>P.t===TM.team),last={};R.forEach(P=>{const ks=rows(sp,P,a.mk()[0].k).map(r=>r.key);last[pid(P)]=ks[ks.length-1]});
  const k0=a.mk()[0].k,keys={};R.forEach(P=>{keys[pid(P)]=new Set(rows(sp,P,k0).map(r=>r.key))});const all=new Set();Object.values(keys).forEach(s=>s.forEach(x=>all.add(x)));
  const miss={};R.forEach(P=>{miss[pid(P)]=[...all].filter(x=>!keys[pid(P)].has(x)).length});
  const likely=R.filter(P=>miss[pid(P)]>=2&&keys[pid(P)].size>=4);
  const pool=R.filter(P=>keys[pid(P)].size>=4).sort((x,y)=>(miss[pid(y)]>=2?miss[pid(y)]:0)-(miss[pid(x)]>=2?miss[pid(x)]:0)||(y.mp||y.gp||0)-(x.mp||x.gp||0));
  if(!TM.out||!pool.some(P=>pid(P)===TM.out))TM.out=pool[0]?pid(pool[0]):null;
  const OP=pool.find(P=>pid(P)===TM.out);let body='';
  if(OP){const ok=new Set(rows(sp,OP,a.mk()[0].k).map(r=>r.key)),res=[];
    R.filter(Q=>Q!==OP).forEach(Q=>a.mk().forEach(m=>{const rs=rows(sp,Q,m.k),v=rs.map(r=>r.v);if(!a.ok(Q,m.k,v))return;const w=rs.filter(r=>ok.has(r.key)),wo=rs.filter(r=>!ok.has(r.key));if(wo.length<2||w.length<2)return;const aw=avg(w.map(r=>r.v)),ao=avg(wo.map(r=>r.v));if(aw<=0)return;const line=a.line(Q,m.k);res.push({P:Q,m,aw,ao,nw:w.length,no:wo.length,d:(ao-aw)/aw,line,hitWo:wo.filter(r=>r.v>line).length})}));
    res.sort((x,y)=>y.d-x.d);const seen=new Set(),up=res.filter(r=>{const k=pid(r.P);if(seen.has(k))return false;seen.add(k);return true}).slice(0,12),dn=res.slice(-6).reverse().filter(r=>r.d<-.08);
    const c=(r,cl)=>card(sp,r.P,r.m,r.line,`<b class="hcn ${cl}">${r.d>=0?'+':''}${(r.d*100).toFixed(0)}%</b>`,`<div class="frm"><span>With ${esc(OP.n.split(' ').slice(-1)[0])}: <b>${f1(r.aw)}</b> (${r.nw} g)</span><span>Without: <b>${f1(r.ao)}</b> (${r.no} g)</span><span>Over ${r.line} without: <b>${r.hitWo}/${r.no}</b></span></div>`,reg(sp,r.P,r.m.k));
    body=`<h4 class="best">Gets a boost when ${esc(OP.n)} is out</h4>${up.map(r=>c(r,'u')).join('')||'<div class="empty">Not enough games without him yet.</div>'}`+(dn.length?`<h4 class="worst">Drops</h4>${dn.map(r=>c(r,'d')).join('')}`:'')}
  else body='<div class="empty">No roster found for this team.</div>';
  box.innerHTML=`<label class="f">Team<select id="tmteam" class="srch">${teams.map(t=>`<option${t===TM.team?' selected':''}>${t}</option>`).join('')}</select></label>
   <label class="f" style="margin-top:8px">If this player is out<select id="tmpl" class="srch">${pool.map(P=>`<option value="${esc(pid(P))}"${pid(P)===TM.out?' selected':''}>${esc(P.n)}${likely.includes(P)?'  (missed '+miss[pid(P)]+' team games)':''}</option>`).join('')}</select></label>${body}
   <p class="note">Compares each teammate's average in the games this player played versus the games he missed (same team games only, at least 2 each). Small samples swing a lot. "Missed games" are inferred from box scores, not an injury report, so check the real news.</p>`;
  $('tmteam').onchange=e=>{TM.team=e.target.value;TM.out=null;renderTeammate()};$('tmpl').onchange=e=>{TM.out=e.target.value;renderTeammate()}}

/* ---------- 3. Parlay builder ---------- */
const BL={n:3,style:'safe',res:null,busy:false};
const dec=o=>o>0?1+o/100:1+100/-o;
const bletter=s=>s>=90?'A+':s>=82?'A':s>=75?'A-':s>=68?'B+':s>=60?'B':s>=52?'B-':s>=44?'C+':s>=36?'C':'D';
function bgrade(probs){const n=probs.length,avgP=avg(probs),minP=Math.min(...probs),parts=[['Leg strength',clamp((avgP-.30)/.45*100,0,100),.5],['Weakest leg',clamp((minP-.30)/.45*100,0,100),.3],['Length',[100,100,100,85,70,55,40][Math.min(n,6)]||25,.2]],sc=Math.round(parts.reduce((a,p)=>a+p[1]*p[2],0));return{sc,letter:bletter(sc),parts}}
function buildParlay(){const sp=SP();BL.busy=true;renderBuilder();setTimeout(()=>{try{const c=window.XT.scan(sp).slice(0,36);
  c.forEach(x=>{const leg={k:'x',sp,id:x.id,m:x.m,line:x.line,side:x.lean,odds:-110},inf=F.legInfo(leg);x.info=inf;x.p=inf?F.legProb(leg,inf,500):0});
  const key=x=>x.style;const sc=BL.style==='safe'?x=>x.p:BL.style==='edge'?x=>x.p*clamp(x.z,0,3):x=>x.p*.6+clamp(x.z,0,3)/3*.4;
  const gs=new Set(),ps=new Set(),pick=[];c.filter(x=>x.info&&x.p>.5).sort((x,y)=>sc(y)-sc(x)).forEach(x=>{if(pick.length>=BL.n)return;const g=[x.info.t,x.info.opp].sort().join('@');if(gs.has(g)||ps.has(x.id))return;gs.add(g);ps.add(x.id);pick.push(x)});
  const probs=pick.map(x=>x.p),pAll=probs.reduce((a,b)=>a*b,1);
  BL.res={sp,pick,probs,pAll,gr:pick.length?bgrade(probs):null}}catch(e){BL.res={sp,pick:[],err:String(e)}}BL.busy=false;renderBuilder()},30)}
function renderBuilder(){const sp=SP(),box=$('blout');if(isOff(sp))return offs(box);OPN.length=0;if(BL.res&&BL.res.sp!==sp)BL.res=null;
  const r=BL.res;let out='';
  if(BL.busy)out='<div class="empty">Simulating the best edges…</div>';
  else if(r&&r.pick.length){const gcl=l=>/^A/.test(l)?'g':/^B/.test(l)?'l':/^C/.test(l)?'y':'o';
    out=`<div class="pc"><div class="evbig u"><span>${r.pick.length}-leg parlay</span><b>${(r.pAll*100).toFixed(1)}%</b><em>chance every leg hits (sim)</em></div><div class="sumline">Grade <span class="gr ${gcl(r.gr.letter)}">${r.gr.letter}</span> · avg leg <b>${(avg(r.probs)*100).toFixed(0)}%</b> · weakest <b>${(Math.min(...r.probs)*100).toFixed(0)}%</b></div></div>`
     +r.pick.map(x=>card(sp,x.P,{l:x.lab},x.line,`<b class="hcn ${x.lean==='Over'?'u':'d'}">${x.lean}</b>`,`<div class="frm"><span>Sim <b>${(x.p*100).toFixed(0)}%</b></span><span>Proj <b>${f1(x.pr)}</b></span><span>vs ${x.info.opp}</span><span class="sqs">${sq(x.v,x.line,x.lean)}</span></div>`,reg(sp,x.P,x.m))).join('')
     +`<button class="btn" type="button" style="width:100%" data-savebet="${esc(JSON.stringify({sp,type:'parlay',legs:String(r.pick.length),desc:r.pick.map(x=>x.P.n+' '+x.lean+' '+x.line+' '+x.lab).join(', ').slice(0,120),odds:''}))}">Save this parlay to My Bets</button>`}
  else if(r)out='<div class="empty">Could not find enough legs that clear 50%. Try fewer legs.</div>';
  box.innerHTML=`<p class="lead">Pick how many legs and what you want. I scan every player and market, simulate the best edges, and use one player per game so the legs stay independent.</p>`+segs('bln',[2,3,4,5,6].map(n=>[n,n+' legs']),BL.n)+segs('bls',[['safe','Safest'],['edge','Biggest edge'],['mix','Balanced']],BL.style)+`<button class="btn" id="blbuild" type="button" style="width:100%;margin:6px 0 12px">Build my parlay</button>${out}<p class="note">Built from the simulator's hit chance for each leg, with no odds or payouts involved. Lines are the model's. Research only, not a promise.</p>`;
  wire(box,'bln',k=>{BL.n=+k;renderBuilder()});wire(box,'bls',k=>{BL.style=k;renderBuilder()});$('blbuild').onclick=buildParlay;
  if($('bladd'))$('bladd').onclick=()=>{let n=0;r.pick.forEach(x=>{if(!PAR.has(sp,x.id,x.m)){PAR.legs.push(F.newLeg(sp,x.id,x.m));n++}});F.parSaveRefresh();$('blmsg').textContent=n+' legs added to My Parlay.'};
  if($('blgo'))$('blgo').onclick=()=>{location.hash='parlay'}}

/* ---------- 4. Correlated ideas ---------- */
const CR={res:null,sp:null};
function renderCorr(){const sp=SP(),box=$('crout');if(isOff(sp))return offs(box);OPN.length=0;
  if(CR.sp!==sp||!CR.res){box.innerHTML='<div class="empty">Looking for teammates whose props move together…</div>';setTimeout(()=>{try{CR.sp=sp;CR.res=corrCalc(sp)}catch(e){CR.res=[]}if(location.hash==='#corr')renderCorr()},30);return}
  const res=CR.res;box.innerHTML=`<p class="lead">Teammates whose props tend to hit in the same games. D # is the opponent's defense rank for that stat (1 = toughest, higher = softer). For each pair I count how often both went their way together this season, versus what you would expect if they were unrelated.</p>`
   +(res.map(p=>`<article class="pc"><div class="pair">${[p.a,p.b].map(x=>`<div class="podw"><span class="av" data-pk="${sp}|${x.P.n}" style="${A[sp].avs(x.P)}">${NB.initials(x.P.n)}</span><div><div class="nm"><button type="button" class="lname" data-tool="${reg(sp,x.P,x.m.k)}">${esc(x.P.n)}</button></div><div class="mu">${esc(x.m.l)} ${x.side} ${x.line}</div>${defChip(sp,x)}</div></div>`).join('')}</div>
     <div class="frm"><span>Both hit <b>${p.j}/${p.n}</b> (${Math.round(p.j/p.n*100)}%)</span><span>If unrelated <b>${Math.round(p.ind*100)}%</b></span><span class="oc ${p.lift>=.08?'g':p.lift<=-.05?'r':'y'}">${p.lift>=0?'+':''}${Math.round(p.lift*100)} pts</span></div>
     <div class="row2"><button class="btn alt" type="button" data-savebet="${esc(JSON.stringify({sp,type:'parlay',legs:'2',desc:[p.a,p.b].map(x=>x.P.n+' '+x.side+' '+x.line+' '+x.m.l).join(', ').slice(0,120),odds:''}))}">Save both as a parlay bet</button></div></article>`).join('')||'<div class="empty">No pairs with enough shared games yet.</div>')
   +'<p class="note">Based only on games both players played this season (at least 6). Sportsbooks may price same-game parlays differently, so check the payout. Past overlap is not a guarantee.</p><div id="crmsg" class="mu"></div>';
  box.querySelectorAll('[data-cadd]').forEach(b=>b.onclick=()=>{const p=CR.res[+b.dataset.cadd];let n=0;[p.a,p.b].forEach(x=>{if(!PAR.has(sp,pid(x.P),x.m.k)){PAR.legs.push(F.newLeg(sp,pid(x.P),x.m.k));n++}});F.parSaveRefresh();$('crmsg').textContent=n+' legs added to My Parlay.'})}
function defChip(sp,x){if(x.sc==null||isNaN(x.sc))return '';let o='';try{o=window.NFLH.legInfo({k:'x',sp,id:x.id,m:x.m.k,line:x.line,side:x.side,odds:-110}).opp||''}catch(e){}
  const n=Math.round(x.sc),N=sp==='nba'?30:32,c=n>=Math.round(N*.65)?'g':n<=Math.round(N*.35)?'r':'y',w=c==='g'?'soft':c==='r'?'tough':'avg';
  return `<div class="mu"><span class="oc ${c}">D #${n}</span> ${o?'vs '+esc(o)+' · ':''}${w} defense</div>`}
function corrCalc(sp){const c=window.XT.scan(sp).slice(0,sp==='nba'?150:120),by={};c.forEach(x=>{(by[x.P.t]=by[x.P.t]||[]).push(x)});const out=[];
  Object.values(by).forEach(L=>{L=L.slice(0,10);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const x=L[i],y=L[j];if(x.id===y.id)return;
    const rx=rows(sp,x.P,x.m),ry=rows(sp,y.P,y.m),my=new Map(ry.map(r=>[r.key,r.v])),sh=rx.filter(r=>my.has(r.key));if(sh.length<6)continue;
    let jt=0,ha=0,hb=0;sh.forEach(r=>{const a=hit(r.v,x.line,x.lean),b=hit(my.get(r.key),y.line,y.lean);if(a)ha++;if(b)hb++;if(a&&b)jt++});
    const ind=(ha/sh.length)*(hb/sh.length);out.push({a:{P:x.P,m:{k:x.m,l:x.lab},side:x.lean,line:x.line,sc:x.sc,id:x.id},b:{P:y.P,m:{k:y.m,l:y.lab},side:y.lean,line:y.line,sc:y.sc,id:y.id},j:jt,n:sh.length,ind,lift:jt/sh.length-ind,score:jt/sh.length})}});
  out.sort((p,q)=>q.score-p.score||q.lift-p.lift);const used=new Set(),fin=[];out.forEach(p=>{const ia=pid(p.a.P),ib=pid(p.b.P);if(used.has(ia)||used.has(ib))return;used.add(ia);used.add(ib);fin.push(p)});return fin.slice(0,14).map((p,i)=>(p.i=i,p))}

/* ---------- 5. Defense vs position ---------- */
const DV={k:null,sp:null};
const DVOPT={nba:()=>{const o=[];['G','F','C'].forEach(p=>[['pts','Pts'],['reb','Reb'],['ast','Ast'],['tpm','3PT']].forEach(([k,l])=>o.push([p+'|'+k,l+' vs '+p])));return o},
 nfl:()=>[['py','Pass yards'],['ptd','Pass TDs'],['ry','Rush yards'],['rcy_wr','Rec yds to WR'],['rcy_te','Rec yds to TE'],['rcy_rb','Rec yds to RB'],['rec_wr','Rec to WR'],['rec_te','Rec to TE'],['rec_rb','Rec to RB'],['qry','QB rush yards']],
 nhl:()=>[['g','Goals'],['a','Assists'],['pts','Points'],['sog','Shots'],['hits','Hits'],['blk','Blocks']]};
function renderDvp(){const sp=SP(),box=$('dvout');if(isOff(sp))return offs(box);const opt=DVOPT[sp]();if(DV.sp!==sp||!opt.some(o=>o[0]===DV.k)){DV.sp=sp;DV.k=opt[0][0]}
  let T;if(sp==='nba'){const[p,k]=DV.k.split('|');T=Object.entries(D.teams).map(([t,o])=>({t,v:o.pos[p][k],r:o.prk[p][k]}))}
  else{const d=sp==='nfl'?F.ND.teams:H.HD.teams;T=Object.entries(d).map(([t,o])=>({t,v:o.al[DV.k],r:o.rk[DV.k]}))}
  T=T.filter(x=>x.v!=null).sort((a,b)=>b.r-a.r);const play=new Set(A[sp].games().flatMap(g=>[g.away,g.home]));
  const row=x=>`<div class="dvr${play.has(x.t)?' pl':''}"><span class="rk ${x.r>=21?'g':x.r<=11?'r':'y'}">${x.r}</span><b>${x.t}</b><div class="bar"><i style="width:${clamp(x.v/Math.max(...T.map(z=>z.v))*100,3,100)}%"></i></div><span>${x.v.toFixed(1)}</span>${play.has(x.t)?'<em>plays today</em>':''}</div>`;
  box.innerHTML=tabs('dvm',opt,DV.k)+`<p class="lead">Average allowed per game. Rank ${T.length>30?'':''}1 is the toughest defense, ${Math.max(...T.map(x=>x.r))} is the softest. Green = soft matchup for the offense.</p>`+T.map(row).join('')+'<p class="note">NBA splits by the position of the player (G, F, C). NFL splits receiving by WR, TE and RB. Teams playing in the current slate are marked.</p>';
  wire(box,'dvm',k=>{DV.k=k;renderDvp()})}

/* ---------- 6. Pace & totals ---------- */
function renderPace(){const sp=SP(),box=$('pcout');if(isOff(sp))return offs(box);const g=gameRows(sp);g.sort((a,b)=>b.tot-a.tot);const unit=sp==='nhl'?'goals':'pts';
  paceOut(box,g,sp,unit)}
function gameRows(sp){let g=[];
  if(sp==='nba'){const lp=avg(Object.values(D.teams).map(t=>t.pace));g=D.games.map(x=>{const e=window.SIM.teamExp(D,x.away,x.home,false),A_=D.teams[x.away],B_=D.teams[x.home];return{x,aw:e.ea,hm:e.eb,tot:e.ea+e.eb,pace:e.gp,tag:e.gp>=lp+1.5?'Fast':e.gp<=lp-1.5?'Slow':'Average',note:`Pace rank ${A_.paceRk} / ${B_.paceRk} · league ${f1(lp)}`,time:x.tip}})}
  else if(sp==='nfl'){const T=F.ND.teams;g=F.ND.games.map(x=>{const a=T[x.away],b=T[x.home];if(!a||!b)return null;const aw=(a.pf+b.pa)/2,hm=(b.pf+a.pa)/2+1;const bk=x.total!=null?{tot:x.total,aw:x.total/2-(x.spread||0)/2,hm:x.total/2+(x.spread||0)/2}:null;return{x,aw,hm,tot:aw+hm,bk,tag:bk?(aw+hm>bk.tot+2?'Model Over':aw+hm<bk.tot-2?'Model Under':'In line'):'',note:bk?`Book total ${bk.tot} · spread ${x.spread>0?x.home+' -'+x.spread:x.spread<0?x.away+' '+x.spread:'PK'}`:'No book total',time:x.time}}).filter(Boolean)}
  else{const T=H.HD.teams;g=H.HD.games.map(x=>{const a=T[x.away],b=T[x.home];if(!a||!b)return null;const aw=(a.pf.g+b.al.g)/2,hm=(b.pf.g+a.al.g)/2+.1,tot=aw+hm;return{x,aw,hm,tot,tag:tot>=6.4?'High':tot<=5.4?'Low':'Average',note:'Goals per game for and against',time:x.time}}).filter(Boolean)}
  return g}
window.GROWS=gameRows;
function paceOut(box,g,sp,unit){
  box.innerHTML=`<p class="lead">Projected score for every game, from each team's pace, offense and defense.</p>`+g.map(r=>`<article class="pc"><div class="podw"><div><div class="nm">${r.x.away} @ ${r.x.home}</div><div class="mu">${r.time||''} · ${r.note}</div></div><b class="hcn ${/Over|Fast|High/.test(r.tag)?'u':/Under|Slow|Low/.test(r.tag)?'d':'n'}">${r.tag}</b></div>
   <div class="frm"><span>${r.x.away} <b>${f1(r.aw)}</b></span><span>${r.x.home} <b>${f1(r.hm)}</b></span><span>Total <b>${f1(r.tot)}</b> ${unit}</span>${r.pace?`<span>Pace <b>${f1(r.pace)}</b></span>`:''}</div>${window.XT.gl(sp,r.x.away,r.x.home)}</article>`).join('')
   +'<p class="note">Model estimates, not sportsbook lines (NFL shows the book total when we have it). Higher totals and faster pace mean more chances for player overs.</p>'}

/* ---------- 7. Minutes / usage tracker ---------- */
const RL={n:5};
function roleOf(sp,P){const L=P.logs;if(sp==='nba')return{u:'min',v:L.map(l=>l[0]),min:15};
  if(sp==='nhl')return{u:'min TOI',v:L.map(l=>l[9]),min:10};
  if(P.pos==='QB')return{u:'att',v:L.map(l=>l[6]),min:15};if(P.pos==='RB')return{u:'touches',v:L.map(l=>l[9]+l[13]),min:8};return{u:'targets',v:L.map(l=>l[13]),min:3}}
function oppMetrics(sp,P){if(sp==='nba')return[['Minutes',l=>l[0]],['Usage %',l=>l[8]],['Shots (FGA)',l=>l[12]],['3-point attempts',l=>l[13]],['Rebound chances',l=>l[15]],['Potential assists',l=>l[14]]];
  if(sp==='nhl')return[['Ice time (min)',l=>l[9]],['Shots on goal',l=>l[6]],['Hits',l=>l[7]],['Blocks',l=>l[8]],['Points',l=>l[5]]];
  if(P.pos==='QB')return[['Pass attempts',l=>l[6]],['Completions',l=>l[5]],['Rush attempts',l=>l[9]],['Red-zone passes',l=>l[17]!=null?l[17]:0]];
  if(P.pos==='RB')return[['Carries',l=>l[9]],['Targets',l=>l[13]],['Touches',l=>l[9]+l[13]],['Red-zone touches',l=>l[16]]];
  return[['Targets',l=>l[13]],['Target share %',l=>l[15]],['Red-zone targets',l=>l[16]],['Air yards',l=>l[19]]]}
function oppPanel(sp,P,n){const rows=oppMetrics(sp,P).map(([lab,g])=>{const v=P.logs.map(g).filter(x=>x!=null&&!isNaN(x));if(v.length<n+2)return'';const s=avg(v),l=avg(v.slice(-n)),d=l-s;return `<div class="spr"><span>${lab}</span><span><b>${f1(s)}</b> → <b>${f1(l)}</b> <small class="${d>=0?'u':'d'}">${d>=0?'+':''}${f1(d)} per game</small></span></div>`}).join('');
  return `<div class="rlx" hidden><div class="mu" style="margin:6px 0 2px">Season average → last ${n} games</div>${rows}</div>`}
function oppLine(sp,P,n){if(sp!=='nba')return'';const f=(g)=>{const v=P.logs.map(g);return avg(v.slice(-n))-avg(v)};const sh=f(l=>l[12]),rb=f(l=>l[15]),as=f(l=>l[14]),s=x=>(x>=0?'+':'')+x.toFixed(1);return `<div class="frm"><span>Shots <b class="${sh>=0?'u':'d'}">${s(sh)}</b></span><span>Rebound chances <b class="${rb>=0?'u':'d'}">${s(rb)}</b></span><span>Potential ast <b class="${as>=0?'u':'d'}">${s(as)}</b></span></div>`}
function renderRole(){const sp=SP(),box=$('rlout');if(isOff(sp))return offs(box);OPN.length=0;const a=A[sp],play=new Set(a.games().flatMap(g=>[g.away,g.home])),out=[];
  roster(sp).forEach(P=>{if(!play.has(P.t))return;const r=roleOf(sp,P),v=r.v.filter(x=>x!=null&&!isNaN(x));if(v.length<RL.n+3)return;const s=avg(v),l=avg(v.slice(-RL.n));if(s<r.min)return;out.push({P,u:r.u,s,l,d:l-s,p:(l-s)/s})});
  out.sort((x,y)=>y.p-x.p);const up=out.slice(0,12),dn=out.slice(-12).reverse().filter(x=>x.p<0);
  const c=(r,cl)=>{const mk0=a.mk()[0].k;return `<article class="pc"><div class="podw"><span class="av" data-pk="?|${r.P.n}" style="${a.avs(r.P)}">${NB.initials(r.P.n)}</span><div><div class="nm"><button type="button" class="lname" data-rlx aria-expanded="false">${esc(r.P.n)} ▾</button></div><div class="mu">${r.P.t}${r.P.pos?' · '+r.P.pos:''} · ${r.u}</div></div><b class="hcn ${cl}">${r.p>=0?'+':''}${(r.p*100).toFixed(0)}%</b></div><div class="frm"><span>Season <b>${f1(r.s)}</b></span><span>Last ${RL.n} <b>${f1(r.l)}</b></span><span>${r.d>=0?'+':''}${f1(r.d)} ${r.u}</span></div>${oppLine(sp,r.P,RL.n)}${oppPanel(sp,r.P,RL.n)}<div class="row2 rlx" hidden><button class="btn alt" type="button" data-tool="${reg(sp,r.P,mk0)}">Open graph &amp; sim</button></div></article>`};
  box.innerHTML=segs('rln',[3,5,10].map(n=>[n,'Last '+n]),RL.n)+`<p class="lead">${sp==='nba'?'Minutes':sp==='nhl'?'Ice time':'Targets, carries and attempts'} over the recent games versus the whole season. Tap a name to see the extra shots, rebound chances and potential assists.</p><h4 class="best">Role growing</h4>${up.map(r=>c(r,'u')).join('')||'<div class="empty">None.</div>'}<h4 class="worst">Role shrinking</h4>${dn.map(r=>c(r,'d')).join('')||'<div class="empty">None.</div>'}<p class="note">Only players in today's games. Shots, rebound chances and potential assists are tracked for NBA; NFL shows targets, carries and red-zone work; NHL shows shots and ice time. The green/red numbers are the change per game versus his season average.</p>`;
  box.querySelectorAll('[data-rlx]').forEach(bt=>bt.onclick=()=>{const card=bt.closest('.pc'),open=card.querySelector('.rlx').hidden;card.querySelectorAll('.rlx').forEach(x=>x.hidden=!open);bt.setAttribute('aria-expanded',open)});
  wire(box,'rln',k=>{RL.n=+k;renderRole()})}

/* ---------- 8+9. Splits & head-to-head ---------- */
const SX={q:'',sel:null,k:null,sp:null};
const dnum=s=>{const m=/^(\d\d)-(\d\d)$/.exec(s);if(!m)return null;const mo=+m[1],dd=+m[2];return Date.UTC(mo>=8?2026:2027,mo-1,dd)/864e5};
function renderSplit(){const sp=SP(),box=$('spout');if(isOff(sp))return offs(box);const a=A[sp],mk=a.mk();if(SX.sp!==sp){SX.sp=sp;SX.sel=null;SX.k=mk[0].k;SX.q=''}
  const q=SX.q.trim().toLowerCase(),R=roster(sp);
  let res=q?R.filter(P=>P.n.toLowerCase().includes(q)).slice(0,8):[];let body='';
  const P=SX.sel?R.find(p=>pid(p)===SX.sel):null;
  if(P){OPN.length=0;const rs=rows(sp,P,SX.k),line=a.line(P,SX.k),opp=a.opp?a.opp(P):null,m=mk.find(x=>x.k===SX.k);
    const grp=(L)=>L.length?`<b>${f1(avg(L.map(r=>r.v)))}</b> <small>${L.length} g · over ${L.filter(r=>r.v>line).length}</small>`:'<b>-</b>';
    const hm=rs.filter(r=>r.home),aw=rs.filter(r=>!r.home),vs=opp?rs.filter(r=>r.opp===opp):[];
    let rest='';if(sp!=='nfl'){const b2b=[],rd=[];rs.forEach((r,i)=>{if(!i)return;const g=dnum(r.key)-dnum(rs[i-1].key);(g<=1?b2b:rd).push(r)});rest=`<div class="spr"><span>Back-to-back (1 day)</span>${grp(b2b)}</div><div class="spr"><span>2+ days rest</span>${grp(rd)}</div>`}
    body=`<div class="pc"><div class="podw"><span class="av" data-pk="?|${P.n}" style="${a.avs(P)}">${NB.initials(P.n)}</span><div><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} · ${esc(m.l)} · line ${line}${opp?' · next vs '+opp:''}</div></div><button class="btn alt" type="button" data-tool="${reg(sp,P,SX.k)}">Graph</button></div>
     <div class="spr"><span>Season average</span>${grp(rs)}</div><div class="spr"><span>Last 5</span>${grp(rs.slice(-5))}</div><div class="spr"><span>Home</span>${grp(hm)}</div><div class="spr"><span>Away</span>${grp(aw)}</div>${rest}
     <div class="spr"><span>Head-to-head vs ${opp||'next opponent'}</span>${opp?grp(vs):'<b>-</b>'}</div>${vs.length?`<div class="mu" style="margin-top:6px">${vs.map(r=>`${r.key}: <b>${r.v}</b>`).join(' · ')}</div>`:''}</div>
     <p class="note">"over N" counts games above today's line. Head-to-head is this season only. Rest is days since his previous game in our data, so a missed game can look like extra rest.</p>`}
  box.innerHTML=`<input id="spq" class="srch" type="search" placeholder="Search player" value="${esc(SX.q)}" aria-label="Search player">${res.length&&!P?`<div class="splist">${res.map(p=>`<button type="button" class="seg" data-pid="${esc(pid(p))}">${esc(p.n)} <small>${p.t}</small></button>`).join('')}</div>`:''}${P?tabs('spm',mk.map(x=>[x.k,x.l]),SX.k):''}${P?'':'<div class="empty">Search a player to see his home/away, rest and head-to-head splits.</div>'}${body}`;
  $('spq').oninput=e=>{SX.q=e.target.value;SX.sel=null;const p=e.target.selectionStart;renderSplit();const i=$('spq');i.focus();try{i.setSelectionRange(p,p)}catch(_){}};
  box.querySelectorAll('[data-pid]').forEach(b=>b.onclick=()=>{SX.sel=b.dataset.pid;SX.q=R.find(p=>pid(p)===SX.sel).n;renderSplit()});
  wire(box,'spm',k=>{SX.k=k;renderSplit()})}

/* ---------- 10. My plays log ---------- */
const PL={tab:'all',list:[],K:'plays_v1'};
function plLoad(){try{PL.list=JSON.parse(localStorage.getItem(PL.K)||'[]')||[]}catch(e){PL.list=[]}}
function plSave(){try{localStorage.setItem(PL.K,JSON.stringify(PL.list));return true}catch(e){return false}}
const profit=p=>p.res==='W'?p.u*(dec(p.odds)-1):p.res==='L'?-p.u:0;
const stat=L=>{const d=L.filter(p=>p.res!=='pending'),w=d.filter(p=>p.res==='W').length,l=d.filter(p=>p.res==='L').length,ps=d.filter(p=>p.res==='P').length,pr=d.reduce((a,p)=>a+profit(p),0),st=d.filter(p=>p.res!=='P').reduce((a,p)=>a+p.u,0);return{w,l,ps,pr,roi:st?pr/st:0,n:L.length,open:L.length-d.length}};
const sgn=x=>(x>=0?'+':'')+x.toFixed(2);
function renderPlays(){const box=$('plout');plLoad();const L=PL.list.filter(p=>PL.tab==='all'||p.sp===PL.tab),s=stat(L);
  const sps=['nba','nfl','nhl','wnba','mlb'].map(k=>({k,s:stat(PL.list.filter(p=>p.sp===k))})).filter(x=>x.s.n);
  box.innerHTML=tabs('plt',[['all','All sports']].concat(Object.entries(SN)),PL.tab)
  +`<div class="pc"><div class="evgrid"><div><span>Record</span><b>${s.w}-${s.l}${s.ps?'-'+s.ps:''}</b></div><div><span>Units</span><b class="${s.pr>=0?'u':'d'}">${sgn(s.pr)}</b></div><div><span>ROI</span><b class="${s.roi>=0?'u':'d'}">${(s.roi*100).toFixed(1)}%</b></div></div>${s.open?`<div class="mu" style="margin-top:6px">${s.open} pending</div>`:''}
   ${sps.length>1&&PL.tab==='all'?`<div class="splist" style="margin-top:8px">${sps.map(x=>`<span class="oc ${x.s.pr>=0?'g':'r'}">${SN[x.k]} ${x.s.w}-${x.s.l} · ${sgn(x.s.pr)}u</span>`).join('')}</div>`:''}</div>
  <form id="plf" class="pc"><b>Log a play</b><div class="form" style="grid-template-columns:1fr 1fr;margin-top:8px">
   <label class="f">Sport<select id="pls" class="srch">${Object.entries(SN).map(([k,l])=>`<option value="${k}"${(PL.tab===k||(PL.tab==='all'&&SP()===k))?' selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Side<select id="plside" class="srch"><option>Over</option><option>Under</option><option>Other</option></select></label></div>
   <label class="f" style="margin-top:8px">Play<input id="pld" class="srch" type="text" placeholder="e.g. Jalen Johnson Over 8.5 rebounds" maxlength="90"></label>
   <div class="form" style="grid-template-columns:1fr 1fr;margin-top:8px"><label class="f">Odds<input id="plo" class="srch" type="text" inputmode="numeric" value="-110"></label><label class="f">Units<input id="plu" class="srch" type="text" inputmode="decimal" value="1"></label></div>
   <button class="btn" type="submit" style="width:100%;margin-top:10px">Add play</button><div id="plm" class="mu"></div></form>`
  +(L.slice().reverse().map(p=>{const i=PL.list.indexOf(p);return `<article class="pc"><div class="podw"><div><div class="nm">${esc(p.d)}</div><div class="mu">${SN[p.sp]} · ${p.side} · ${p.odds>0?'+':''}${p.odds} · ${p.u}u · ${p.day}</div></div><b class="hcn ${p.res==='W'?'u':p.res==='L'?'d':'n'}">${p.res==='pending'?'Open':p.res==='W'?'Win '+sgn(profit(p)):p.res==='L'?'Loss '+sgn(profit(p)):'Push'}</b></div>
   <div class="segs" style="margin-top:8px">${[['W','Win'],['L','Loss'],['P','Push'],['pending','Open']].map(([k,l])=>`<button class="seg${p.res===k?' on':''}" type="button" data-r="${i}|${k}">${l}</button>`).join('')}<button class="seg" type="button" data-del="${i}">Delete</button></div></article>`}).join('')||'<div class="empty">No plays logged yet.</div>')
  +'<p class="note">Saved only on this device and browser. Clearing site data erases it. Units × the odds you enter decide the profit.</p>';
  wire(box,'plt',k=>{PL.tab=k;renderPlays()});
  $('plf').onsubmit=e=>{e.preventDefault();const d=$('pld').value.trim(),o=parseInt($('plo').value,10),u=parseFloat($('plu').value);if(!d||!isFinite(o)||Math.abs(o)<100||!(u>0)){$('plm').textContent='Add a description, American odds like -110 or +150, and units above 0.';return}
    PL.list.push({sp:$('pls').value,side:$('plside').value,d,odds:o,u,res:'pending',day:new Date().toISOString().slice(0,10)});if(!plSave()){$('plm').textContent='Could not save on this device.';return}renderPlays()};
  box.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const[i,k]=b.dataset.r.split('|');PL.list[+i].res=k;plSave();renderPlays()});
  box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{PL.list.splice(+b.dataset.del,1);plSave();renderPlays()})}


/* ---------- First basket results (NBA) ---------- */
const FBR={q:'',all:false,data:null};
function renderFbRes(){const box=$('fbres');if(!box)return;if(!FBR.data){try{FBR.data=JSON.parse($('fbresdata').textContent)}catch(e){FBR.data=[]}}
  const L=FBR.data.slice().sort((a,b)=>b.d.localeCompare(a.d)),q=FBR.q.trim().toLowerCase(),cnt={};
  FBR.data.forEach(x=>{const c=cnt[x.p]=cnt[x.p]||{n:0,t:x.t};c.n++});
  const top=Object.entries(cnt).sort((a,b)=>b[1].n-a[1].n).slice(0,12),tot=FBR.data.length;
  const rows=L.filter(x=>!q||(x.p+' '+x.a+' '+x.h+' '+x.t).toLowerCase().includes(q)),show=FBR.all?rows:rows.slice(0,25);
  box.innerHTML=`<h4>Who scored first in every game</h4><p class="mu">First made field goal, ${tot} games this season.</p>
   <div class="pc"><b>Most first baskets</b>${top.map(([n,c],i)=>`<div class="spr"><span>${i+1}. ${esc(n)} <small>${c.t}</small></span><b>${c.n}</b></div>`).join('')}</div>
   <input id="fbq" class="srch" type="search" placeholder="Search player or team" value="${esc(FBR.q)}" aria-label="Search first baskets" style="margin:10px 0">
   ${show.map(x=>`<div class="spr fbr"><span><b>${esc(x.p)}</b> <small>${x.t} · ${x.s}-pt${x.as?' · ast '+esc(x.as):''}</small></span><span class="mu">${x.a} @ ${x.h}<br>${x.d.slice(5)}</span></div>`).join('')||'<div class="empty">No games match.</div>'}
   ${!FBR.all&&rows.length>25?'<button class="btn alt" id="fbmore" type="button" style="width:100%;margin-top:8px">Show all '+rows.length+' games</button>':''}`;
  $('fbq').oninput=e=>{FBR.q=e.target.value;const p=e.target.selectionStart;renderFbRes();const i=$('fbq');i.focus();try{i.setSelectionRange(p,p)}catch(_){}};
  if($('fbmore'))$('fbmore').onclick=()=>{FBR.all=true;renderFbRes()}}

window.XT=window.XT||{};
window.XT.fbGames=(A,H)=>{if(!FBR.data){try{FBR.data=JSON.parse($('fbresdata').textContent)}catch(e){FBR.data=[]}}
  const blk=T=>{const L=FBR.data.filter(x=>x.a===T||x.h===T).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,12),mine=L.filter(x=>x.t===T).length;
    return `<div class="pc"><b>${T}: who made the first basket</b><div class="mu">${T} scored first in ${mine} of the last ${L.length} games</div>${L.map(x=>{const opp=x.a===T?x.h:x.a,at=x.a===T?'@':'vs';return `<div class="spr fbr"><span><b>${esc(x.p)}</b> <small>${x.t}${x.t===T?' ✓':''} · ${x.s}-pt${x.as?' · ast '+esc(x.as):''}</small></span><span class="mu">${x.d.slice(5)} ${at} ${opp}</span></div>`}).join('')||'<div class="empty">No games yet.</div>'}</div>`};
  return `<h5>Who actually made the first basket (each team's recent games)</h5>${blk(A)}${blk(H)}`};
if(location.hash==='#fb'){const g=$('fbgame');if(g)g.dispatchEvent(new Event('change'))}


/* ---------- My Top Plays ---------- */
const TPL={data:null,open:{}};
function renderTop(){const box=$('topout');if(!box)return;
  if(!TPL.data){try{TPL.data=JSON.parse($('topdata').textContent)}catch(e){TPL.data=[]}}
  const L=TPL.data.slice().sort((a,b)=>b.id-a.id),RC=L,w=RC.filter(p=>p.res==='W').length,l=RC.filter(p=>p.res==='L').length,ps=RC.filter(p=>p.res==='P').length,pe=RC.filter(p=>p.res==='pending').length,dec=w+l;
  let st=0,sk='';for(const p of RC){if(p.res==='pending')continue;if(!sk)sk=p.res;if(p.res===sk)st++;else break}
  const rec=`<div class="tprec"><div class="tpbig"><b>${w}-${l}${ps?'-'+ps:''}</b><span>Record</span></div><div><b>${dec?Math.round(w/dec*100)+'%':'–'}</b><span>Win rate</span></div><div><b>${sk?sk+st:'–'}</b><span>Streak</span></div><div><b>${pe}</b><span>Pending</span></div><div><b>${window.HIST?window.HIST.clvSum(RC):'–'}</b><span>Beat close</span></div></div>`;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const chip=r=>r==='W'?'<span class="tpst w"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><circle cx="12" cy="12" r="11" fill="#22c55e"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg> WIN</span>':r==='L'?'<span class="tpst l">LOSS</span>':r==='P'?'<span class="tpst p">PUSH</span>':'<span class="tpst">PENDING</span>';
  box.innerHTML=rec+L.map(p=>`<article class="tpc${p.res==='W'?' tpw':''}" data-id="${p.id}"><div class="tph"><div><div class="tpsp">${p.sp.toUpperCase()} · ${esc(p.date.slice(5))}</div><h3 data-plm="${({'receiving yards':'rcy','receptions':'rec','passing yards':'py','rushing yards':'ry','pass tds':'ptd','points':'pts','rebounds':'reb','assists':'ast','threes':'tpm'})[String(p.mkt).toLowerCase()]||''}" data-plsp="${p.sp}">${esc(p.player)} ${esc(p.side)} ${p.line}</h3><div class="mu">${esc(p.mkt)} · ${p.team} ${p.home?'vs':'@'} ${p.opp} · ${esc(p.time||'')}${p.odds?' · '+esc(p.odds):''}${p.actlab?' · Final: '+esc(p.actlab):''}</div></div>${chip(p.res)}</div>
  <div class="tpch">${(p.chips||[]).map(c=>`<div><span>${esc(c[0])}</span><b>${esc(c[1])}</b></div>`).join('')}</div>
  ${window.HIST?window.HIST.clvChip(p):''}<div class="tpd"><pre>${esc(p.discord)}</pre></div>
  ${(p.pics||[]).length?`<div class="tppics">${p.pics.map(x=>`<figure><img src="${x.u}" alt="${esc(x.c)}" data-zoom="1"><figcaption>${esc(x.c)} · tap to zoom</figcaption></figure>`).join('')}</div>`:''}</article>`).join('')||'<p class="mu">No plays yet.</p>';
  box.onclick=e=>{const im=e.target.closest('img[data-zoom]');if(!im)return;const o=document.createElement('div');o.className='tpbox';o.innerHTML='<button type="button" class="tpx" aria-label="Close">×</button><div class="tpz"><img alt=""></div>';o.querySelector('img').src=im.src;const z=o.querySelector('.tpz');o.querySelector('img').onclick=ev=>{ev.stopPropagation();z.classList.toggle('big')};o.querySelector('.tpx').onclick=()=>o.remove();o.onclick=ev=>{if(ev.target===o)o.remove()};document.body.appendChild(o)}}

const R={'#fb':renderFbRes,'#topplays':renderTop,'#streaks':renderStreaks,'#teammate':renderTeammate,'#builder':renderBuilder,'#corr':renderCorr,'#dvp':renderDvp,'#pace':renderPace,'#role':renderRole,'#psplit':renderSplit};
const run=()=>{const f=R[location.hash];if(f)f()};
addEventListener('hashchange',run);$('sportsel').addEventListener('change',()=>setTimeout(()=>{CR.res=null;BL.res=null;run()},60));run();
/* ---------- Look: fonts + graph styles ---------- */
const FONTS=[['Inter','Inter'],['Poppins','Poppins'],['Space Grotesk','Space Grotesk'],['Manrope','Manrope'],['Sora','Sora'],['Outfit','Outfit'],['Rubik','Rubik'],['Montserrat','Montserrat'],['Barlow Condensed','Barlow Condensed'],['Oswald','Oswald'],['Chakra Petch','Chakra Petch']];
const GSL=[['pro','Pro'],['classic','Classic'],['sharp','Sharp'],['thin','Thin'],['lolli','Lollipop'],['dots','Dots'],['outline','Outline'],['glow','Glow'],['fade','Fade']];
const lsg=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const curFont=()=>10;
const curGS=()=>{const s=lsg('gstyle','pro');return GSL.some(g=>g[0]===s)?s:'classic'};
const applyFont=i=>{document.documentElement.style.setProperty('--font',`'${FONTS[i][1]}',system-ui,-apple-system,Segoe UI,Roboto,sans-serif`)};
applyFont(curFont());
let gid=0;
function gsApply(svg,st){svg.querySelectorAll('.gsx').forEach(e=>e.remove());const nh=svg.classList.contains('nhchart');
  svg.querySelectorAll('rect').forEach(r=>{if(!(r.classList.contains('bg')||r.classList.contains('br')||(nh&&r.getAttribute('rx')==='3')))return;
    if(!r.dataset.o)r.dataset.o=JSON.stringify({x:+r.getAttribute('x'),w:+r.getAttribute('width'),rx:r.getAttribute('rx'),f:r.getAttribute('fill')});
    const o=JSON.parse(r.dataset.o),h=+r.getAttribute('height'),y=+r.getAttribute('y');
    r.setAttribute('x',o.x);r.setAttribute('width',o.w);r.setAttribute('rx',o.rx||0);r.style.cssText='';if(o.f)r.setAttribute('fill',o.f);
    if(st==='pro'){r.setAttribute('rx',5);r.style.fill=r.classList.contains('bg')||(nh&&/g\)|var\(--g/.test(o.f||''))?'#22dd91':'#f05a45';return}if(st==='classic'||h<=0)return;const col=getComputedStyle(r).fill,cx=o.x+o.w/2,NS='http://www.w3.org/2000/svg';
    const mk=(tag,at)=>{const e=document.createElementNS(NS,tag);e.setAttribute('class','gsx');for(const k in at)e.setAttribute(k,at[k]);return e};
    if(st==='sharp')r.setAttribute('rx',0);
    else if(st==='thin'){const nw=o.w*.45;r.setAttribute('x',o.x+(o.w-nw)/2);r.setAttribute('width',nw)}
    else if(st==='lolli'||st==='dots'){const rad=nh?7:12,cy=nh?y:y+9;if(st==='lolli'){r.setAttribute('x',cx-1.8);r.setAttribute('width',3.6);r.setAttribute('rx',1.8)}else r.style.opacity=0;r.after(mk('circle',{cx,cy,r:rad,fill:col}))}
    else if(st==='outline'){r.style.fill='none';r.style.stroke=col;r.style.strokeWidth='2.2px'}
    else if(st==='glow'){r.style.filter=`drop-shadow(0 0 5px ${col})`}
    else if(st==='fade'){const id='gsf'+(++gid),d=mk('defs',{}),lg=document.createElementNS(NS,'linearGradient');lg.setAttribute('id',id);lg.setAttribute('x1',0);lg.setAttribute('x2',0);lg.setAttribute('y1',0);lg.setAttribute('y2',1);[[0,1],[1,.3]].forEach(([p,op])=>{const s=document.createElementNS(NS,'stop');s.setAttribute('offset',p);s.setAttribute('stop-color',col);s.setAttribute('stop-opacity',op);lg.appendChild(s)});d.appendChild(lg);svg.appendChild(d);r.style.fill=`url(#${id})`}
  })}
let gq=false;const gsRun=()=>{const st=curGS();document.querySelectorAll('.chart:not(.gsmini) svg:not(.prochart), svg.nhchart').forEach(s=>{if(s.dataset.gs===st)return;s.dataset.gs=st;gsApply(s,st)})};
new MutationObserver(()=>{if(gq)return;gq=true;requestAnimationFrame(()=>{gq=false;gsRun()})}).observe(document.body,{childList:true,subtree:true});
function lookSettings(){const box=$('setout');if(!box)return;const g=curGS(),old=box.querySelector('#lookbox');if(old)old.remove();
  const d=document.createElement('div');d.id='lookbox';
  d.innerHTML=`<h3 class="lookh">Graph style</h3><div class="gsgrid">${GSL.map(([k,l],i)=>`<button type="button" class="gsb${k===g?' on':''}" data-gs="${k}" aria-pressed="${k===g}"><div class="chart gsmini"><svg viewBox="0 0 100 60" aria-hidden="true">${[[8,.55,'bg'],[27,.8,'bg'],[46,.4,'br'],[65,.9,'bg'],[84,.3,'br']].map(([x,hh,c])=>`<rect class="${c}" x="${x-6}" y="${(56-hh*50).toFixed(1)}" width="12" height="${(hh*50).toFixed(1)}" rx="2"/>`).join('')}<line x1="0" x2="100" y1="30" y2="30" class="ln"/></svg></div><b>${i+1}. ${l}</b></button>`).join('')}</div>`;
  box.appendChild(d);d.querySelectorAll('.gsmini svg').forEach((s,i)=>{s.dataset.gs=GSL[i][0];gsApply(s,GSL[i][0])});
  d.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{lss('gstyle',b.dataset.gs);document.querySelectorAll('svg[data-gs]').forEach(s=>{if(!s.closest('.gsmini'))delete s.dataset.gs});gsRun();lookSettings()})}
if(window.XT){const _rs=window.XT.renderSet;window.XT.renderSet=function(){_rs.apply(this,arguments);lookSettings()}}

window.TOOLS={rows,corrCalc};
})();
