(function(){
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,f1=x=>x.toFixed(1);
const NB=window.NBAH,F=window.NFLH,H=window.NHLH,D=window.NBAD;
const t12=t=>{if(!/^\d\d:\d\d$/.test(t))return t;let[h,m]=t.split(':').map(Number);const s=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+s};
const AD={
 nba:{n:'NBA',mk:()=>NB.MKTS.slice(0,5).map(([k,l])=>({k,l})),pl:()=>D.players.filter(P=>P.mp>=18&&NB.gameOf(P.t)),vals:(P,k)=>NB.logsOf(P,k,40).map(x=>x.v),line:(P,k)=>NB.lineOf(P,k),proj:(P,k)=>NB.projOf(P,k),
  info:P=>{const g=NB.gameOf(P.t);return{opp:NB.oppOf(P.t),home:g.home===P.t,time:g.tip}},match:(P,k)=>NB.mscore(P,k),grade:NB.grade,games:()=>D.games.map(g=>({away:g.away,home:g.home,time:g.tip})),ok:(P,k,v)=>v.length>=6&&avg(v)>=({pts:8,reb:2.5,ast:2.5,tpm:1.2,pra:12}[k]||2),avs:P=>NB.avs(P)},
 nfl:{n:'NFL',mk:()=>['py','ry','rcy','rec'].map(k=>({k,l:F.M[k].l})),pl:()=>F.ND.players,vals:(P,k)=>F.vals(P,F.M[k]),line:(P,k)=>F.lineOf(P,F.M[k]),proj:(P,k)=>F.proj(P,F.M[k]),
  info:P=>{const g=F.gameOf(P.t);return{opp:F.oppOf(P.t),home:g.home===P.t,time:t12(g.time)}},match:(P,k)=>F.oppRank(P,F.M[k]),grade:F.grade,games:()=>F.ND.games.map(g=>({away:g.away,home:g.home,time:t12(g.time)})),
  ok:(P,k,v)=>F.M[k].pos.includes(P.pos)&&v.length>=4&&avg(v)>=(F.M[k].st>=2?5:.9)&&!!F.gameOf(P.t),avs:P=>F.avs(P.t)},
 nhl:{n:'NHL',mk:()=>H.MK.map(k=>({k,l:H.M[k].l})),pl:()=>H.HD.players,vals:(P,k)=>H.vals(P,H.M[k]),line:(P,k)=>H.lineOf(P,H.M[k]),proj:(P,k)=>H.proj(P,H.M[k]),
  info:P=>{const g=H.gameOf(P.t);return{opp:H.oppOf(P.t),home:g.home===P.t,time:g.time}},match:(P,k)=>H.oppRank(P,H.M[k]),grade:H.grade,games:()=>H.HD.games,ok:(P,k,v)=>v.length>=8&&avg(v)>=H.PMIN[k],avs:P=>H.avs(P.t)}};
const SP=()=>$('sportsel').value;
const id=P=>P.t+'|'+P.n;
const gcl=g=>g[0]==='A'?'g':g[0]==='B'?'l':g[0]==='C'?'y':g[0]==='D'?'o':'r';
function prob(sp,P,k,line,side,N){const leg={sp,id:id(P),m:k,line,side},info=F.legInfo(leg);return F.legProb(leg,info,N||1000)}
const initials=NB.initials,star=(sp,P,k)=>NB.starBtn(sp,id(P),k);
const sqs=(v,line)=>{const l=v.slice(-10);return`<span class="sq">${Array.from({length:10},(_,i)=>{const x=l[i-(10-l.length)];return x!=null?`<i class="${x>line?'h':''}"></i>`:'<i class="n"></i>'}).join('')}</span>`};
function offs(box,sp,t){box.innerHTML=`<div class="empty">${t||'This sport is in its off-season, so there is nothing to show yet.'}</div>`}
/* ---------- Three to Watch ---------- */
let TW=[];
function renderThree(){const sp=SP(),box=$('thout');if((sp==='wnba'||sp==='mlb'))return offs(box);box.innerHTML='<div class="empty">Finding the three best spots…</div>';
  setTimeout(()=>{const seen=new Set(),top=[];window.XT.pod(sp).forEach(c=>{if(top.length<3&&!seen.has(c.id)){seen.add(c.id);top.push(c)}});TW=top;
    box.innerHTML=top.map((c,i)=>{const P=c.P,A=AD[sp],g=A.grade(c.sc);return`<article class="pc tw"><div class="podh"><span class="pbadge">#${i+1}</span><span class="podsc"><b>${c.score}</b>/100</span></div>
      <div class="podw"><span class="av" style="${window.XT.av(sp,P)}">${initials(P.n)}</span><div><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} ${c.info.home?'vs':'@'} ${c.info.opp} · ${P.pos||''}</div></div>${star(sp,P,c.m)}</div>
      <div class="podp"><b class="${c.lean==='Over'?'ov':'un'}">${c.lean} ${c.line}</b> ${esc(c.lab)}</div>
      <div class="hit"><span>L10</span>${sqs(c.v,c.line)}<span class="hr ${c.h/c.n>=.6?'h':c.h/c.n>=.4?'m':'l'}">${c.h}/${c.n}</span><span>Matchup <span class="gr ${gcl(g)}">${g}</span> <small>D #${Math.round(c.sc)}</small></span></div>
      <div class="mu">${c.info.opp} defense vs this stat: #${Math.round(c.sc)} of ${sp==='nba'?30:32} (1 = toughest)</div>
      <div class="mu">Sim chance ${(c.p*100).toFixed(0)}% · projection ${c.pr.toFixed(1)}</div>${window.XT.bk(sp,P.n,c.m,c.line,c.lean)}${window.XT.miniBars(c.v,c.line,c.lean)}${window.XT.bt(c.v,c.line,c.lean)}</article>`}).join('')+'<div class="row2"><button class="btn" id="twshare" type="button">Make shareable card</button></div><div id="twimg"></div>';
    $('twshare').onclick=()=>{const rows=top.map(c=>({name:c.P.n,ini:initials(c.P.n),tile:(/#[0-9a-fA-F]{3,6}/.exec(window.XT.av(sp,c.P))||['#444'])[0],play:c.lean+' '+c.line+' '+c.lab,sub:c.P.t+' '+(c.info.home?'vs':'@')+' '+c.info.opp+' · L10 '+c.h+'/'+c.n,big:(c.p*100).toFixed(0)+'%',col:c.lean==='Over'?'#16a34a':'#e11d48'}));
      $('twimg').innerHTML='<img class="shimg" alt="Share card" src="'+window.XT.poster("TONIGHT'S 3 TO WATCH",AD[sp].n+' · simulator chance for each play',rows,[])+'"><p class="mu">Press and hold the image to save it. 1080x1350.</p>'}},30)}
/* ---------- Compare ---------- */
const CP={a:'',b:'',k:null,sp:null};
function renderCompare(){const sp=SP(),box=$('cmpout');if((sp==='wnba'||sp==='mlb'))return offs(box);const A=AD[sp],mk=A.mk();
  if(CP.sp!==sp){CP.sp=sp;CP.k=mk[0].k;const ps=A.pl().slice().sort((x,y)=>(y.mp||y.toi||0)-(x.mp||x.toi||0));CP.a=ps[0]?ps[0].n:'';CP.b=ps[1]?ps[1].n:''}
  const names=[...new Set(A.pl().map(p=>p.n))].sort();
  box.innerHTML=`<datalist id="cmpdl">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist><div class="scroll" id="cmpmk">${mk.map(m=>`<button class="mk${m.k===CP.k?' on':''}" data-k="${m.k}" type="button">${esc(m.l)}</button>`).join('')}</div>
   <div class="cmpin"><input id="cmpa" list="cmpdl" class="srch" placeholder="Player 1" value="${esc(CP.a)}" aria-label="Player 1"><input id="cmpb" list="cmpdl" class="srch" placeholder="Player 2" value="${esc(CP.b)}" aria-label="Player 2"></div><div id="cmpres"></div>`;
  box.querySelectorAll('#cmpmk .mk').forEach(b=>b.onclick=()=>{CP.k=b.dataset.k;renderCompare()});
  const go=()=>{CP.a=$('cmpa').value;CP.b=$('cmpb').value;cmpRes()};$('cmpa').onchange=go;$('cmpb').onchange=go;cmpRes()}
function cmpRes(){const sp=SP(),A=AD[sp],k=CP.k,out=$('cmpres'),find=n=>A.pl().find(p=>p.n.toLowerCase()===n.trim().toLowerCase());
  const a=find(CP.a),b=find(CP.b);if(!a||!b){out.innerHTML='<div class="empty">Pick two players from the list.</div>';return}
  const S=P=>{const v=A.vals(P,k),line=A.line(P,k),pr=A.proj(P,k),side=pr>=line?'Over':'Under',i=A.info(P),p=prob(sp,P,k,line,side,1500),l10=v.slice(-10),h=l10.filter(x=>side==='Over'?x>line:x<line).length,g=A.grade(A.match(P,k));return{P,v,line,pr,side,i,p,h,n:l10.length,g,sea:avg(v),l10a:avg(l10),l5:avg(v.slice(-5))}};
  const x=S(a),y=S(b),row=(lab,fa,fb,va,vb,lo)=>{const w=va===vb?0:((va>vb)!==!!lo?1:-1);return`<tr><td class="${w===1?'gd':''}">${fa}</td><td class="lb">${lab}</td><td class="${w===-1?'gd':''}">${fb}</td></tr>`};
  out.innerHTML=`<div class="tw"><table class="cmp"><thead><tr><th>${esc(a.n)}<small>${a.t} ${x.i.home?'vs':'@'} ${x.i.opp}</small></th><th></th><th>${esc(b.n)}<small>${b.t} ${y.i.home?'vs':'@'} ${y.i.opp}</small></th></tr></thead><tbody>
   ${row('Line',x.line,y.line,0,0)}${row('Projection',f1(x.pr),f1(y.pr),x.pr,y.pr)}${row('Lean',x.side,y.side,0,0)}${row('Sim chance',(x.p*100).toFixed(0)+'%',(y.p*100).toFixed(0)+'%',x.p,y.p)}${row('Last 10 hit',x.h+'/'+x.n,y.h+'/'+y.n,x.n?x.h/x.n:0,y.n?y.h/y.n:0)}${row('Season avg',f1(x.sea),f1(y.sea),x.sea,y.sea)}${row('L10 avg',f1(x.l10a),f1(y.l10a),x.l10a,y.l10a)}${row('L5 avg',f1(x.l5),f1(y.l5),x.l5,y.l5)}${row('Matchup grade',x.g,y.g,A.match(a,k),A.match(b,k))}</tbody></table></div>
   <div class="row2">${star(sp,a,k)}<span class="mu" style="align-self:center">Tap the save icon on either one to save it to My Bets</span>${star(sp,b,k)}</div><p class="note">Green marks the better number in each row. Sim chance is for each player's own lean (over or under).</p>`}
/* ---------- Slate ---------- */
const SL={g:'0',sp:null};
function renderSlate(){const sp=SP(),box=$('slout');if((sp==='wnba'||sp==='mlb'))return offs(box);const A=AD[sp],gs=A.games();if(SL.sp!==sp){SL.sp=sp;SL.g='0'}
  box.innerHTML=`<select id="slg" aria-label="Game">${gs.map((g,i)=>`<option value="${i}"${String(i)===SL.g?' selected':''}>${g.away} @ ${g.home} · ${g.time}</option>`).join('')}</select><div id="slres"><div class="empty">Scoring this game's props…</div></div>`;
  $('slg').onchange=e=>{SL.g=e.target.value;renderSlate()};
  setTimeout(()=>{const g=gs[+SL.g];if(!g)return;const mk=A.mk(),c=[];
    A.pl().filter(P=>P.t===g.away||P.t===g.home).forEach(P=>mk.forEach(m=>{const v=A.vals(P,m.k);if(!A.ok(P,m.k,v))return;const line=A.line(P,m.k),pr=A.proj(P,m.k),sd=Math.max(.8,Math.sqrt(avg(v.map(z=>(z-avg(v))**2))));c.push({P,m,v,line,pr,side:pr>=line?'Over':'Under',z:Math.abs(pr-line)/sd})}));
    c.sort((p,q)=>q.z-p.z);const top=c.slice(0,14);top.forEach(r=>{r.p=prob(sp,r.P,r.m.k,r.line,r.side,10000);const l=r.v.slice(-10);r.h=l.filter(x=>r.side==='Over'?x>r.line:x<r.line).length;r.n=l.length;r.g=A.grade(A.match(r.P,r.m.k))});
    top.sort((p,q)=>q.p-p.p);
    $('slres').innerHTML=top.length?`<p class="lead">Best props in ${g.away} @ ${g.home}, ranked by simulator chance.</p>${window.XT.gl(sp,g.away,g.home)}`+top.map(r=>`<article class="pc"><div class="podw"><span class="av" style="${A.avs(r.P)}">${initials(r.P.n)}</span><div><div class="nm">${esc(r.P.n)}</div><div class="mu">${r.P.t} · ${esc(r.m.l)}</div></div>${star(sp,r.P,r.m.k)}</div><div class="podp"><b class="${r.side==='Over'?'ov':'un'}">${r.side} ${r.line}</b> <span class="mu">proj ${f1(r.pr)}</span></div>${window.XT.bk(sp,r.P.n,r.m.k,r.line,r.side)}<div class="hit"><span>L10</span>${sqs(r.v,r.line)}<span class="hr ${r.h/r.n>=.6?'h':r.h/r.n>=.4?'m':'l'}">${r.h}/${r.n}</span><span>Sim <b>${(r.p*100).toFixed(0)}%</b></span><span class="gr ${gcl(r.g)}">${r.g}</span></div></article>`).join(''):'<div class="empty">No props qualify in this game.</div>'},30)}
/* ---------- Hot & Cold ---------- */
const HC={k:'all',sp:null,n:5};
function renderHot(){const sp=SP(),box=$('hotout');if((sp==='wnba'||sp==='mlb'))return offs(box);const A=AD[sp],mk=A.mk();if(HC.sp!==sp){HC.sp=sp;HC.k='all'}
  const rows=[];A.pl().forEach(P=>mk.forEach(m=>{if(HC.k!=='all'&&HC.k!==m.k)return;const v=A.vals(P,m.k);if(!A.ok(P,m.k,v)||v.length<HC.n+4)return;const s=avg(v),l=avg(v.slice(-HC.n));if(s<=0)return;rows.push({P,m,v,s,l,d:(l-s)/s})}));
  const seen=new Set(),pick=(arr)=>{const o=[];arr.forEach(r=>{const key=id(r.P);if(o.length<10&&!seen.has(key)){seen.add(key);o.push(r)}});return o};
  const hot=pick(rows.slice().sort((a,b)=>b.d-a.d)),cold=pick(rows.slice().sort((a,b)=>a.d-b.d));
  const card=(r,c)=>`<article class="pc"><div class="podw"><span class="av" style="${A.avs(r.P)}">${initials(r.P.n)}</span><div><div class="nm">${esc(r.P.n)}</div><div class="mu">${r.P.t} · ${esc(r.m.l)}</div></div><b class="hcn ${c}">${r.d>=0?'+':''}${(r.d*100).toFixed(0)}%</b></div><div class="hit"><span>L${HC.n}</span><span class="mu"><b>${f1(r.l)}</b> vs season <b>${f1(r.s)}</b></span>${star(sp,r.P,r.m.k)}</div></article>`;
  box.innerHTML=`<div class="scroll" id="hkm"><button class="mk${HC.k==='all'?' on':''}" data-k="all" type="button">All stats</button>${mk.map(m=>`<button class="mk${m.k===HC.k?' on':''}" data-k="${m.k}" type="button">${esc(m.l)}</button>`).join('')}</div>
   <div class="segs" id="hkn" style="margin:10px 0"><button class="seg${HC.n===3?' on':''}" data-n="3" type="button">Last 3</button><button class="seg${HC.n===5?' on':''}" data-n="5" type="button">Last 5</button><button class="seg${HC.n===10?' on':''}" data-n="10" type="button">Last 10</button></div>
   <h4 class="best">Hot, above their season average</h4>${hot.map(r=>card(r,'u')).join('')||'<div class="empty">None qualify.</div>'}<h4 class="worst">Cold, below their season average</h4>${cold.map(r=>card(r,'d')).join('')||'<div class="empty">None qualify.</div>'}<p class="note">Compares each player's recent average to his season average. A hot streak can cool off, so check the matchup too.</p>`;
  box.querySelectorAll('#hkm .mk').forEach(b=>b.onclick=()=>{HC.k=b.dataset.k;renderHot()});box.querySelectorAll('#hkn .seg').forEach(b=>b.onclick=()=>{HC.n=+b.dataset.n;renderHot()})}
const R={'#three':renderThree,'#compare':renderCompare,'#slate':renderSlate};
const run=()=>{const f=R[location.hash];if(f)f()};
addEventListener('hashchange',run);$('sportsel').addEventListener('change',()=>setTimeout(run,60));run();
})();
