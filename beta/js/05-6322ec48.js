/* +EV props: sim probability at the book's own line vs the best posted price */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ST={sp:'all',min:0,sort:'ev',rows:null,busy:false};
const dec=o=>o>0?1+o/100:1+100/-o,imp=o=>o>0?100/(o+100):-o/(-o+100),fp=o=>o>0?'+'+o:''+o;
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
function nv(e,side){const ps=e.bk.filter(r=>r[1]!=null&&r[2]!=null).map(r=>{const o=imp(r[1]),u=imp(r[2]);return(side==='Over'?o:u)/(o+u)});return ps.length?ps.reduce((a,b)=>a+b,0)/ps.length:null}
function compute(done){const F=window.NFLH,X=window.XT;ST.busy=true;
  const jobs=[];['nba','nfl','nhl'].forEach(sp=>{try{X.scan(sp).forEach(c=>{const e=X.bookFor(sp,c.P.n,c.m);if(e&&e.l!=null)jobs.push({sp,c,e})})}catch(err){console.error(err)}});
  const rows=[];let i=0;const N=1500;
  const step=()=>{const t0=Date.now();
    while(i<jobs.length&&Date.now()-t0<40){const{sp,c,e}=jobs[i++];
      try{const leg={k:'x',sp,id:c.id,m:c.m,line:e.l,side:'Over',odds:-110},info=F.legInfo(leg);if(!info)continue;
        const pO=F.legProb(leg,info,N);let pU=(e.l%1===0)?F.legProb(Object.assign({},leg,{side:'Under'}),info,N):1-pO;
        [['Over',pO,e.o,e.ob],['Under',pU,e.u,e.ub]].forEach(([side,p,o,b])=>{if(o==null||p==null)return;const ev=p*dec(o)-1;
          rows.push({id:c.id,m:c.m,sp,name:c.P.n,team:c.P.t,opp:info.opp,home:!!info.home,lab:c.lab,side,line:e.l,odds:o,book:b,p,nv:nv(e,side),ev,nb:e.n,pr:c.pr})})}catch(err){}}
    const pg=$('evprog');if(pg)pg.textContent='Running 1,500 sims per prop… '+Math.round(i/jobs.length*100)+'%';
    if(i<jobs.length)setTimeout(step,0);else{ST.rows=rows;ST.busy=false;done()}};
  setTimeout(step,20)}
function view(){const out=$('evout');if(!out)return;
  if(!ST.rows){out.innerHTML='<div class="empty" id="evprog">Running sims…</div>';return}
  let L=ST.rows.filter(r=>(ST.sp==='all'||r.sp===ST.sp)&&r.ev>=ST.min/100);
  const key={ev:r=>r.ev,p:r=>r.p,edge:r=>r.p-(r.nv||0)}[ST.sort];L.sort((a,b)=>key(b)-key(a));
  const tot=ST.rows.filter(r=>ST.sp==='all'||r.sp===ST.sp).length,seg=(arr,k,cur)=>arr.map(([v,l])=>`<button type="button" class="seg${cur===v?' on':''}" data-${k}="${v}">${l}</button>`).join('');
  const head=`<div class="segs" style="margin:8px 0">${seg([['all','All'],['nba','NBA'],['nfl','NFL'],['nhl','NHL']],'sp',ST.sp)}</div><div class="segs" style="margin:8px 0">${seg([[0,'Any +EV'],[5,'5%+'],[10,'10%+'],[20,'20%+']],'min',ST.min)}</div><div class="segs" style="margin:8px 0">${seg([['ev','Best EV'],['p','Highest chance'],['edge','Biggest edge']],'sort',ST.sort)}</div>
  <p class="lead">${L.length} of ${tot} priced props show an edge. EV is what a $1 bet is expected to return over the long run: the simulator's chance times the best price posted, minus the stake. The biggest edges are where the model and the books disagree most, so check injuries and minutes before trusting one.</p>`;
  const cards=L.slice(0,60).map((r,ix)=>{const edge=r.nv==null?null:(r.p-r.nv)*100;
    return`<article class="pc"><div class="nm">${esc(r.name)} <small class="mu">${esc(r.team)} ${r.home?'vs':'@'} ${esc(r.opp)} · ${SPN[r.sp]}</small></div>
    <div class="evrow"><b class="${r.side==='Over'?'u':'d'}">${r.side} ${r.line} ${esc(r.lab)}</b><span>${fp(r.odds)} <i>${esc(r.book||'')}</i></span><span class="oc ${r.ev>=.1?'g':r.ev>=.03?'y':r.ev>=0?'o':'r'}">EV ${r.ev>=0?'+':''}${(r.ev*100).toFixed(0)}%</span></div>
    <div class="evgrid" style="grid-template-columns:repeat(4,1fr)"><div><span>Sim chance</span><b>${(r.p*100).toFixed(0)}%</b></div><div><span>Books say</span><b>${r.nv==null?'-':(r.nv*100).toFixed(0)+'%'}</b></div><div><span>Edge</span><b>${edge==null?'-':(edge>=0?'+':'')+edge.toFixed(0)+' pts'}</b></div><div><span>$10 bet</span><b>${r.ev>=0?'+':'-'}$${Math.abs(r.ev*10).toFixed(2)}</b></div></div>
    <div class="mu" style="margin-top:6px">Projection ${r.pr==null?'-':(+r.pr).toFixed(1)} vs book line ${r.line} · ${r.nb} book${r.nb===1?'':'s'}</div>
    </article>`}).join('');
  ST.shown=L.slice(0,60);out.innerHTML=head+(cards||'<div class="empty">No props clear that bar right now.</div>')+(L.length>60?`<p class="mu">Showing the top 60.</p>`:'')}
document.addEventListener('click',e=>{const b=e.target.closest('#pg-ev [data-sp],#pg-ev [data-min],#pg-ev [data-sort]');if(!b)return;
  if(b.dataset.sp)ST.sp=b.dataset.sp;if(b.dataset.min!=null)ST.min=+b.dataset.min;if(b.dataset.sort)ST.sort=b.dataset.sort;view()});


document.addEventListener('click',e=>{const b=e.target.closest('[data-evshare]');if(!b||!ST.shown)return;const r=ST.shown[+b.dataset.evshare];if(!r)return;
  const X=window.XT,sp=r.sp,tile=(/background:linear-gradient\(135deg,(#[0-9a-fA-F]{3,6})/.exec(X.av(sp,{t:r.team,n:r.name}))||[])[1]||'#444',ini=(r.name.split(' ').map(w=>w[0]).join('').slice(0,2)||'').toUpperCase();
  const edge=r.nv==null?null:(r.p-r.nv)*100,u=X.poster('+EV PROP',SPN[sp]+' · simulator vs the best book price',[{name:r.name,ini,tile,play:r.side+' '+r.line+' '+r.lab,sub:r.team+' '+(r.home?'vs':'@')+' '+r.opp+' · '+fp(r.odds)+' '+(r.book||''),big:'EV '+(r.ev>=0?'+':'')+(r.ev*100).toFixed(0)+'%',col:r.side==='Over'?'#16a34a':'#e11d48'}],
    ['Projection '+(r.pr==null?'-':(+r.pr).toFixed(1))+' vs book line '+r.line+' · '+r.nb+' book'+(r.nb===1?'':'s')],[['Simulator chance',(r.p*100).toFixed(0)+'%','#16a34a'],['Books imply',r.nv==null?'-':(r.nv*100).toFixed(0)+'%'],['Edge',edge==null?'-':(edge>=0?'+':'')+edge.toFixed(0)+' pts','#16a34a'],['$10 bet',(r.ev>=0?'+':'-')+'$'+Math.abs(r.ev*10).toFixed(2),r.ev>=0?'#16a34a':'#e11d48']]);
  X.imgModal(u,'ev-'+r.name.toLowerCase().replace(/[^a-z]+/g,'-')+'.png')});
/* alt-line ladder: sim chance and break-even price at lines around the book line */
const amer=p=>{if(p<=0.001)return'+9999';if(p>=.999)return'-9999';const o=p>=.5?-Math.round(p/(1-p)*100):Math.round((1-p)/p*100);return o>0?'+'+o:''+o};
function ladder(box,k){const[sp,id,m,ln]=k.split('~'),line=+ln,F=window.NFLH;
  const step=line>=100?10:line>=30?5:line>=12?2:1,leg={k:'x',sp,id,m,line,side:'Over',odds:-110};
  let info;try{info=F.legInfo(leg)}catch(e){}if(!info){box.textContent='No sim available.';return}
  const e=window.XT.bookFor(sp,id.split('|')[1],m),rungs=[-3,-2,-1,0,1,2,3].map(i=>+(line+i*step).toFixed(1)).filter(x=>x>0);
  const rows=rungs.map(L=>{const lg=Object.assign({},leg,{line:L}),pO=F.legProb(lg,info,1500),pU=(L%1===0)?F.legProb(Object.assign({},lg,{side:'Under'}),info,1500):1-pO,main=Math.abs(L-line)<.01;
    const cell=(p)=>`<td class="${p>=.6?'evhi':''}">${(p*100).toFixed(0)}%<small>need ${amer(p)}</small></td>`;
    return`<tr${main?' class="evmain"':''}><td style="text-align:left"><b>${L}</b>${main?'<small>book line</small>':''}</td>${cell(pO)}${cell(pU)}</tr>`});
  box.innerHTML=`<div class="tw"><table style="min-width:0"><thead><tr><th style="text-align:left">Line</th><th>Over</th><th>Under</th></tr></thead><tbody>${rows.join('')}</tbody></table></div><p class="mu" style="margin:6px 0 0">Simulator chance at each line, with the break-even price under it. If your book pays better than that price on an alternate line, that rung is +EV. Alternate-line prices are not loaded here, so check them in your book app.</p>`}
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('evl')||!d.open||d.dataset.done)return;d.dataset.done='1';const box=d.querySelector('.evlb');setTimeout(()=>{try{ladder(box,d.dataset.k)}catch(err){box.textContent='Could not run the ladder.'}},20)},true);
function run(){if(location.hash!=='#ev')return;if(window.XT&&window.XT.ODDS_OFF){location.replace('#home');return}if(ST.rows){view();return}if(ST.busy)return;view();compute(view)}
addEventListener('hashchange',run);run();
})();
