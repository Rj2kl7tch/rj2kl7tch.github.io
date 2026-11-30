(function(){
const ND=JSON.parse(document.getElementById('nfldata').textContent);
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,f1=x=>x.toFixed(1),ord=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
const gameOf=t=>ND.games.find(g=>g.away===t||g.home===t),oppOf=t=>{const g=gameOf(t);return g.away===t?g.home:g.away};
const TCOL={ARI:['#97233f','#fff'],ATL:['#a71930','#fff'],BAL:['#241773','#9e7c0c'],BUF:['#00338d','#c60c30'],CAR:['#0085ca','#fff'],CHI:['#0b162a','#c83803'],CIN:['#fb4f14','#fff'],CLE:['#311d00','#ff3c00'],DAL:['#003594','#869397'],DEN:['#fb4f14','#002244'],DET:['#0076b6','#b0b7bc'],GB:['#203731','#ffb612'],HOU:['#03202f','#a71930'],IND:['#002c5f','#fff'],JAX:['#006778','#d7a22a'],KC:['#e31837','#ffb81c'],LA:['#003594','#ffd100'],LAC:['#0080c6','#ffc20e'],LV:['#000000','#a5acaf'],MIA:['#008e97','#fc4c02'],MIN:['#4f2683','#ffc62f'],NE:['#002244','#c60c30'],NO:['#101820','#d3bc8d'],NYG:['#0b2265','#a71930'],NYJ:['#125740','#fff'],PHI:['#004c54','#a5acaf'],PIT:['#101820','#ffb612'],SEA:['#002244','#69be28'],SF:['#aa0000','#b3995d'],TB:['#d50a0a','#34302b'],TEN:['#0c2340','#4b92db'],WAS:['#5a1414','#ffb612'],WSH:['#5a1414','#ffb612']};
const avs=t=>{const c=TCOL[t]||['#444','#fff'];return`background:linear-gradient(135deg,${c[0]} 55%,${c[1]} 56%);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)`};
const initials=n=>{const p=n.replace(/[.']/g,'').split(' ');return(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase()};
const L=(ND.lg);
const alk=(P,m)=>{const a=m.al;return typeof a==='function'?a(P):a};
const M={
 py:{l:'Pass Yds',pos:['QB'],g:l=>l[3],al:'py',st:5},
 ptd:{l:'Pass TDs',pos:['QB'],g:l=>l[4],al:'ptd',st:.5,cnt:1},
 cmp:{l:'Completions',pos:['QB'],g:l=>l[5],al:'cmp',st:1},
 ry:{l:'Rush Yds',pos:['RB','QB'],g:l=>l[8],al:P=>P.pos==='QB'?'qry':'ry',st:2.5},
 car:{l:'Carries',pos:['RB'],g:l=>l[9],al:'ry',st:1},
 rcy:{l:'Rec Yds',pos:['WR','TE','RB'],g:l=>l[12],al:P=>'rcy_'+P.pos.toLowerCase(),st:2.5},
 rec:{l:'Receptions',pos:['WR','TE','RB'],g:l=>l[11],al:P=>'rec_'+P.pos.toLowerCase(),st:.5},
 rr:{l:'Rush+Rec Yds',pos:['RB'],g:l=>l[8]+l[12],al:P=>['ry','rcy_rb'],st:2.5},
 tgt:{l:'Targets',pos:['WR','TE','RB'],g:l=>l[13],al:P=>'rec_'+P.pos.toLowerCase(),st:1},
 td:{l:'Anytime TD',pos:['RB','WR','TE'],g:l=>l[10]+l[14],al:P=>P.pos==='RB'?'ry':'rec_'+P.pos.toLowerCase(),st:1,td:1}};
const MK=Object.keys(M).filter(k=>k!=='tgt');
const keys=(P,m)=>{const a=alk(P,m);return Array.isArray(a)?a:[a]};
const oppRatio=(P,m)=>{const O=ND.teams[oppOf(P.t)];if(!O)return 1;return avg(keys(P,m).map(k=>O.al[k]/L[k]))};
const oppRank=(P,m)=>{const O=ND.teams[oppOf(P.t)];if(!O)return 16;return avg(keys(P,m).map(k=>O.rk[k]))};
const oppF=(P,m)=>Math.max(.75,Math.min(1.3,1+.5*(oppRatio(P,m)-1)));
const impl=t=>{const g=gameOf(t);if(!g||g.total==null||g.spread==null)return null;return g.total/2+(g.home===t?g.spread/2:-g.spread/2)};
const spreadFor=t=>{const g=gameOf(t);if(!g||g.spread==null)return 0;return g.home===t?g.spread:-g.spread};
function script(P,m){const T=ND.teams[P.t],im=impl(P.t);let f=1;if(T&&im!=null)f*=1+.25*(im/T.pf-1);const sp=spreadFor(P.t);
  if(['ry','car','rr'].includes(m.k))f*=1+.004*Math.max(-14,Math.min(14,sp));else if(['py','cmp','ptd'].includes(m.k))f*=1-.003*Math.max(-14,Math.min(14,sp));return Math.max(.8,Math.min(1.25,f))}
const vals=(P,m)=>P.logs.map(m.g);
const base=(P,m)=>{const v=vals(P,m);return .35*avg(v)+.4*avg(v.slice(-5))+.25*avg(v.slice(-3))};
const proj=(P,m)=>base(P,m)*oppF(P,m)*script(P,m);
Object.keys(M).forEach(k=>M[k].k=k);
const defLine=(P,m)=>m.td?.5:Math.max(.5,Math.floor(proj(P,m)/(m.st>=1?1:1))+.5);
window.PL=window.PL||{nba:{},nfl:{}};
const LN={};const lineOf=(P,m)=>{const k=P.t+'|'+P.n+'|'+m.k;let bk=window.XT&&window.XT.bookFor?window.XT.bookFor('nfl',P.n,m.k):null;return LN[k]!=null?LN[k]:bk?bk.l:window.PL.nfl[k]!=null?window.PL.nfl[k]:defLine(P,m)};
const grade=r=>{const sc=r*30/32;for(const[th,g]of[[26,'A+'],[24,'A'],[22,'A-'],[20,'B+'],[18,'B'],[16,'B-'],[14,'C+'],[12,'C'],[10,'C-'],[8,'D+'],[6,'D'],[4,'D-']])if(sc>=th)return g;return'F'};
const gcls=g=>g[0]==='A'?'g':g[0]==='B'?'l':g[0]==='C'?'y':g[0]==='D'?'o':'r';
const amer=p=>{if(p<=0||p>=1)return null;return p>=.5?Math.round(-100*p/(1-p)):Math.round(100*(1-p)/p)};
const fO=p=>{const a=amer(p);return a==null?'—':(a>0?'+'+a:''+a)};
const NS={m:'py',game:'all',q:'',shown:30,open:null,n:10000,sort:'match'};
/* random */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function norm(r){return()=>{let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}}
function simPlayer(P,m,N,line,opt){opt=opt||{};const r=rng(Math.random()*4294967296),z=norm(r),v=vals(P,m),n=v.length,w=v.map((_,i)=>Math.pow(.9,n-1-i)),tw=w.reduce((a,b)=>a+b,0),cw=[];let c=0;w.forEach(x=>{c+=x/tw;cw.push(c)});
  const f=(opt.f!=null?opt.f:oppF(P,m))*script(P,m)*(opt.scale||1),out=new Float64Array(N);
  for(let i=0;i<N;i++){const u=r();let j=0;while(j<n-1&&cw[j]<u)j++;let x=v[j];
    if(m.td){const pr=Math.min(.95,(avg(v.map(a=>a>0?1:0)))*f);out[i]=r()<pr?1:0;continue}
    x=x*f*Math.exp(.12*z()-.007);out[i]=m.cnt||m.st<1||m.k==='car'||m.k==='cmp'||m.k==='rec'||m.k==='tgt'?Math.max(0,Math.round(x)):Math.max(0,Math.round(x))}
  const s=Float64Array.from(out).sort(),pc=q=>s[Math.min(N-1,Math.floor(q*N))];let o=0,u2=0,p=0;for(const x of out){if(x>line)o++;else if(x<line)u2++;else p++}
  const bins={};for(const x of out)bins[x]=(bins[x]||0)+1;
  return{mean:avg(Array.from(out)),median:pc(.5),p10:pc(.1),p90:pc(.9),over:o/N,under:u2/N,push:p/N,bins,N}}
/* nav pages */
const NP=['nhome','nprops','nmatch','ntrend','nsim'];
function setHome(){const g=ND.games;$('nslate').innerHTML=g.map((x,i)=>{const fav=x.spread==null?'':(x.spread>0?x.home+' -'+x.spread:x.spread<0?x.away+' '+x.spread:'PK');return`<div class="gm"><span class="t">${x.time.replace(/^0/,'')}<br><small>${x.day.slice(5)}</small></span><b>${x.away}</b><em>@</em><b>${x.home}</b><span class="go"><span class="ln">${fav}${x.total!=null?' · O/U '+x.total:''}</span><button type="button" class="lk" data-g="${i}" data-to="nprops">Props</button><button type="button" class="lk" data-g="${i}" data-to="nsim">Sim</button></span></div>`}).join('');
  $('nslate').querySelectorAll('.lk').forEach(b=>b.onclick=()=>{if(b.dataset.to==='nprops'){NS.game=String(ND.games.indexOf(ND.games[+b.dataset.g]));$('ngame').value=NS.game;NS.shown=30;NS.open=null;renderProps();location.hash='nprops'}else{$('sgame').value=b.dataset.g;$('sres').innerHTML='';location.hash='nsim'}});
  $('nstats').innerHTML=`<div><span>Games</span><b>${g.length}</b></div><div><span>Players</span><b>${ND.players.length}</b></div><div><span>Data thru</span><b>${ND.asof}</b></div>`;
  $('nweek').textContent='Week '+ND.week}
/* props */
function inGame(P){if(NS.game==='all')return true;const g=ND.games[+NS.game];return P.t===g.away||P.t===g.home}
function renderProps(){const m=M[NS.m];$('nmseg').querySelectorAll('.mk').forEach(b=>b.classList.toggle('on',b.dataset.m===NS.m));
  let ps=ND.players.filter(P=>m.pos.includes(P.pos)&&inGame(P)&&(NS.q===''||P.n.toLowerCase().includes(NS.q)));
  ps=ps.filter(P=>avg(vals(P,m))>=(m.td?0:m.st>=2?5:.9));
  const rows=ps.map(P=>({P,sc:oppRank(P,m),pj:proj(P,m)}));
  rows.sort((a,b)=>NS.sort==='proj'?b.pj-a.pj:b.sc-a.sc);
  $('ncount').textContent=rows.length+' players · '+m.l;
  const shown=rows.slice(0,NS.shown);
  $('nlist').innerHTML=shown.map(({P,sc,pj})=>{const g=grade(sc),line=lineOf(P,m),v=vals(P,m).slice(-10),h=v.filter(x=>x>line).length,open=NS.open===P.t+'|'+P.n,opp=oppOf(P.t),home=gameOf(P.t).home===P.t;
    const lean=pj>line?'Over':'Under',diff=Math.abs(pj-line);
    return`<article class="pc" data-id="${esc(P.t+'|'+P.n)}">${window.NBAH.starBtn('nfl',P.t+'|'+P.n,m.k)}<button class="ph" type="button"><span class="av" data-pk="nfl|${P.n}" style="${avs(P.t)}">${initials(P.n)}</span><span><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${P.pos}</div></span><span class="chev">${open?'⌃':'⌄'}</span></button>
    <div class="hit"><span>L${v.length} hit</span><span class="sq">${Array.from({length:10},(_,i)=>{const x=v[i-(10-v.length)];return x!=null?`<i class="${x>line?'h':''}"></i>`:'<i class="n"></i>'}).join('')}</span><span class="hr ${v.length?(h/v.length>=.6?'h':h/v.length>=.4?'m':'l'):'m'}">${h}/${v.length}</span><span>Matchup <span class="gr ${gcls(g)}">${g}</span> <small>D #${Math.round(sc)}</small></span></div>
    <div class="lnrow"><div class="lnbox"><button class="seg st" data-d="-1" type="button" aria-label="Lower line">−</button><span>${line} <small>${m.l}</small></span><button class="seg st" data-d="1" type="button" aria-label="Raise line">+</button></div><span class="pill ${diff<m.st*.4?'':lean==='Over'?'e':'n'}">Proj ${f1(pj)}${diff<m.st*.4?' · even':' · '+lean+' '+f1(diff)}</span></div>${window.XT.bk('nfl',P.n,m.k,line,lean)}${window.XT.bt(vals(P,m),line,lean)}${open?window.XT.alerts('nfl',P)+detail(P,m,line,pj,g):''}</article>`}).join('')||'<div class="empty">No players match.</div>';
  $('nmore').hidden=rows.length<=NS.shown;
  $('nlist').querySelectorAll('.pc').forEach(c=>{const id=c.dataset.id,P=ND.players.find(x=>x.t+'|'+x.n===id);
    c.querySelector('.ph').onclick=()=>{NS.open=NS.open===id?null:id;renderProps()};
    c.querySelectorAll('.lnbox .st').forEach(b=>b.onclick=()=>{LN[P.t+'|'+P.n+'|'+m.k]=Math.max(0,lineOf(P,m)+(+b.dataset.d)*m.st);renderProps()});
    const op=c.querySelector('.nopen');if(op)op.onclick=()=>openDet(P)})}
function detail(P,m,line,pj,g){const rk=Math.round(oppRank(P,m)),L=P.logs,l5=L.slice(-5),sum=(a,i)=>a.reduce((x,l)=>x+l[i],0);
  const cells=P.pos==='QB'?[['Season avg',f1(avg(vals(P,m)))],['Last 5',f1(avg(vals(P,m).slice(-5)))],['DVP rank vs QB',ord(rk)],['Pass att / g L5',f1(avg(l5.map(l=>l[6])))],['Team pass plays L5',f1(avg(l5.map(l=>l[20])))],['Season games',L.length]]
   :[['Season avg',f1(avg(vals(P,m)))],['Last 5',f1(avg(vals(P,m).slice(-5)))],['DVP rank vs '+P.pos,ord(rk)],['Target share L5',(avg(l5.map(l=>l[15]))*100).toFixed(0)+'%'],['Red zone tgts L5',sum(l5,16)],['Red zone carries L5',sum(l5,17)]];
  return`<div class="det"><div class="evgrid">${cells.map(c=>`<div><span>${c[0]}</span><b>${c[1]}</b></div>`).join('')}</div><div class="row2"><button class="btn nopen" type="button">Graph &amp; simulate</button></div></div>`}
function simHTML(r,m,line){const lean=window.SIDE,pr=(lean==='Over'?r.over:r.under)/(1-r.push||1),ml=r.over>=r.under?'Over':'Under';const keys=Object.keys(r.bins).map(Number).sort((a,b)=>a-b),mx=Math.max(...Object.values(r.bins));
  const step=Math.max(1,Math.ceil(keys.length/28));const g=[];for(let i=0;i<keys.length;i+=step){let c=0;for(let j=i;j<Math.min(keys.length,i+step);j++)c+=r.bins[keys[j]];g.push([keys[i],c])}const gm=Math.max(...g.map(x=>x[1]));
  return`<div class="res"><div class="mu">${r.N.toLocaleString()} sims</div><div class="evbig ${lean==='Over'?'u':'d'}"><span>${lean} ${line} · sim lean is ${ml}</span><b>${lean} ${(pr*100).toFixed(0)}%</b><em>Over ${(r.over*100).toFixed(1)}% · Under ${(r.under*100).toFixed(1)}% (fair ${fO(r.over/(1-r.push||1))} / ${fO(r.under/(1-r.push||1))}) ±${(1.96*Math.sqrt(.25/r.N)*100).toFixed(1)}%</em></div>
  <div class="nhist">${g.map(([k,c])=>`<i style="height:${Math.max(3,c/gm*100)}%;background:${window.hitS(k,line)?'var(--g)':'var(--red)'}"></i>`).join('')}</div><div class="mu" style="text-align:center">Median ${r.median} · mean ${f1(r.mean)} · middle 80%: ${r.p10}–${r.p90}</div></div>`}
/* ===== NFL player detail ===== */
const LS={};Object.keys(L).forEach(k=>{LS[k]=Object.values(ND.teams).map(t=>t.al[k]).sort((a,b)=>a-b)});
const rkRatio=(P,m,r)=>avg(keys(P,m).map(k=>(LS[k][Math.max(0,Math.min(LS[k].length-1,Math.round(r)-1))])/L[k]));
const fr=(P,m,r)=>Math.max(.75,Math.min(1.3,1+.5*(rkRatio(P,m,r)-1)));
const allowedAt=(P,m,r)=>avg(keys(P,m).map(k=>LS[k][Math.max(0,Math.min(LS[k].length-1,Math.round(r)-1))]));
const DM={
 opr:{l:'Opp defense rank',g:(l,P,m)=>Math.round(avg(keys(P,m).map(k=>(ND.teams[l[1]]||{rk:{}}).rk[k]||16))),st:1},
 att:{l:'Pass attempts',g:l=>l[6],st:1},car:{l:'Carries',g:l=>l[9],st:1},tgt:{l:'Targets',g:l=>l[13],st:1},
 tsh:{l:'Target share %',g:l=>Math.round(l[15]*1000)/10,st:1},rsh:{l:'Rush share %',g:l=>l[21]?Math.round(l[9]/l[21]*1000)/10:0,st:1},
 rzt:{l:'Red zone targets',g:l=>l[16],st:1},rzc:{l:'Red zone carries',g:l=>l[17],st:1},gl:{l:'Goal-line touches',g:l=>l[18],st:1},
 ays:{l:'Air yards share %',g:l=>Math.round(l[19]*1000)/10,st:1},tpass:{l:'Team pass plays',g:l=>l[20],st:1},trush:{l:'Team rush plays',g:l=>l[21],st:1}};
const SUG={py:['opr','att','tpass'],cmp:['opr','att','tpass'],ptd:['opr','att','tpass'],ry:['opr','car','rsh','rzc','trush'],car:['opr','car','rsh','rzc','trush'],rcy:['opr','tgt','tsh','rzt','ays','tpass'],rec:['opr','tgt','tsh','rzt','ays','tpass'],tgt:['opr','tgt','tsh','rzt','ays','tpass'],rr:['opr','car','tgt','rzc','rzt'],td:['opr','rzc','rzt','gl']};
const WIC={py:'att',cmp:'att',ptd:'att',ry:'car',car:'car',rcy:'tgt',rec:'tgt',tgt:'tgt'};
const D2={id:null,m:'py',dn:10,flt:{},fm:null,wi:null,wr:null,n:10000,tab:'ALL',sres:''};
const curP=()=>ND.players.find(p=>p.t+'|'+p.n===D2.id);
const dmv=(id,l,P)=>DM[id].g(l,P,M[D2.m]);
function dRange(P,id){const v=P.logs.map(l=>dmv(id,l,P)),st=DM[id].st;return[Math.floor(Math.min(...v)/st)*st,Math.ceil(Math.max(...v)/st)*st]}
function dFilt(P){let Ls=window.XT.splitOf(P.logs,oppOf(P.t),1,2);for(const[id,[lo,hi]]of Object.entries(D2.flt))Ls=Ls.filter(l=>{const v=dmv(id,l,P);return v>=lo-1e-9&&v<=hi+1e-9});return Ls}
function openDet(P){window.XT.spl='all';D2.id=P.t+'|'+P.n;if(!M[D2.m].pos.includes(P.pos)){D2.m=P.pos==='QB'?'py':P.pos==='RB'?'ry':'rcy'}D2.flt={};D2.fm=null;D2.wi=null;D2.wr=null;D2.sres='';D2.tab='ALL';$('nwrap').hidden=true;$('ndetail').hidden=false;renderDet();window.scrollTo(0,0)}
function closeDet(){D2.id=null;$('ndetail').hidden=true;$('nwrap').hidden=false;renderProps();window.scrollTo(0,0);if(window.PAR.ret){const r=window.PAR.ret===true?'parlay':window.PAR.ret;window.PAR.ret=false;location.hash=r}}
const TGT={rec:1,rcy:1};
function chartN(P,m,line,Ls,fm){try{window.__cb=window.XT&&window.XT.bookFor?window.XT.bookFor('nfl',P.n,m.k||D2.m):null}catch(e){window.__cb=null}if(window.GSMODE()==='pro')return window.proChart(Ls.map(l=>({v:m.g(l),opp:l[1],home:!!l[2],d:'W'+l[0],sub:TGT[D2.m]?l[13]+' tgt':null})),line,{tonight:{opp:oppOf(P.t),home:gameOf(P.t).home===P.t,d:'W'+ND.week},mv:fm&&Ls.length?Ls.map(l=>dmv(fm,l,P)):null});const W=360,H=220,pt=30,pb=38,pl=10,pr=34,cw=W-pl-pr,n=Ls.length+1,bw=cw/n,vals=Ls.map(m.g),mx=Math.max(line*1.15,...vals.map(v=>v*1.12),1),y=v=>pt+(H-pt-pb)*(1-v/mx);let g='';
  Ls.forEach((l,i)=>{const v=vals[i],bx=pl+i*bw+bw*.12,w=bw*.76,yy=y(v);g+=`<rect x="${bx.toFixed(1)}" y="${yy.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,H-pb-yy).toFixed(1)}" rx="2" class="${window.hitS(v,line)?'bg':'br'}"/><text x="${(bx+w/2).toFixed(1)}" y="${Math.min(H-pb-4,yy+13).toFixed(1)}" text-anchor="middle" class="val">${Number.isInteger(v)?v:v.toFixed(1)}</text>${TGT[D2.m]?`<text x="${(bx+w/2).toFixed(1)}" y="${(H-pb-4).toFixed(1)}" text-anchor="middle" class="lbl" style="font-size:8px">${l[13]}t</text>`:''}<text x="${(bx+w/2).toFixed(1)}" y="${H-pb+12}" text-anchor="middle" class="lbl">${l[2]?'':'@'}${l[1]}</text><text x="${(bx+w/2).toFixed(1)}" y="${H-pb+23}" text-anchor="middle" class="lbl">W${l[0]}</text>`});
  const tx=pl+Ls.length*bw+bw*.12,tw=bw*.76,home=gameOf(P.t).home===P.t;
  g+=`<rect x="${tx.toFixed(1)}" y="${y(line*.9).toFixed(1)}" width="${tw.toFixed(1)}" height="${(H-pb-y(line*.9)).toFixed(1)}" rx="2" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${(tx+tw/2).toFixed(1)}" y="${(y(line*.9)+16).toFixed(1)}" text-anchor="middle" class="val" style="fill:var(--muted)">?</text><text x="${(tx+tw/2).toFixed(1)}" y="${H-pb+12}" text-anchor="middle" class="lbl">${home?'':'@'}${oppOf(P.t)}</text><text x="${(tx+tw/2).toFixed(1)}" y="${H-pb+23}" text-anchor="middle" class="lbl">W${ND.week}</text>`;
  let ov='',ax='';
  if(fm&&Ls.length){const mv=Ls.map(l=>dmv(fm,l,P)),lo=Math.min(...mv),hi=Math.max(...mv),sp=Math.max(hi-lo,1e-6),yy=v=>pt+4+(H-pt-pb-8)*(1-(v-lo)/sp*.9-.05),pts=mv.map((v,i)=>[pl+i*bw+bw/2,yy(v)]);
    ov=`<polyline points="${pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linejoin="round"/>`+pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="var(--blue)"/>`).join('');
    ax=`<text x="${W-4}" y="${pt+10}" text-anchor="end" class="lbl" style="fill:var(--blue)">${hi.toFixed(hi%1?1:0)}</text><text x="${W-4}" y="${H-pb-2}" text-anchor="end" class="lbl" style="fill:var(--blue)">${lo.toFixed(lo%1?1:0)}</text>`}
  const ly=y(line);return`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Game log against the line">${g}${ov}${ax}<line x1="0" x2="${W-pr+6}" y1="${ly}" y2="${ly}" class="ln"/><rect x="2" y="${ly-10}" width="40" height="20" rx="5" fill="var(--y)"/><text x="22" y="${ly+4}" text-anchor="middle" class="lt">${line.toFixed(1)}</text></svg>`}
function dChart(){const P=curP(),m=M[D2.m],line=lineOf(P,m),fl=dFilt(P),Ls=D2.dn>=99?fl:fl.slice(-D2.dn),vals=Ls.map(m.g),av=avg(vals),h=vals.filter(v=>window.hitS(v,line)).length,act=Object.keys(D2.flt),hc=!vals.length?'muted':h/vals.length>=.6?'g':h/vals.length>=.4?'y':'red';
  $('dchart').innerHTML=window.sideSeg()+window.XT.bk('nfl',P.n,D2.m,line,window.SIDE)+`<div class="stat3"><div><span>Season avg</span><b>${f1(avg(vals_(P,m)))}</b></div><div><span>Graph avg</span><b>${vals.length?f1(av):'—'}</b></div><div><span>${window.SIDE} hit rate</span><b style="color:var(--${hc})">${vals.length?Math.round(h/vals.length*100)+'%':'—'} <small style="font-size:12px;color:var(--muted)">${h}/${vals.length}</small></b></div></div>
  <div class="chart">${Ls.length?chartN(P,m,line,Ls,D2.fm):'<div class="empty">No games in that range. Widen a slider.</div>'}<div class="legend"><span><i style="background:var(--y)"></i>Line</span>${act.length?`<span>${fl.length} of ${P.logs.length} games fit</span>`:''}${D2.fm?`<span><i style="background:var(--blue)"></i>${DM[D2.fm].l}</span>`:''}${TGT[D2.m]?`<span>Bottom of each bar = targets that game${Ls.length?' · '+(Ls.reduce((s,l)=>s+l[11],0)/Math.max(1,Ls.reduce((s,l)=>s+l[13],0))*100).toFixed(0)+'% caught':''}</span>`:''}</div><div class="segs" id="ddn" style="margin:6px 4px 4px">${[5,10,99].map(v=>`<button class="seg${v===D2.dn?' on':''}" type="button" data-v="${v}">${v===99?'All':'L'+v}</button>`).join('')}</div>${window.XT.splitBar(P.logs,oppOf(P.t),1,2,'dsp')}</div>`;
  $('dsp').onclick=e=>{const b=e.target.closest('[data-sp]');if(!b)return;window.XT.spl=b.dataset.sp;dChart()};
  $('ddn').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;D2.dn=+b.dataset.v;dChart()}}
const vals_=(P,m)=>P.logs.map(m.g);
function dFlt(){const P=curP(),ids=SUG[D2.m]||[];
  const chips=ids.map(id=>`<button class="fchip${D2.flt[id]?' on':D2.fm===id?' view':''}" type="button" data-f="${id}" aria-pressed="${!!D2.flt[id]}">${DM[id].l}${D2.flt[id]?': '+D2.flt[id][0]+' – '+D2.flt[id][1]:''}</button>`).join('');
  const sl=ids.filter(id=>D2.flt[id]).map(id=>{const[a,b]=dRange(P,id),[lo,hi]=D2.flt[id],st=DM[id].st;return`<div class="sl" data-s="${id}"><div class="slh"><b>${DM[id].l}</b><span class="mu">${lo} – ${hi}</span><button class="x" type="button" data-x="${id}" aria-label="Remove filter">✕</button></div><div class="dual"><div class="trk"><div class="fill"></div></div><input type="range" class="lo" min="${a}" max="${b}" step="${st}" value="${lo}" aria-label="${DM[id].l} minimum"><input type="range" class="hi" min="${a}" max="${b}" step="${st}" value="${hi}" aria-label="${DM[id].l} maximum"></div><div class="axr"><span>${a}</span><span>${b}</span></div></div>`}).join('');
  $('dflt').innerHTML=`<div class="fchips">${chips}</div>${sl}${Object.keys(D2.flt).length?'<button class="seg" id="fclr" type="button">Clear filters</button>':''}<p class="note">Tap a chip to add its slider and blue line. Drag the handles: any game outside the range leaves the graph, and the average and hit rate update. Opponent defense rank 1 = toughest, 32 = softest.</p>`;
  $('dflt').querySelectorAll('.fchip').forEach(b=>b.onclick=()=>{const id=b.dataset.f;if(D2.flt[id]){delete D2.flt[id];D2.fm=Object.keys(D2.flt).pop()||null}else{const[a,bb]=dRange(P,id);D2.flt[id]=[a,bb];D2.fm=id}dChart();dFlt()});
  $('dflt').querySelectorAll('.x').forEach(b=>b.onclick=()=>{delete D2.flt[b.dataset.x];D2.fm=Object.keys(D2.flt).pop()||D2.fm;dChart();dFlt()});
  const clr=$('fclr');if(clr)clr.onclick=()=>{D2.flt={};dChart();dFlt()};
  $('dflt').querySelectorAll('.sl').forEach(el=>{const id=el.dataset.s,lo=el.querySelector('.lo'),hi=el.querySelector('.hi'),fill=el.querySelector('.fill'),lab=el.querySelector('.slh .mu'),a=+lo.min,b=+lo.max;
    const paint=()=>{const l=Math.min(+lo.value,+hi.value),h=Math.max(+lo.value,+hi.value);fill.style.left=((l-a)/(b-a||1)*100)+'%';fill.style.width=((h-l)/(b-a||1)*100)+'%';lab.textContent=l+' – '+h;return[l,h]};
    paint();const upd=()=>{const[l,h]=paint();D2.flt[id]=[l,h];D2.fm=id;dChart();const ch=$('dflt').querySelector(`[data-f="${id}"]`);if(ch)ch.textContent=DM[id].l+': '+l+' – '+h};lo.oninput=upd;hi.oninput=upd})}
function dWhat(){const P=curP(),m=M[D2.m],box=$('dwhat'),line=lineOf(P,m),act=Math.round(oppRank(P,m)),cid=WIC[D2.m];
  if(D2.wr==null)D2.wr=act;
  let chance='';let conv=null,avg5=0,lo=0,hi=0;
  if(cid){const L=P.logs,tot=L.reduce((a,l)=>a+m.g(l),0),mt=L.reduce((a,l)=>a+DM[cid].g(l,P,m),0);conv=tot/Math.max(mt,1);avg5=avg(L.slice(-5).map(l=>DM[cid].g(l,P,m)));const[a,b]=dRange(P,cid);lo=Math.floor(a*.8);hi=Math.ceil(b*1.25);if(D2.wi==null)D2.wi=Math.round(avg5);
    chance=`<div class="slh" style="margin-top:12px"><b>${DM[cid].l} tonight</b><span class="mu" id="wival"></span></div><input type="range" id="wi" min="${lo}" max="${hi}" step="1" value="${D2.wi}" style="width:100%" aria-label="${DM[cid].l} tonight"><div class="axr"><span>${lo}</span><span>his L5 avg ${f1(avg5)}</span><span>${hi}</span></div>`}
  box.innerHTML=`<h5>What if the matchup or his volume changes?</h5><div class="simbox"><div class="slh"><b>Opponent defense rank</b><span class="mu" id="wrval"></span></div><input type="range" id="wr" min="1" max="32" step="1" value="${D2.wr}" style="width:100%" aria-label="Opponent defense rank"><div class="axr"><span>1 toughest</span><span>tonight ${oppOf(P.t)}: #${act}</span><span>32 softest</span></div>${chance}
  <div class="stats grid4" style="margin-top:12px"><div><span>Defense allows</span><b id="wral"></b></div><div><span>Projection</span><b id="wiproj"></b></div><div><span>vs line ${line.toFixed(1)}</span><b id="wiedge"></b></div></div><p class="note">Slide the rank to see how the same player would do against a tougher or softer defense; the projection and the simulator both use it. ${cid?'The volume slider sets how many '+DM[cid].l.toLowerCase()+' he gets; it converts at '+conv.toFixed(2)+' '+m.l.toLowerCase()+' per '+DM[cid].l.toLowerCase().replace(/s$/,'')+' over his games.':''}</p></div>`;
  const upd=()=>{const r=+$('wr').value;D2.wr=r;$('wrval').textContent='#'+r+(r===act?' (tonight)':'');$('wral').textContent=f1(allowedAt(P,m,r));
    let b0=cid?(D2.wi=+$('wi').value,$('wival').textContent=D2.wi,conv*D2.wi):base(P,m);const pr=b0*fr(P,m,r)*script(P,m);$('wiproj').textContent=f1(pr);const e=pr-line;$('wiedge').textContent=(e>=0?'Over +':'Under ')+f1(Math.abs(e));$('wiedge').style.color=`var(--${e>=0?'g':'red'})`};
  $('wr').oninput=upd;if(cid)$('wi').oninput=upd;upd()}
function dRest(P,m){const opp=oppOf(P.t),O=ND.teams[opp],l5=P.logs.slice(-5),sum=(a,i)=>a.reduce((x,l)=>x+l[i],0),tp=ND.teams[P.t],pass=sum(tp.pass.map(x=>[x]),0),rush=sum(tp.rush.map(x=>[x]),0),pr=pass/(pass+rush)*100;
  const keysByPos={QB:[['py','Pass yds'],['ptd','Pass TDs'],['cmp','Completions']],RB:[['ry','Rush yds'],['rcy_rb','Rec yds'],['rec_rb','Receptions']],WR:[['rcy_wr','Rec yds'],['rec_wr','Receptions']],TE:[['rcy_te','Rec yds'],['rec_te','Receptions']]}[P.pos];
  const dvp=`<div class="grid4 simbox">${keysByPos.map(([k,lab])=>`<div><span>DVP ${lab}</span><b>#${O.rk[k]} <small style="font-size:11px;color:var(--muted)">${f1(O.al[k])}/g</small></b></div>`).join('')}</div>`;
  const rz=`<div class="grid4 simbox"><div><span>Target share L5</span><b>${(avg(l5.map(l=>l[15]))*100).toFixed(0)}%</b></div><div><span>Air yds share L5</span><b>${(avg(l5.map(l=>l[19]))*100).toFixed(0)}%</b></div><div><span>Red zone tgts</span><b>${sum(P.logs,16)} <small style="font-size:11px;color:var(--muted)">L5 ${sum(l5,16)}</small></b></div><div><span>Red zone carries</span><b>${sum(P.logs,17)} <small style="font-size:11px;color:var(--muted)">L5 ${sum(l5,17)}</small></b></div><div><span>Goal-line touches</span><b>${sum(P.logs,18)}</b></div><div><span>${P.t} pass rate</span><b>${pr.toFixed(0)}%</b></div></div>`;
  const lgPass=avg(Object.values(ND.teams).map(t=>{const a=t.pass.reduce((x,y)=>x+y,0),b=t.rush.reduce((x,y)=>x+y,0);return a/(a+b)*100}));
  const pvr=`<h5>${P.t} pass vs run rate <span class="mu">league avg pass ${lgPass.toFixed(0)}%</span></h5><div class="prboxes"><div class="prb red"><span>Pass</span><b>${pr.toFixed(1)}%</b></div><div class="prb wht"><span>Run</span><b>${(100-pr).toFixed(1)}%</b></div></div>`;
  return`<h5>Matchup vs ${opp} <span class="gr ${gcls(grade(oppRank(P,m)))}">${grade(oppRank(P,m))}</span></h5>${dvp}<h5>Usage, target share and red zone</h5>${rz}${pvr}`}
function dVs(){const P=curP(),m=M[D2.m],opp=oppOf(P.t),rows=[];
  ND.players.forEach(Q=>{if(Q.t===P.t||!m.pos.includes(Q.pos))return;Q.logs.filter(l=>l[1]===opp).forEach(l=>{const v=m.g(l),s=avg(Q.logs.map(m.g));rows.push({n:Q.n,pos:Q.pos,wk:l[0],v,s,d:s?(v-s)/s*100:0})})});
  const tabs=['ALL',...m.pos],list=rows.filter(r=>D2.tab==='ALL'||r.pos===D2.tab).sort((a,b)=>b.v-a.v).slice(0,14);
  return`<h5>${m.l} vs ${opp}</h5><div class="segs" id="dtabs" style="margin-bottom:8px">${tabs.map(t=>`<button class="seg${t===D2.tab?' on':''}" type="button" data-t="${t}">${t==='ALL'?'All':t}</button>`).join('')}</div>${list.length?`<div class="tw"><table style="min-width:0"><thead><tr><th>Player</th><th>Wk</th><th>${m.l}</th><th>vs his avg</th></tr></thead><tbody>${list.map(r=>`<tr><td class="pl"><b>${esc(r.n)}</b><span>${r.pos}</span></td><td>${r.wk}</td><td><b>${r.v}</b></td><td><small class="${r.d>=3?'u':r.d<=-3?'d':''}" style="display:block;font-size:12px;font-weight:800">${r.d>=0?'+':''}${r.d.toFixed(0)}%</small><small>avg ${f1(r.s)}</small></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No tracked players have faced this defense yet.</div>'}`}
function dShare(){const P=curP(),m=M[D2.m],rush=['ry','car','rr'].includes(D2.m),T=ND.teams[P.t],tot=(rush?T.rush:T.pass).reduce((a,b)=>a+b,0)||1,ci=rush?9:13,rz=rush?17:16;
  const rows=ND.players.filter(Q=>Q.t===P.t&&(rush?['RB','QB'].includes(Q.pos):Q.pos!=='QB')).map(Q=>{const s=Q.logs.reduce((a,l)=>a+l[ci],0),l5=Q.logs.slice(-5).reduce((a,l)=>a+l[ci],0),l5t=(rush?T.rush:T.pass).slice(-5).reduce((a,b)=>a+b,0)||1;return{Q,s,sh:s/tot*100,l5s:l5/l5t*100,rz:Q.logs.reduce((a,l)=>a+l[rz],0)}}).sort((a,b)=>b.s-a.s).slice(0,9);
  return`<h5>${rush?'Rush attempt':'Target'} share · ${P.t}</h5><div class="tw"><table style="min-width:0"><thead><tr><th>Player</th><th>${rush?'Att':'Tgts'}</th><th>Share</th><th>L5</th><th>RZ</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.Q===P?'sel':''}"><td class="pl"><b>${esc(r.Q.n)}</b><span>${r.Q.pos}</span></td><td>${r.s}</td><td><b>${r.sh.toFixed(1)}%</b></td><td>${r.l5s.toFixed(0)}%</td><td>${r.rz}</td></tr>`).join('')}</tbody></table></div>`}
function renderDet(){const P=curP();if(!P)return closeDet();const m=M[D2.m],line=lineOf(P,m),g=gameOf(P.t),home=g.home===P.t,opp=oppOf(P.t),teamOpts='';
  ['pdetail','nhdetail'].forEach(i=>{const e=$(i);if(e)e.innerHTML=''});
  $('ndetail').innerHTML=`<div class="dh"><button class="back" id="ndback" type="button" aria-label="Back to props">‹</button><span class="av" data-pk="nfl|${P.n}" style="${avs(P.t)}">${initials(P.n)}</span><span><div class="nm">${esc(P.n)} <span class="mu">${P.pos}</span></div><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${g.day.slice(5)} ${g.time} ET</div></span>${window.NBAH.starBtn('nfl',P.t+'|'+P.n,D2.m)}</div>
  <div class="scroll" id="ndmk"></div>
  <div class="stepper"><button id="ndm" type="button" aria-label="Lower line">−</button><input id="ndline" type="number" step="${m.st}" inputmode="decimal" value="${line}" aria-label="Line"><button id="ndp" type="button" aria-label="Raise line">+</button><span class="mu" style="margin-left:6px">Proj <b style="color:var(--fg)">${f1(proj(P,m))}</b></span></div>
  <div id="dchart"></div><h5>Filter by how he got there <span class="mu">(drag the sliders)</span></h5><div id="dflt"></div><div id="dwhat"></div>${dRest(P,m)}${dVs()}<div id="zonesn"></div>${dShare()}${window.XT.injBlock('nfl',P)}
  <h5>Simulate</h5><div class="simbox"><div class="row2" style="margin-top:0"><div class="segs" id="dsims" role="group" aria-label="Number of simulations">${[10000].map(v=>`<button class="seg${v===D2.n?' on':''}" type="button" data-v="${v}">${v.toLocaleString()}</button>`).join('')}</div><button class="btn" id="drun" type="button">Run simulation</button></div><div id="dres" aria-live="polite">${D2.sres}</div></div>`;
  $('ndmk').innerHTML=MK.filter(k=>M[k].pos.includes(P.pos)).map(k=>`<button class="mk${k===D2.m?' on':''}" data-k="${k}" type="button">${M[k].l}</button>`).join('');
  $('ndmk').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;D2.m=b.dataset.k;D2.flt={};D2.fm=null;D2.wi=null;D2.wr=null;D2.sres='';renderDet()};
  dChart();dFlt();dWhat();if(window.ZN)ZN.nfl(P,opp);
  const set=v=>{LN[P.t+'|'+P.n+'|'+m.k]=Math.max(0,Math.round(v/m.st)*m.st+(m.st%1?0:(Math.abs(m.st)<1?0:0)));D2.sres='';renderDet()};
  $('ndm').onclick=()=>set(line-m.st);$('ndp').onclick=()=>set(line+m.st);$('ndline').onchange=e=>{const v=parseFloat(e.target.value);if(!isNaN(v)){LN[P.t+'|'+P.n+'|'+m.k]=Math.max(0,v);D2.sres='';renderDet()}};
  $('ndback').onclick=closeDet;
  $('dtabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;D2.tab=b.dataset.t;const y=scrollY;renderDet();scrollTo(0,y)};
  $('dsims').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;D2.n=+b.dataset.v;$('dsims').querySelectorAll('.seg').forEach(x=>x.classList.toggle('on',x===b))};
  $('drun').onclick=()=>{const cid=WIC[D2.m],opt={f:fr(P,m,D2.wr!=null?D2.wr:Math.round(oppRank(P,m)))};if(cid&&D2.wi!=null){const a5=avg(P.logs.slice(-5).map(l=>DM[cid].g(l,P,m)));if(a5>0)opt.scale=D2.wi/a5}
    const r=simPlayer(P,m,D2.n,lineOf(P,m),opt);D2.simArgs=[r,m,lineOf(P,m)];D2.sres=simHTML(...D2.simArgs);$('dres').innerHTML=D2.sres}}

/* matchups */
const MG=[['py','Pass yds allowed (QB)','py'],['ry','Rush yds allowed (RB)','ry'],['rcy_wr','Rec yds allowed (WR)','rcy_wr'],['rcy_te','Rec yds allowed (TE)','rcy_te'],['rcy_rb','Rec yds allowed (RB)','rcy_rb'],['rec_wr','Receptions allowed (WR)','rec_wr']];
const MS={k:'py'};
const topFor=(team,k)=>{const mk={py:'py',ry:'ry',rcy_wr:'rcy',rcy_te:'rcy',rcy_rb:'rcy',rec_wr:'rec'}[k],pos={py:'QB',ry:'RB',rcy_wr:'WR',rcy_te:'TE',rcy_rb:'RB',rec_wr:'WR'}[k],m=M[mk];
  return ND.players.filter(P=>P.t===team&&P.pos===pos).map(P=>({P,pj:proj(P,m),m})).sort((a,b)=>b.pj-a.pj)[0]};
function renderMatch(){$('mmseg').querySelectorAll('.mk').forEach(b=>b.classList.toggle('on',b.dataset.k===MS.k));const k=MS.k;
  const rows=[];ND.games.forEach(g=>{[[g.home,g.away],[g.away,g.home]].forEach(([def,off])=>{const T=ND.teams[def];rows.push({def,off,al:T.al[k],rk:T.rk[k],top:topFor(off,k)})})});
  rows.sort((a,b)=>b.rk-a.rk);
  const card=(r,i)=>{const g=grade(r.rk),t=r.top;return`<div class="mrow"><span class="rk">${i+1}</span><span class="av" style="${avs(r.def)}">${r.def}</span><div class="who"><b>${r.def} defense</b><span>vs ${r.off} · allows ${f1(r.al)}/g · ${ord(r.rk)} toughest</span>${t?`<span class="pw">Watch: <b>${esc(t.P.n)}</b> (proj ${f1(t.pj)} ${t.m.l.toLowerCase()})</span>`:''}</div><em class="gr ${gcls(g)}">${g}</em></div>`};
  $('mmout').innerHTML='<h2>Easiest matchups</h2>'+rows.slice(0,6).map(card).join('')+'<h2>Hardest matchups</h2>'+rows.slice(-6).reverse().map(card).join('')}
/* trending */
const TT={n:5,k:'tgt',dir:'up'};
const TMETS=[['tgt','Targets',l=>l[13]],['car','Carries',l=>l[9]],['rec','Receptions',l=>l[11]],['rcy','Rec yds',l=>l[12]],['ry','Rush yds',l=>l[8]],['att','Pass att',l=>l[6]],['py','Pass yds',l=>l[3]],['sh','Target share',l=>l[15]*100]];
function renderTrend(){$('ttw').querySelectorAll('.seg').forEach(b=>b.classList.toggle('on',+b.dataset.n===TT.n));
  const t=TMETS.find(x=>x.k===undefined&&x[0]===TT.k),g=t[2],n=TT.n;
  let rows=ND.players.filter(P=>P.logs.length>n+1&&avg(P.logs.map(g))>(TT.k==='sh'?5:1.5)).map(P=>{const all=P.logs.map(g),s=avg(all),r=avg(all.slice(-n));return{P,s,r,d:r-s,pc:s?((r-s)/s*100):0}});
  rows.sort((a,b)=>(TT.dir==='up'?1:-1)*(b.pc-a.pc));
  $('ttout').innerHTML=rows.slice(0,30).map((x,i)=>{const P=x.P,o=oppOf(P.t),gm=gameOf(P.t),home=gm.home===P.t,mm=M[({tgt:'tgt',car:'car',rec:'rec',rcy:'rcy',ry:'ry',att:'py',py:'py',sh:'tgt'})[TT.k]]||M[P.pos==='QB'?'py':P.pos==='RB'?'ry':'rcy'],rkv=mm?Math.round(oppRank(P,mm)):null,gr=rkv==null?null:grade(rkv),tm=/^\d\d:\d\d$/.test(gm.time)?(()=>{let[h,mi]=gm.time.split(':').map(Number);const a=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(mi).padStart(2,'0')+' '+a})():gm.time,nx=`<div class="nxt"><span>Next: <b>${home?'vs':'@'} ${o}</b> · ${tm}</span>${rkv==null?'':`<span class="gr ${gcls(gr)}">${gr}</span><span>Defense rank <b>${rkv}</b> of 32 · ${rkv>=21?'easy':rkv<=11?'tough':'average'} matchup</span>`}</div>`;return`<div class="trc"><div class="trh"><span class="rk">${i+1}</span><span class="av" data-pk="nfl|${P.n}" style="${avs(P.t)}">${initials(P.n)}</span><div class="who"><b>${esc(P.n)}</b><span>${P.t} ${home?'vs':'@'} ${o} · ${P.pos}</span></div><div class="sc ${x.pc>=0?'u':'d'}">${x.pc>=0?'+':''}${x.pc.toFixed(0)}%</div></div>
  <div class="tg" style="grid-template-columns:repeat(3,1fr)"><div class="tm hl"><span>${t[1]} L${n}</span><b>${f1(x.r)}</b><em>${x.pc>=0?'▲':'▼'} ${x.d>=0?'+':''}${f1(x.d)}</em></div><div class="tm"><span>Season</span><b>${f1(x.s)}</b><small>${P.logs.length} gms</small></div><div class="tm"><span>Last ${n} games</span><b>${P.logs.slice(-n).map(l=>Math.round(g(l))).join(' · ')}</b></div></div>${nx}</div>`}).join('')||'<div class="empty">Not enough games yet.</div>'}
/* game sim */
function simGame(g,N,line,sp){const r=rng(Math.random()*4294967296),z=norm(r),A=ND.teams[g.away],H=ND.teams[g.home];
  const lgpf=avg(Object.values(ND.teams).map(t=>t.pf)),ea=(.6*(.6*A.pf+.4*A.pf5)+.4*(.6*H.pa+.4*H.pa5)),eh=(.6*(.6*H.pf+.4*H.pf5)+.4*(.6*A.pa+.4*A.pa5))+1.5;
  let aw=0,tot=new Float64Array(N),ds=new Float64Array(N),as=0,hs=0;
  for(let i=0;i<N;i++){const pace=1+.05*z(),a=Math.max(0,Math.round(ea*pace+z()*9.5)),h=Math.max(0,Math.round(eh*pace+z()*9.5));if(a>h)aw++;tot[i]=a+h;ds[i]=h-a;as+=a;hs+=h}
  let ov=0,cov=0;for(let i=0;i<N;i++){if(line.total!=null&&tot[i]>line.total)ov++;if(line.spread!=null&&ds[i]-line.spread>0)cov++}
  return{away:as/N,home:hs/N,winA:aw/N,ov:ov/N,cov:cov/N,tot:avg(Array.from(tot)),N,ds:Array.from(ds)}}
function runSim(){const g=ND.games[+$('sgame').value],tl=num($('stot').value),sp=num($('ssp').value);const r=simGame(g,NS.sn||10000,{total:isFinite(tl)?tl:null,spread:isFinite(sp)?sp:null},0);
  $('sres').innerHTML=`<div class="res"><div class="mu">${r.N.toLocaleString()} sims</div><div class="evgrid"><div><span>${g.away} score</span><b>${f1(r.away)}</b></div><div><span>${g.home} score</span><b>${f1(r.home)}</b></div><div><span>Total</span><b>${f1(r.tot)}</b></div><div><span>${g.away} win</span><b>${(r.winA*100).toFixed(0)}%</b></div><div><span>${g.home} win</span><b>${((1-r.winA)*100).toFixed(0)}%</b></div><div><span>Over ${isFinite(tl)?tl:''}</span><b>${(r.ov*100).toFixed(0)}%</b></div></div><div class="sumline">${g.home} covers ${isFinite(sp)?(sp>0?'-'+sp:'+'+(-sp)):''}: <b>${(r.cov*100).toFixed(0)}%</b>. Points come from each team's scoring and what the other side allows (season and last 5), shared pace noise and home field. An estimate, not a guarantee.</div>${window.XT.blow(r.ds,g,isFinite(sp)?-sp:0,r.tot,isFinite(tl)?tl:'—',[10,14,21],[45,30],'points','In a blowout the favorite runs the ball to burn the clock while the trailing team passes more: good for the underdog quarterback and receivers, bad for the favorite\'s pass volume.')}</div>`}
const num=s=>{const v=parseFloat(String(s).replace(/[^0-9.+\-]/g,''));return isFinite(v)?v:NaN};
/* wire */
$('ngame').innerHTML='<option value="all">All games</option>'+ND.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home}</option>`).join('');
$('ngame').onchange=e=>{NS.game=e.target.value;NS.shown=30;NS.open=null;renderProps()};
$('nsort').innerHTML='<option value="match">Sort: Matchup</option><option value="proj">Sort: Projection</option>';
$('nsort').onchange=e=>{NS.sort=e.target.value;renderProps()};
$('nsearch').oninput=e=>{NS.q=e.target.value.trim().toLowerCase();NS.shown=30;renderProps()};
$('nmseg').innerHTML=MK.map(k=>`<button type="button" class="mk" data-m="${k}">${M[k].l}</button>`).join('');
$('nmseg').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;NS.m=b.dataset.m;NS.shown=30;NS.open=null;renderProps()};
$('nmore').onclick=()=>{NS.shown+=30;renderProps()};
$('mmseg').innerHTML=MG.map(m=>`<button type="button" class="mk" data-k="${m[0]}">${m[1].replace(' allowed','')}</button>`).join('');
$('mmseg').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;MS.k=b.dataset.k;renderMatch()};
$('ttw').innerHTML=[3,5].map(n=>`<button type="button" class="seg" data-n="${n}">Last ${n}</button>`).join('');
$('ttw').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;TT.n=+b.dataset.n;renderTrend()};
$('ttsort').innerHTML=TMETS.map(m=>`<option value="${m[0]}">${m[1]}</option>`).join('');$('ttsort').onchange=e=>{TT.k=e.target.value;renderTrend()};
$('ttdir').onchange=e=>{TT.dir=e.target.value;renderTrend()};
$('sgame').innerHTML=ND.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home} · ${g.day.slice(5)} ${g.time}</option>`).join('');
const fillLines=()=>{const g=ND.games[+$('sgame').value];$('stot').value=g.total!=null?g.total:'';$('ssp').value=g.spread!=null?g.spread:'';
  if(!$('sbk'))$('sres').insertAdjacentHTML('beforebegin','<div id="sbk"></div>');
  const bo=window.XT.gameOdds('nfl',g.away,g.home);
  if(bo&&bo.tot&&bo.tot.o&&bo.sp&&bo.sp.h){$('stot').value=bo.tot.o[0];$('ssp').value=-bo.sp.h[0];$('sbk').innerHTML='<div class="mu">Sportsbook lines for this game are filled in. Edit any number to test another line.</div>'+window.XT.gl('nfl',g.away,g.home)}
  else $('sbk').innerHTML='<div class="mu">No sportsbook lines loaded for this game yet, so these are the schedule\'s lines.</div>'};
$('sgame').onchange=()=>{fillLines();$('sres').innerHTML=''};fillLines();
$('ssn').innerHTML=[10000].map(n=>`<button type="button" class="seg${n===10000?' on':''}" data-n="${n}">${n.toLocaleString()}</button>`).join('');
$('ssn').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;NS.sn=+b.dataset.n;$('ssn').querySelectorAll('.seg').forEach(x=>x.classList.toggle('on',x===b))};
$('srun').onclick=runSim;
/* ===== Parlay builder ===== */
const PAR=window.PAR,NH=window.NBAH,S_=window.SIM,PD=window.NBAD;
const nOpp=t=>{const g=PD.games.find(x=>x.away===t||x.home===t);return g.away===t?g.home:g.away};
function legInfo(l){if(l.sp==='nhl')return window.NHLH.legInfo(l);if(l.sp==='nfl'){const P=ND.players.find(p=>p.t+'|'+p.n===l.id);return P?{P,lab:M[l.m].l,opp:oppOf(P.t),home:gameOf(P.t).home===P.t,t:P.t}:null}
  const P=PD.players.find(p=>p.t+'|'+p.n===l.id);return P?{P,lab:NH.SHORT[l.m]||l.m,opp:nOpp(P.t),home:PD.games.find(x=>x.away===P.t||x.home===P.t).home===P.t,t:P.t}:null}
function legProb(l,info,N){N=N||2000;if(l.sp==='nhl')return window.NHLH.legProb(l,info,N);let r;if(l.sp==='nfl')r=simPlayer(info.P,M[l.m],N,l.line);else r=S_.simPlayer(PD,info.P,l.m,N,{opp:info.opp,home:info.home,line:l.line});
  const dn=1-r.push||1;return(l.side==='Over'?r.over:r.under)/dn}
const dec2=a=>a>0?1+a/100:1+100/-a;const fAm=d=>{if(d<=1)return'—';const a=d>=2?Math.round((d-1)*100):Math.round(-100/(d-1));return a>0?'+'+a:''+a};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const LET=[[90,'A+'],[85,'A'],[80,'A-'],[75,'B+'],[70,'B'],[65,'B-'],[60,'C+'],[55,'C'],[50,'C-'],[45,'D+'],[40,'D'],[35,'D-']];
const letter=s=>{for(const[t,l]of LET)if(s>=t)return l;return'F'};
function gradeCalc(probs,pAll,comb){const n=probs.length,avgP=avg(probs),minP=Math.min(...probs),roi=pAll*comb-1;
  const parts=[['Leg strength (average chance)',clamp((avgP-.30)/.45*100,0,100),.5],['Weakest leg',clamp((minP-.30)/.45*100,0,100),.3],['Length (fewer legs = less risk)',[100,100,100,85,70,55,40][Math.min(n,6)]||25,.2]];
  const sc=Math.round(parts.reduce((a,p)=>a+p[1]*p[2],0));return{sc,letter:letter(sc),parts,roi}}
function invPhi(p){p=clamp(p,1e-6,1-1e-6);const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
  if(p<.02425){const q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  if(p>1-.02425){const q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  const q=p-.5,r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
const gauss=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random())};
function runParlaySim(infos,probs,N,corr){const n=probs.length,thr=probs.map(p=>invPhi(1-p)),gk=infos.map(x=>[x.i.t,x.i.opp].sort().join('@')),sg=infos.map(x=>x.l.side==='Over'?1:-1),rho=corr?.2:0,cnt=new Array(n+1).fill(0);
  for(let t=0;t<N;t++){const z={};let hits=0;for(let i=0;i<n;i++){const g=gk[i];if(z[g]==null)z[g]=gauss();const x=sg[i]*Math.sqrt(rho)*z[g]+Math.sqrt(1-rho)*gauss();if(x>thr[i])hits++}cnt[hits]++}
  return{cnt,N,pAll:cnt[n]/N,exp:cnt.reduce((a,c,k)=>a+c*k,0)/N}}
const PS={stake:10,n:10000,corr:true,res:null};
const $$=v=>(v<0?'-$':'$')+Math.abs(v).toFixed(2);const okA=a=>isFinite(a)&&Math.abs(a)>=100;
function parSaveRefresh(){PAR.save()}
function newLeg(sp,id,m){if(sp==='nhl')return window.NHLH.newLeg(id,m);let line,side;if(sp==='nfl'){const P=ND.players.find(p=>p.t+'|'+p.n===id);line=lineOf(P,M[m]);side=proj(P,M[m])>=line?'Over':'Under';if(M[m].td)side='Over'}else{const P=PD.players.find(p=>p.t+'|'+p.n===id);line=NH.lineOf(P,m);side=NH.projOf(P,m)>=line?'Over':'Under'}
  return{k:PAR.key(sp,id,m),sp,id,m,line,side,odds:-110}}
function openLeg(l){if(l.sp==='nhl'){NH.setSport('nhl');location.hash='nhprops';window.NHLH.open(l.id,l.m);window.scrollTo(0,0);return}if(l.sp==='nfl'){NH.setSport('nfl');const P=ND.players.find(p=>p.t+'|'+p.n===l.id);location.hash='nprops';D2.m=l.m;openDet(P);D2.m=l.m;renderDet()}else{NH.setSport('nba');location.hash='props';NH.openDetail(l.id,l.m)}window.scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('.star');if(!b)return;e.preventDefault();e.stopPropagation();const sp=b.dataset.sp,id=b.dataset.id,m=b.dataset.m;
  const k=PAR.key(sp,id,m),ix=PAR.legs.findIndex(l=>l.k===k);let msg;
  if(ix>=0){PAR.legs.splice(ix,1);msg='Removed from My Parlay'}else{try{PAR.legs.push(newLeg(sp,id,m));msg='Added to My Parlay ('+PAR.legs.length+(PAR.legs.length===1?' leg)':' legs)')}catch(err){console.error(err);return}}
  parSaveRefresh();document.querySelectorAll('.star').forEach(x=>{if(x.dataset.sp===sp&&x.dataset.id===id&&x.dataset.m===m)x.classList.toggle('on',ix<0)});
  let t=document.getElementById('partoast');if(!t){t=document.createElement('button');t.type='button';t.id='partoast';t.className='partoast';t.onclick=()=>{t.hidden=true;location.hash='parlay'};document.body.appendChild(t)}
  t.textContent=msg+' · View ›';t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>{t.hidden=true},2600)},true);
if(location.hash==='#parlay')setTimeout(()=>{try{renderParlay()}catch(e){}},50);

function whyHTML(gr,probs,infos,pUse,comb,wi){const n=probs.length,avgP=avg(probs),roi=gr.roi,sgp=(()=>{const g={};infos.forEach(x=>{const k=[x.i.t,x.i.opp].sort().join('@');g[k]=(g[k]||0)+1});return Object.values(g).some(v=>v>1)})();
  const b=[`<b>Leg strength ${Math.round(gr.parts[0][1])}/100 (50%).</b> Your legs average a ${(avgP*100).toFixed(0)}% chance each, and all ${n} hit about ${(pUse*100).toFixed(1)}% of the time. Around 65% or better each scores near the top.`,
  `<b>Weakest leg ${Math.round(gr.parts[1][1])}/100 (30%).</b> ${esc(infos[wi].i.P.n)} is the one dragging it down at ${(probs[wi]*100).toFixed(0)}%. Replacing him with a stronger leg is the fastest way to raise the grade.`,
  `<b>Length ${Math.round(gr.parts[2][1])}/100 (20%).</b> ${n} leg${n>1?'s':''}: every extra leg multiplies the risk, so shorter slips score higher.`];
  if(sgp)b.push('<b>Same-game legs.</b> Some legs share a game, so they tend to move together. That can help or hurt, and the all-hit chance is more uncertain.');
  return`<details class="whyg"><summary>Why this grade?</summary><ul class="why">${b.map(x=>`<li>${x}</li>`).join('')}</ul></details>`}
let SWAP=null;
function swapSearch(infos,probs,wi,pHit,comb){const l=infos[wi].l,have=new Set(PAR.legs.map(x=>x.id)),c=[];
  if(l.sp==='nfl'){const m=M[l.m];ND.players.filter(P=>m.pos.includes(P.pos)&&avg(vals(P,m))>=(m.td?0:m.st>=2?5:.9)&&!have.has(P.t+'|'+P.n)).forEach(P=>{const g=newLeg('nfl',P.t+'|'+P.n,l.m);c.push({g,z:Math.abs(proj(P,m)-g.line)/Math.max(1,g.line)})})}
  else if(l.sp==='nhl'){const H=window.NHLH,m=H.M[l.m];H.HD.players.filter(P=>H.avg(H.vals(P,m))>=H.MIN[l.m]&&!have.has(P.t+'|'+P.n)).forEach(P=>{const g=H.newLeg(P.t+'|'+P.n,l.m);c.push({g,z:Math.abs(H.proj(P,m)-g.line)/Math.max(1,g.line)})})}
  else PD.players.filter(P=>P.mp>=22&&!have.has(P.t+'|'+P.n)).forEach(P=>{const g=newLeg('nba',P.t+'|'+P.n,l.m);c.push({g,z:Math.abs(NH.projOf(P,l.m)-g.line)/Math.max(1,g.line)})});
  c.sort((a,b)=>b.z-a.z);let best=null;c.slice(0,14).forEach(({g})=>{const inf=legInfo(g);if(!inf)return;const p=legProb(g,inf,1000);if(!best||p>best.p)best={g,inf,p}});
  if(!best||best.p<=probs[wi]+.03)return{none:true};
  const np=probs.slice();np[wi]=best.p;const ph=np.reduce((a,b)=>a*b,1),ng=gradeCalc(np,ph,comb),og=gradeCalc(probs,pHit,comb);return{best,from:og.sc,to:ng.sc,fromL:og.letter,toL:ng.letter,wi}}
function swapHTML(){if(!SWAP)return'<button class="btn alt" id="parswap" type="button">Find a stronger swap for the weakest leg</button>';
  if(SWAP.none)return'<div class="swap"><b>No clearly stronger swap found</b><small>Nothing in the same market beats this leg by enough. Try changing the side or line.</small></div><button class="btn alt" id="parswap" type="button">Search again</button>';
  const b=SWAP.best,g=b.g;return`<div class="swap"><b>Swap suggestion</b><p>Replace the weakest leg with <b>${esc(b.inf.P.n)} ${g.side} ${g.line} ${b.inf.lab}</b> (${(b.p*100).toFixed(0)}% chance).</p><p class="sg">Grade ${SWAP.from} (${SWAP.fromL}) → <b>${SWAP.to} (${SWAP.toL})</b></p><div class="row2"><button class="btn" id="parswapdo" type="button">Make the swap</button><button class="btn alt" id="parswap" type="button">Search again</button></div></div>`}
function shareCard(infos,probs,gr,comb,pUse){const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),F='Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  const bg=x.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#0d0f14');bg.addColorStop(1,'#1a0d12');x.fillStyle=bg;x.fillRect(0,0,1080,1350);
  const gl=x.createRadialGradient(900,150,0,900,150,520);gl.addColorStop(0,'rgba(225,29,72,.35)');gl.addColorStop(1,'rgba(225,29,72,0)');x.fillStyle=gl;x.fillRect(0,0,1080,1350);
  x.fillStyle='#fff';x.font='800 40px '+F;x.fillText('RJ2KL7TCH',64,98);x.fillStyle='#e11d48';x.font='700 26px '+F;x.fillText('RJ2KLTCH SPORTS RESEARCH',64,138);
  x.fillStyle='#fff';x.font='900 92px '+F;x.fillText(infos.length+'-LEG PARLAY',64,262);
  const col=gr.sc>=70?'#16a34a':gr.sc>=50?'#eab308':'#e11d48';x.fillStyle=col;x.beginPath();x.roundRect(64,300,330,200,28);x.fill();x.fillStyle=gr.sc>=50&&gr.sc<70?'#111':'#fff';{const sz=String(gr.sc).length>2?120:150;x.font='900 '+sz+'px '+F;const w=x.measureText(String(gr.sc)).width;x.fillText(gr.sc,86,452);x.font='800 34px '+F;x.fillText('/100',Math.min(86+w+8,394-x.measureText('/100').width-14),452)}
  x.fillStyle='#fff';x.font='900 84px '+F;x.fillText('Grade '+gr.letter,430,390);x.fillStyle='#9aa0ad';x.font='600 32px '+F;x.fillText('All legs hit '+(pUse*100).toFixed(1)+'% · avg leg '+(probs.reduce((a,b)=>a+b,0)/probs.length*100).toFixed(0)+'%',430,446);
  const rows=infos.slice(0,8),rh=Math.min(104,Math.floor(700/rows.length));let y=560;
  rows.forEach(({l,i},ix)=>{x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.roundRect(64,y,952,rh-12,20);x.fill();x.fillStyle='#fff';x.font='800 36px '+F;let nm=i.P.n;while(x.measureText(nm).width>560&&nm.length>6)nm=nm.slice(0,-1);x.fillText(nm,90,y+(rh-12)/2-4);
    x.fillStyle='#9aa0ad';x.font='600 26px '+F;x.fillText(l.side+' '+l.line+' '+i.lab+' · '+i.t+' '+(i.home?'vs':'@')+' '+i.opp,90,y+(rh-12)/2+30);
    const p=probs[ix],pc=p>=.6?'#16a34a':p>=.45?'#eab308':'#e11d48';x.fillStyle=pc;x.font='900 44px '+F;const t=(p*100).toFixed(0)+'%';x.fillText(t,1016-26-x.measureText(t).width,y+(rh-12)/2+14);y+=rh});
  if(infos.length>8){x.fillStyle='#9aa0ad';x.font='600 28px '+F;x.fillText('+ '+(infos.length-8)+' more',64,y+24)}
  x.fillStyle='#9aa0ad';x.font='600 26px '+F;x.fillText('Chances from a player-game simulator. Research only, not betting advice. 21+',64,1292);
  return c.toDataURL('image/png')}
function gradeBlock(gr,probs,infos,res){const cls=gr.sc>=70?'g':gr.sc>=50?'y':'r',n=probs.length,wi=probs.indexOf(Math.min(...probs));
  let sim='';if(res){const mx=Math.max(...res.cnt);sim=`<div class="mu" style="margin-top:12px">${res.N.toLocaleString()} sims${PS.corr?' · same-game legs treated as correlated':''}</div><div class="phist">${res.cnt.map((c,k)=>`<div class="pcol"><span>${(c/res.N*100).toFixed(c/res.N>=.1?0:1)}%</span><i class="${k===n?'all':''}" style="height:${Math.max(3,c/mx*100)}%"></i><u>${k}</u></div>`).join('')}</div><div class="axr" style="justify-content:center"><span>legs that hit</span></div>
  <div class="evgrid"><div><span>All ${n} hit</span><b class="u">${(res.pAll*100).toFixed(1)}%</b></div><div><span>One leg short</span><b>${n>1?(res.cnt[n-1]/res.N*100).toFixed(1)+'%':'–'}</b></div><div><span>Avg legs hit</span><b>${res.exp.toFixed(1)} / ${n}</b></div></div>`}
  return`<div class="grd ${cls}"><div class="gsc"><b>${gr.sc}</b><span>/ 100</span></div><div class="gin"><em>Parlay grade ${gr.letter}</em><small>Weakest leg: ${esc(infos[wi].i.P.n)} (${(probs[wi]*100).toFixed(0)}%)</small></div></div>
  ${gr.parts.map(p=>`<div class="gpart"><span>${p[0]}</span><div class="gbar"><i style="width:${p[1]}%"></i></div><b>${Math.round(p[1])}</b></div>`).join('')}
  <h5>Simulate this parlay</h5><div class="row2" style="margin-top:0"><div class="segs" id="parn" role="group" aria-label="Simulations">${[10000].map(v=>`<button class="seg${v===PS.n?' on':''}" type="button" data-v="${v}">${v.toLocaleString()}</button>`).join('')}</div><button class="btn" id="parrun" type="button">Run sim</button></div>
  <label class="ck" style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:13px;font-weight:600"><input type="checkbox" id="parcorr"${PS.corr?' checked':''}> Same-game legs move together</label>${sim}`}
try{const sv=parseFloat(localStorage.getItem('parstake'));if(sv>0)PS.stake=sv}catch(e){}
const fa=a=>a>0?'+'+a:''+a;
function legPrice(l,i){if(l.oddsUser&&isFinite(l.odds)&&Math.abs(l.odds)>=100)return{a:l.odds,src:'edited'};
  const e=window.XT&&window.XT.bookFor?window.XT.bookFor(l.sp,i.P.n,l.m):null;
  if(e&&Math.abs(e.l-l.line)<.01){const p=l.side==='Under'?e.u:e.o,b=l.side==='Under'?e.ub:e.ob;if(p!=null)return{a:p,src:b||'book',book:1}}
  return{a:-110,src:'default'}}
function renderParlay(){const box=$('parout');
  if(!PAR.legs.length){box.innerHTML='<div class="empty">No picks yet. Tap the ☆ on any player card (NBA or NFL) to save him here. His side is set to the model\'s lean, and you can flip it.</div>';return}
  const infos=PAR.legs.map(l=>({l,i:legInfo(l)})).filter(x=>x.i);
  const probs=infos.map(x=>legProb(x.l,x.i));
  const comb=1,pHit=probs.reduce((a,b)=>a*b,1);const pr=infos.map(x=>legPrice(x.l,x.i)),dTot=pr.reduce((t,x)=>t*dec2(x.a),1),stk=PS.stake>0?PS.stake:0,toWin=stk*(dTot-1);
  const games={};infos.forEach(x=>{const k=[x.i.t,x.i.opp].sort().join('@');games[k]=(games[k]||0)+1});const sgp=Object.values(games).some(v=>v>1);
  const wi=probs.indexOf(Math.min(...probs));const sig=JSON.stringify([infos.map(x=>[x.l.k,x.l.side,x.l.line]),PS.corr]);if(PS.res&&PS.res.sig!==sig)PS.res=null;const pUse=PS.res?PS.res.pAll:pHit,gr=gradeCalc(probs,pUse,comb);
  box.innerHTML=infos.map(({l,i},ix)=>`<div class="leg"><div class="legh"><span class="av" data-pk="${l.sp}|${i.P?i.P.n:''}" style="${l.sp==='nba'?NH.avs(i.P):l.sp==='nhl'?window.NHLH.avs(i.t):avs(i.t)}">${NH.initials(i.P.n)}</span><div class="who"><button type="button" class="lname" data-open="${ix}">${esc(i.P.n)} ›</button><span>${i.t} ${i.home?'vs':'@'} ${i.opp} · ${i.lab} · ${l.sp.toUpperCase()}</span></div><button class="x" type="button" data-rm="${ix}" aria-label="Remove">✕</button></div>
   <div class="legc"><div class="segs">${['Over','Under'].map(s=>`<button type="button" class="seg${l.side===s?' on':''}" data-side="${ix}|${s}">${s}</button>`).join('')}</div><div class="lnbox"><button class="seg st" data-ld="${ix}|-1" type="button" aria-label="Lower line">−</button><span>${l.line}</span><button class="seg st" data-ld="${ix}|1" type="button" aria-label="Raise line">+</button></div><span class="pbad ${probs[ix]>=.6?'g':probs[ix]>=.45?'y':'r'}">${(probs[ix]*100).toFixed(0)}%</span></div>
   <div class="legp"><label>Odds <input class="oin" type="text" inputmode="numeric" data-od="${ix}" value="${fa(pr[ix].a)}" aria-label="Odds for this play"></label><span class="mu">${pr[ix].book?'best price · '+esc(pr[ix].src):pr[ix].src==='edited'?'your price':'no book price at this line (edit it)'}</span><span class="lwin">$${stk} wins <b>${$$(stk*(dec2(pr[ix].a)-1))}</b></span><button type="button" class="seg bsv" data-savebet="${esc(JSON.stringify({sp:l.sp,type:'prop',player:i.P.n,stat:i.lab,side:l.side,line:String(l.line),odds:fa(pr[ix].a),book:pr[ix].book?pr[ix].src:''}))}">Save bet</button></div></div>`).join('')+
  `<div class="simbox"><div class="evbig u"><span>${infos.length}-leg parlay · chance every leg hits</span><b>${(pUse*100).toFixed(1)}%</b><em>${PS.res?'from '+PS.res.N.toLocaleString()+' simulations':'quick estimate; run the simulation below'}</em></div>
   <div class="payb"><label class="f"><span class="fl">Amount you bet ($)</span><input id="parstake" type="text" inputmode="decimal" value="${stk}" aria-label="Amount you bet"></label>
   <div class="evgrid"><div><span>Parlay odds</span><b>${fAm(dTot)}</b></div><div><span>To win</span><b class="u">${$$(toWin)}</b></div><div><span>Total payout</span><b>${$$(stk+toWin)}</b></div></div>
   <p class="mini">Odds multiply the price of each leg (best book price at the line shown; edit any leg's odds). A ${$$(stk)} bet pays ${$$(toWin)} if every leg hits.</p></div>
   <div class="evgrid"><div><span>Legs</span><b>${infos.length}</b></div><div><span>Average leg</span><b>${(avg(probs)*100).toFixed(0)}%</b></div><div><span>Weakest leg</span><b>${(Math.min(...probs)*100).toFixed(0)}%</b></div></div>
   ${sgp?'<div class="sumline"><b>Some legs are from the same game, so they are likely correlated and the true chance can differ from this.</b></div>':''}</div>
   ${gradeBlock(gr,probs,infos,PS.res)}
   ${whyHTML(gr,probs,infos,pUse,comb,wi)}<div id="parswapbox">${swapHTML()}</div>
   <div class="row2"><button class="btn" id="parshare" type="button">Make shareable card</button><a class="btn alt" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Get the daily card in Discord</a></div><div id="parimg"></div>
   <button class="btn alt" type="button" style="width:100%;margin-top:10px" data-savebet="${esc(JSON.stringify({sp:infos[0].l.sp,type:'parlay',legs:String(infos.length),desc:infos.map(x=>x.i.P.n+' '+x.l.side+' '+x.l.line+' '+x.i.lab).join(', ').slice(0,120),odds:fAm(dTot),amt:String(stk||10)}))}">Save this parlay to My Bets</button><div class="row2"><button class="btn alt" id="parcopy" type="button">Copy slip</button><button class="btn alt" id="parclr" type="button">Clear all</button></div><div id="parmsg" class="mu"></div>`;
  box.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const l=PAR.legs[+b.dataset.open];if(!l)return;PAR.ret=true;
    openLeg(l)});
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{PAR.legs.splice(+b.dataset.rm,1);parSaveRefresh();renderParlay()});
  const sk=$('parstake');if(sk)sk.onchange=()=>{const v=parseFloat(String(sk.value).replace(/[$,]/g,''));PS.stake=isFinite(v)&&v>=0?v:10;try{localStorage.setItem('parstake',PS.stake)}catch(e){}renderParlay()};
  box.querySelectorAll('[data-od]').forEach(inp=>inp.onchange=()=>{const l=PAR.legs[+inp.dataset.od];const v=parseFloat(String(inp.value).replace(/[+\s]/g,''));if(l&&isFinite(v)&&Math.abs(v)>=100){l.odds=v;l.oddsUser=true}else if(l){l.oddsUser=false}parSaveRefresh();renderParlay()});
  box.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{const[i,s]=b.dataset.side.split('|');PAR.legs[+i].side=s;parSaveRefresh();renderParlay()});
  box.querySelectorAll('[data-ld]').forEach(b=>b.onclick=()=>{const[i,d]=b.dataset.ld.split('|'),l=PAR.legs[+i],stp=l.sp==='nfl'?M[l.m].st:l.sp==='nhl'?1:.5;l.line=Math.max(0,Math.round((l.line+(+d)*stp)*100)/100);parSaveRefresh();renderParlay()});
  $('parn').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;PS.n=+b.dataset.v;$('parn').querySelectorAll('.seg').forEach(x=>x.classList.toggle('on',x===b))};
  $('parcorr').onchange=e=>{PS.corr=e.target.checked;PS.res=null;renderParlay()};
  $('parrun').onclick=()=>{const r=runParlaySim(infos,probs,PS.n,PS.corr);r.sig=sig;PS.res=r;renderParlay()};
  const sw=()=>{const b=$('parswap');if(b)b.onclick=()=>{b.textContent='Searching…';b.disabled=true;setTimeout(()=>{SWAP=swapSearch(infos,probs,wi,pHit,comb);SWAP.sig=PAR.legs.map(x=>x.k+x.side+x.line).join();$('parswapbox').innerHTML=swapHTML();sw();const d=$('parswapdo');if(d)d.onclick=()=>{const idx=PAR.legs.indexOf(infos[wi].l);if(idx>=0)PAR.legs[idx]=SWAP.best.g;SWAP=null;PS.res=null;parSaveRefresh();renderParlay()}},30)}};sw();
  if(SWAP&&SWAP.sig!==PAR.legs.map(x=>x.k+x.side+x.line).join()){SWAP=null;$('parswapbox').innerHTML=swapHTML();sw()}
  $('parshare').onclick=()=>{try{const u=shareCard(infos,probs,gr,comb,pUse);$('parimg').innerHTML='<img class="shimg" alt="Shareable parlay card" src="'+u+'"><p class="mu">Press and hold the image to save it or share it. 1080x1350, ready for Instagram.</p>'}catch(e){$('parimg').textContent='Could not draw the card: '+e.message}};
  $('parclr').onclick=()=>{PAR.legs=[];parSaveRefresh();renderParlay()};
  $('parcopy').onclick=()=>{const t=infos.map(({l,i})=>`${i.P.n} ${l.side} ${l.line} ${i.lab} `).join('\n')+`\n${infos.length}-leg parlay · all legs hit ${(pUse*100).toFixed(1)}%`;
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{$('parmsg').textContent='Copied.'}).catch(()=>{$('parmsg').innerHTML='<textarea id="partxt" rows="'+(infos.length+2)+'" readonly style="width:100%;font:inherit;font-size:14px;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg)">'+esc(t)+'</textarea>';$('partxt').select()})}}
addEventListener('hashchange',()=>{if(location.hash==='#parlay')renderParlay()});
parSaveRefresh();
/* ===== Paste lines ===== */
const NBAD=window.NBAD;
const N_MK=[['py',/pass(ing)?\s*y(ar)?d?s?|passing yards/],['ptd',/pass(ing)?\s*t(d|ouchdown)s?/],['cmp',/completions?|\bcomp\b/],['rr',/rush\s*\+\s*rec|rush\s*&\s*rec|rush and rec/],['car',/carries|rush(ing)?\s*att(empts?)?/],['ry',/rush(ing)?\s*y(ar)?d?s?|rushing yards/],['rcy',/rec(eiving)?\s*y(ar)?d?s?|receiving yards/],['rec',/receptions?|\brec\b|catches/],['tgt',/targets?/],['td',/anytime|any time|\btd\b/]];
const B_MK=[['pra',/pts\s*\+\s*reb\s*\+\s*ast|\bpra\b|points\s*\+\s*rebounds\s*\+\s*assists/],['pr',/pts\s*\+\s*reb|points\s*\+\s*rebounds|\bpr\b/],['pa',/pts\s*\+\s*ast|points\s*\+\s*assists|\bpa\b/],['ra',/reb\s*\+\s*ast|rebounds\s*\+\s*assists|\bra\b/],['stocks',/stl\s*\+\s*blk|stocks|steals\s*\+\s*blocks/],['tpm',/threes?|3\s*-?pt|3pm|three pointers?|3-pointers? made/],['pts',/points?|\bpts\b/],['reb',/rebounds?|\breb\b/],['ast',/assists?|\bast\b/],['stl',/steals?/],['blk',/blocks?/],['tov',/turnovers?/]];
const nrm=s=>s.toLowerCase().replace(/[.'’]/g,'').replace(/\s+(jr|sr|ii|iii|iv)$/,'').replace(/\s+/g,' ').trim();
const PLK='plines_text';
function findPlayer(list,nm){const q=nrm(nm);let r=list.filter(p=>nrm(p.n)===q);if(r.length)return r[0];
  const parts=q.split(' ');if(parts.length>=2){const fi=parts[0][0],ln=parts.slice(1).join(' ');r=list.filter(p=>{const w=nrm(p.n).split(' ');return w.slice(1).join(' ')===ln&&w[0][0]===fi&&(parts[0].length===1||w[0].startsWith(parts[0]))});if(r.length)return r[0]}
  r=list.filter(p=>nrm(p.n).endsWith(' '+q));if(r.length===1)return r[0];return null}
function parseLines(text){const out={nba:{},nfl:{}},nope=[];let ok=0;
  text.split(/\r?\n/).forEach(raw=>{const ln=raw.trim();if(!ln)return;
    const mm=ln.match(/(-?\d+(?:\.\d+)?)\s*(?:over|under|o|u)?\s*(?:\(.*\))?\s*$/i);if(!mm){nope.push(ln);return}
    const line=parseFloat(mm[1]);let rest=ln.slice(0,mm.index).replace(/[,|;:\t]+/g,' ').replace(/\b(over|under)\b/ig,' ').trim();
    const low=rest.toLowerCase();let done=false;
    for(const[sp,list,defs]of [['nfl',ND.players,N_MK],['nba',NBAD.players,B_MK]]){
      for(const[k,re]of defs){const m=low.match(re);if(!m)continue;const nm=rest.slice(0,m.index).trim()||rest.slice(m.index+m[0].length).trim();if(!nm)continue;
        const P=findPlayer(list,nm);if(!P)continue;
        if(sp==='nfl'&&!M[k].pos.includes(P.pos))continue;
        out[sp][P.t+'|'+P.n+'|'+k]=line;ok++;done=true;break}
      if(done)break}
    if(!done)nope.push(ln)});
  return{out,ok,nope}}
function applyLines(text,silent){const r=parseLines(text);window.PL.nba=r.out.nba;window.PL.nfl=r.out.nfl;
  // clear manual overrides so pasted lines show
  for(const k of Object.keys(r.out.nfl))delete LN[k];
  const nb=Object.keys(r.out.nba).length,nf=Object.keys(r.out.nfl).length;
  if(!silent){$('plmsg').innerHTML=r.ok?`<div class="evbig u"><span>Saved</span><b style="font-size:22px">${r.ok} line${r.ok>1?'s':''} applied</b><em>NFL ${nf} · NBA ${nb}. They are now the lines on the player cards, graphs and simulators.</em></div>`:'<div class="empty">No lines could be read yet. Use one per line, like: James Cook, Rush Yds, 59.5</div>';
    $('plmiss').innerHTML=r.nope.length?`<div class="empty" style="margin-top:8px"><b>Couldn't read ${r.nope.length}:</b><br>${r.nope.slice(0,8).map(esc).join('<br>')}${r.nope.length>8?'<br>…':''}</div>`:''}
  window.dispatchEvent(new Event('plines'));return r}
$('plsave').onclick=()=>{const t=$('pltext').value;try{localStorage.setItem(PLK,t)}catch(e){}applyLines(t)};
$('plclear').onclick=()=>{$('pltext').value='';try{localStorage.removeItem(PLK)}catch(e){}window.PL.nba={};window.PL.nfl={};$('plmsg').innerHTML='<div class="empty">Lines cleared. Players are back to their average-based lines.</div>';$('plmiss').innerHTML='';window.dispatchEvent(new Event('plines'))};
addEventListener('plines',()=>{if(D2&&D2.id&&!$('ndetail').hidden)renderDet();else renderProps()});
try{const t=localStorage.getItem(PLK);if(t){$('pltext').value=t;applyLines(t,true)}}catch(e){}
$('plex').onclick=()=>{$('pltext').value=['James Cook, Rush Yds, 59.5','Josh Allen, Pass Yds, 244.5','CeeDee Lamb, Receptions, 6.5','Jalen Johnson, Points, 19.5','Anthony Davis, Pts+Reb+Ast, 38.5'].join('\n')};
setHome();renderProps();renderMatch();renderTrend();
window.SIDEFN.push(()=>{if(!D2.id||$('ndetail').hidden)return;dChart();const d=$('dres');if(d&&d.innerHTML&&D2.simArgs){D2.sres=simHTML(...D2.simArgs);d.innerHTML=D2.sres}});
window.NFLH={gameOf,oppOf,ND,M,MK,vals,lineOf,proj,oppRank,grade,avs,legInfo,legProb,newLeg,openLeg,gradeCalc,runParlaySim,parSaveRefresh};
})();
