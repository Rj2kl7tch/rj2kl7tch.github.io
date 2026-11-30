(function(){
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,f1=x=>x.toFixed(1);
const NB=window.NBAH,F=window.NFLH,H=window.NHLH,D=window.NBAD;
const t12=t=>{if(!/^\d\d:\d\d$/.test(t))return t;let[h,m]=t.split(':').map(Number);const s=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+s};
const A={
 nba:{mk:()=>NB.MKTS.map(([k,l])=>({k,l})),pl:()=>D.players.filter(P=>P.mp>=15&&NB.gameOf(P.t)),vals:(P,k)=>NB.logsOf(P,k,40).map(x=>x.v),line:(P,k)=>NB.lineOf(P,k),proj:(P,k)=>NB.projOf(P,k),match:(P,k)=>NB.mscore(P,k),opp:P=>NB.oppOf(P.t),games:()=>D.games.map(g=>({away:g.away,home:g.home,time:g.tip})),ok:(P,k,v)=>v.length>=6&&avg(v)>=({pts:8,reb:2.5,ast:2.5,tpm:1.2,pra:12,pr:10,pa:10,ra:5,stl:.8,blk:.8,tov:1.2,stocks:1.5}[k]||1),avs:P=>NB.avs(P),tm:P=>P.t},
 nfl:{mk:()=>F.MK.filter(k=>!F.M[k].td).map(k=>({k,l:F.M[k].l})),pl:()=>F.ND.players,vals:(P,k)=>F.vals(P,F.M[k]),line:(P,k)=>F.lineOf(P,F.M[k]),proj:(P,k)=>F.proj(P,F.M[k]),match:(P,k)=>F.oppRank(P,F.M[k]),opp:P=>F.oppOf(P.t),games:()=>F.ND.games.map(g=>({away:g.away,home:g.home,time:t12(g.time)})),ok:(P,k,v)=>F.M[k].pos.includes(P.pos)&&v.length>=4&&avg(v)>=(F.M[k].st>=2?5:.9)&&!!F.gameOf(P.t),avs:P=>F.avs(P.t),tm:P=>P.t},
 nhl:{mk:()=>H.MK.map(k=>({k,l:H.M[k].l})),pl:()=>H.HD.players,vals:(P,k)=>H.vals(P,H.M[k]),line:(P,k)=>H.lineOf(P,H.M[k]),proj:(P,k)=>H.proj(P,H.M[k]),match:(P,k)=>H.oppRank(P,H.M[k]),opp:P=>H.oppOf(P.t),games:()=>H.HD.games,ok:(P,k,v)=>v.length>=8&&avg(v)>=H.PMIN[k],avs:P=>H.avs(P.t),tm:P=>P.t}};
window.FA=A;
const SP=()=>$('sportsel').value,id=P=>P.t+'|'+P.n;
const DEF=()=>({mk:[],games:[],q:'',sides:['Over','Under'],mat:[],win:10,min:0,sort:'hit',shown:30,open:{}});
let S=null,SPN=null,CANDS=[],ROWS=[];
const key=sp=>'finder_'+sp;
function load(sp){S=DEF();try{const t=JSON.parse(localStorage.getItem(key(sp))||'null');if(t)Object.assign(S,t,{shown:30,open:{}})}catch(e){}}
function build(sp){const a=A[sp];CANDS=[];const mk=a.mk();a.pl().forEach(P=>mk.forEach(m=>{const v=a.vals(P,m.k);if(!a.ok(P,m.k,v))return;const line=a.line(P,m.k);CANDS.push({P,m,v,line,pr:a.proj(P,m.k),sc:a.match(P,m.k),opp:a.opp(P)})}))}
const cat=(sc,side)=>{const soft=sc>=21?1:sc<=11?-1:0;const x=side==='Over'?soft:-soft;return x>0?'fav':x<0?'unf':'neu'};
const hr=(v,line,side,w)=>{const l=v.slice(-w);return l.length?l.filter(x=>side==='Over'?x>line:x<line).length/l.length:0};
function rows(){const sp=SP(),a=A[sp],gs=a.games(),gset=new Set(S.games.map(i=>gs[i]).filter(Boolean).flatMap(g=>[g.away,g.home]));const q=S.q.trim().toLowerCase();
  const out=[];CANDS.forEach(c=>{if(S.mk.length&&!S.mk.includes(c.m.k))return;if(S.games.length&&!gset.has(c.P.t))return;if(q&&!c.P.n.toLowerCase().includes(q))return;
    S.sides.forEach(side=>{const mc=cat(c.sc,side);if(S.mat.length&&!S.mat.includes(mc))return;const h=hr(c.v,c.line,side,S.win);if(h*100<S.min)return;
      out.push({...c,side,mc,h,h5:hr(c.v,c.line,side,5),h10:hr(c.v,c.line,side,10),h20:hr(c.v,c.line,side,20),lean:c.pr>=c.line?'Over':'Under'})})});
  const rk={hit:(x,y)=>y.h-x.h||y.sc*(y.side==='Over'?1:-1)-x.sc*(x.side==='Over'?1:-1),match:(x,y)=>(y.sc-x.sc)*(x.side==='Over'?1:-1),edge:(x,y)=>Math.abs(y.pr-y.line)-Math.abs(x.pr-x.line)};
  return out.sort(rk[S.sort]||rk.hit)}
const sec=(k,title,sum,body)=>`<details class="fsec" data-k="${k}"${S.open[k]?' open':''}><summary><span>${title}</span><em>${sum||''}</em></summary><div class="fbody">${body}</div></details>`;
const chk=(grp,val,lab,on)=>`<label class="fchk"><input type="checkbox" data-g="${grp}" value="${esc(val)}"${on?' checked':''}><span>${lab}</span></label>`;
function render(){const sp=SP(),box=$('fnout');if((sp==='wnba'||sp==='mlb')){box.innerHTML='<div class="empty">This sport is in its off-season.</div>';return}
  if(SPN!==sp){SPN=sp;load(sp);build(sp)}
  const a=A[sp],gs=a.games(),mk=a.mk();ROWS=rows();
  const mlab={fav:'Favorable',neu:'Neutral',unf:'Unfavorable'};
  box.innerHTML=`<div class="fhead"><b>Current filters</b><button type="button" id="frs" class="lk">Reset ↺</button></div>
  <input id="fq" class="srch" type="search" placeholder="Search player" value="${esc(S.q)}" aria-label="Search player" style="margin:8px 0">
  ${sec('p','Props',S.mk.length?S.mk.length+' selected':'All',`<div class="fgrid">${mk.map(m=>chk('mk',m.k,esc(m.l),S.mk.includes(m.k))).join('')}</div>`)}
  ${sec('g','Games',S.games.length?S.games.length+' selected':'All',gs.map((g,i)=>chk('games',i,`${g.away} @ ${g.home} <small>${g.time}</small>`,S.games.includes(i))).join(''))}
  ${sec('o','Over/Under',S.sides.length===2?'Both':S.sides[0]||'None',['Over','Under'].map(s=>chk('sides',s,s,S.sides.includes(s))).join(''))}
  ${sec('m','Opponent Matchup',S.mat.length?S.mat.map(x=>mlab[x]).join(', '):'Any',['fav','neu','unf'].map(x=>chk('mat',x,`<i class="dot ${x}"></i>${mlab[x]}`,S.mat.includes(x))).join('')+'<p class="mu">Favorable is measured for the side you pick: a soft defense helps an over, a tough defense helps an under.</p>')}
  ${sec('h','Hit Rate',`L${S.win}: ${S.min}%+`,`<div class="segs" id="fwin">${[5,10,20].map(w=>`<button type="button" class="seg${S.win===w?' on':''}" data-w="${w}">L${w}</button>`).join('')}</div><label class="sl"><span>Minimum hit rate <b id="fminv">${S.min}%</b></span><input id="fmin" type="range" min="0" max="100" step="10" value="${S.min}"></label>`)}
  ${sec('s','Sort by','',`<div class="segs" id="fsort">${[['hit','Hit rate'],['match','Matchup'],['edge','Biggest edge']].map(([k,l])=>`<button type="button" class="seg${S.sort===k?' on':''}" data-s="${k}">${l}</button>`).join('')}</div>`)}
  <div class="fbar"><button type="button" class="btn alt" id="fsave">Save filters</button><button type="button" class="btn" id="fshow">Show ${ROWS.length.toLocaleString()} results</button></div><div id="fmsg" class="mu"></div><div id="fres"></div>`;
  box.querySelectorAll('.fsec').forEach(d=>d.addEventListener('toggle',()=>{S.open[d.dataset.k]=d.open}));
  box.querySelectorAll('input[data-g]').forEach(i=>i.onchange=()=>{const g=i.dataset.g;let v=i.value;if(g==='games')v=+v;const arr=S[g],ix=arr.indexOf(v);if(i.checked&&ix<0)arr.push(v);if(!i.checked&&ix>=0)arr.splice(ix,1);S.shown=30;upd()});
  $('fq').oninput=e=>{S.q=e.target.value;S.shown=30;upd()};
  $('fwin').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;S.win=+b.dataset.w;render()};
  $('fmin').oninput=e=>{S.min=+e.target.value;$('fminv').textContent=S.min+'%';upd()};
  $('fsort').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;S.sort=b.dataset.s;render()};
  $('frs').onclick=()=>{const o=S.open;S=DEF();S.open=o;try{localStorage.removeItem(key(sp))}catch(e){}render()};
  $('fsave').onclick=()=>{try{localStorage.setItem(key(sp),JSON.stringify(S));$('fmsg').textContent='Filters saved on this device.'}catch(e){$('fmsg').textContent='Could not save here.'}};
  $('fshow').onclick=()=>$('fres').scrollIntoView({behavior:'smooth'});
  list()}
function upd(){ROWS=rows();$('fshow').textContent='Show '+ROWS.length.toLocaleString()+' results';list()}
function list(){const sp=SP(),a=A[sp],res=$('fres'),show=ROWS.slice(0,S.shown),lab={fav:'g',neu:'y',unf:'r'};
  res.innerHTML=`<h4>${ROWS.length.toLocaleString()} props</h4>`+(show.map((r,i)=>`<article class="pc frow"><div class="podw"><span class="av" data-pk="?|${r.P.n}" style="${a.avs(r.P)}">${NB.initials(r.P.n)}</span><div><div class="nm"><button type="button" class="lname" data-open="${i}">${esc(r.P.n)} ›</button> <small class="mu">(${a.tm(r.P)})</small></div><div class="podp" style="margin:2px 0 0;font-size:16px"><b class="${r.side==='Over'?'ov':'un'}">${r.side} ${r.line}</b> ${esc(r.m.l)}</div></div>${NB.starBtn(sp,id(r.P),r.m.k)}</div>
   <div class="frm"><span class="oc ${lab[r.mc]}">Opp rank <b>${Math.round(r.sc)}</b> ${r.opp}</span><span>L5 <b>${Math.round(r.h5*100)}%</b></span><span>L10 <b>${Math.round(r.h10*100)}%</b></span><span>L20 <b>${Math.round(r.h20*100)}%</b></span><span>Proj <b>${f1(r.pr)}</b></span><span class="fsim" data-i="${i}"></span></div></article>`).join('')||'<div class="empty">No props match. Loosen a filter.</div>')+(ROWS.length>S.shown?'<div class="row2"><button class="btn alt" id="fmore" type="button">Show more</button></div>':'');
  res.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const r=show[+b.dataset.open];window.PAR.ret='finder';F.openLeg({sp,id:id(r.P),m:r.m.k})});
  const mo=$('fmore');if(mo)mo.onclick=()=>{S.shown+=30;list()};
  setTimeout(()=>{res.querySelectorAll('.fsim').forEach(el=>{const r=show[+el.dataset.i];if(!r||!el.isConnected)return;try{const leg={sp,id:id(r.P),m:r.m.k,line:r.line,side:r.side},p=F.legProb(leg,F.legInfo(leg),600);el.innerHTML='Sim <b>'+Math.round(p*100)+'%</b>'}catch(e){}})},20)}
addEventListener('hashchange',()=>{if(location.hash==='#finder'){if(SPN===SP())build(SPN);render()}});
$('sportsel').addEventListener('change',()=>setTimeout(()=>{if(location.hash==='#finder')render()},60));
if(location.hash==='#finder')render();
})();
