(function(){
const HD=JSON.parse(document.getElementById('nhldata').textContent);
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,f1=x=>x.toFixed(1),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gameOf=t=>HD.games.find(g=>g.away===t||g.home===t),oppOf=t=>{const g=gameOf(t);return g.away===t?g.home:g.away};
const HC={ANA:'#f47a38',BOS:'#fcb514',BUF:'#003087',CGY:'#c8102e',CAR:'#cc0000',CHI:'#cf0a2c',COL:'#6f263d',CBJ:'#002654',DAL:'#006847',DET:'#ce1126',EDM:'#041e42',FLA:'#c8102e',LAK:'#111',MIN:'#154734',MTL:'#af1e2d',NSH:'#ffb81c',NJD:'#ce1126',NYI:'#00539b',NYR:'#0038a8',OTT:'#c52032',PHI:'#f74902',PIT:'#fcb514',SEA:'#001628',SJS:'#006d75',STL:'#002f87',TBL:'#002868',TOR:'#00205b',UTA:'#6cace4',VAN:'#00205b',VGK:'#b4975a',WSH:'#c8102e',WPG:'#041e42'};
const avs=t=>{const c=HC[t]||'#555';return`background:linear-gradient(135deg,${c} 55%,#e8e8ee 56%);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)`};
const initials=n=>{const p=n.replace(/[.']/g,'').split(' ');return(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase()};
const M={sog:{l:'Shots on Goal',g:l=>l[6],al:'sog'},pts:{l:'Points',g:l=>l[5],al:'pts'},g:{l:'Goals',g:l=>l[3],al:'g'},a:{l:'Assists',g:l=>l[4],al:'a'},hits:{l:'Hits',g:l=>l[7],al:'hits'},blk:{l:'Blocked Shots',g:l=>l[8],al:'blk'}};
const MK=Object.keys(M),MIN={sog:1.5,pts:.35,g:.18,a:.2,hits:.8,blk:.5};
const vals=(P,m)=>P.logs.map(m.g);
const base=(P,m)=>{const v=vals(P,m);return .35*avg(v)+.4*avg(v.slice(-10))+.25*avg(v.slice(-5))};
const oppRatio=(P,m)=>{const O=HD.teams[oppOf(P.t)];return O?O.al[m.al]/HD.league[m.al]:1};
const oppF=(P,m)=>clamp(1+.6*(oppRatio(P,m)-1),.8,1.25);
const proj=(P,m)=>base(P,m)*oppF(P,m);
const LN={};const lineOf=(P,m)=>{const k=P.t+'|'+P.n+'|'+m.k;let bk=window.XT&&window.XT.bookFor?window.XT.bookFor('nhl',P.n,m.k):null;return LN[k]!=null?LN[k]:bk?bk.l:Math.floor(proj(P,m))+.5};
MK.forEach(k=>M[k].k=k);
const oppRank=(P,m)=>{const O=HD.teams[oppOf(P.t)];return O?O.rk[m.al]:16};
const grade=r=>{const sc=r*30/32;for(const[th,g]of[[26,'A+'],[24,'A'],[22,'A-'],[20,'B+'],[18,'B'],[16,'B-'],[14,'C+'],[12,'C'],[10,'C-'],[8,'D+'],[6,'D'],[4,'D-']])if(sc>=th)return g;return'F'};
const gcls=g=>g[0]==='A'?'g':g[0]==='B'?'l':g[0]==='C'?'y':g[0]==='D'?'o':'r';
function simP(P,m,N,line,opt){opt=opt||{};const v=vals(P,m),n=v.length,f=opt.f!=null?opt.f:oppF(P,m);const w=v.map((_,i)=>Math.pow(.92,n-1-i)),tw=w.reduce((a,b)=>a+b,0),cw=[];let s=0;w.forEach(x=>{s+=x/tw;cw.push(s)});
  let ov=0,un=0,pu=0,tot=0;const b={};for(let t=0;t<N;t++){const u=Math.random();let i=cw.findIndex(c=>u<=c);if(i<0)i=n-1;let x=v[i]*f;const lo=Math.floor(x);x=lo+(Math.random()<x-lo?1:0);tot+=x;b[x]=(b[x]||0)+1;if(x>line)ov++;else if(x<line)un++;else pu++}
  return{over:ov/N,under:un/N,push:pu/N,mean:tot/N,b,N}}
/* ---- parlay hooks ---- */
const legInfo=l=>{const P=HD.players.find(p=>p.t+'|'+p.n===l.id);if(!P)return null;const g=gameOf(P.t);return{P,lab:M[l.m].l,opp:oppOf(P.t),home:g.home===P.t,t:P.t}};
const legProb=(l,info,N)=>{const r=simP(info.P,M[l.m],N||2000,l.line),dn=1-r.push||1;return(l.side==='Over'?r.over:r.under)/dn};
const newLeg=(id,m)=>{const P=HD.players.find(p=>p.t+'|'+p.n===id),line=lineOf(P,M[m]);return{k:window.PAR.key('nhl',id,m),sp:'nhl',id,m,line,side:proj(P,M[m])>=line?'Over':'Under',odds:-110}};
/* ---- home ---- */
const NS={m:'sog',game:'all',q:'',shown:30,open:null,sort:'match'};
function setHome(){$('nhstats').innerHTML=`<div><span>Games</span><b>${HD.games.length}</b></div><div><span>Skaters</span><b>${HD.players.length}</b></div><div><span>Data thru</span><b>${HD.asof.slice(5)}</b></div>`;
  $('nhslate').innerHTML=HD.games.map((x,i)=>`<div class="gm"><span class="t">${x.time}</span><b>${x.away}</b><em>@</em><b>${x.home}</b><span class="go"><button type="button" class="lk" data-g="${i}">Props</button></span></div>`).join('');
  $('nhslate').querySelectorAll('.lk').forEach(b=>b.onclick=()=>{NS.game=b.dataset.g;$('nhgame').value=NS.game;NS.shown=30;NS.open=null;renderProps();location.hash='nhprops'});
  $('nhday').textContent=HD.day.slice(5)}
function inGame(P){if(NS.game==='all')return true;const g=HD.games[+NS.game];return P.t===g.away||P.t===g.home}
function chart(P,m,line){const v=vals(P,m).slice(-10),W=340,H=120,bw=W/Math.max(v.length,1),mx=Math.max(line*1.4,...v,1);
  return`<svg viewBox="0 0 ${W} ${H+16}" class="nhchart" role="img" aria-label="Last ${v.length} games vs line">${v.map((x,i)=>{const h=x/mx*H;return`<rect x="${(i*bw+3).toFixed(1)}" y="${(H-h).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${Math.max(h,1).toFixed(1)}" rx="3" fill="${x>line?'var(--g)':'var(--red)'}"/><text x="${(i*bw+bw/2).toFixed(1)}" y="${H+12}" text-anchor="middle" font-size="10" fill="var(--muted)">${x}</text>`}).join('')}<line x1="0" x2="${W}" y1="${(H-line/mx*H).toFixed(1)}" y2="${(H-line/mx*H).toFixed(1)}" stroke="var(--fg)" stroke-dasharray="4 3" opacity=".6"/></svg>`}
function renderProps(){const m=M[NS.m];$('nhmseg').innerHTML=MK.map(k=>`<button class="mk${k===NS.m?' on':''}" data-m="${k}" type="button">${M[k].l}</button>`).join('');
  $('nhmseg').querySelectorAll('.mk').forEach(b=>b.onclick=()=>{NS.m=b.dataset.m;NS.shown=30;NS.open=null;renderProps()});
  let ps=HD.players.filter(P=>inGame(P)&&(NS.q===''||P.n.toLowerCase().includes(NS.q))&&avg(vals(P,m))>=MIN[NS.m]);
  const rows=ps.map(P=>({P,sc:oppRank(P,m),pj:proj(P,m)}));rows.sort((a,b)=>NS.sort==='proj'?b.pj-a.pj:b.sc-a.sc||b.pj-a.pj);
  $('nhcount').textContent=rows.length+' players · '+m.l;
  $('nhlist').innerHTML=rows.slice(0,NS.shown).map(({P,sc,pj})=>{const g=grade(sc),line=lineOf(P,m),v=vals(P,m).slice(-10),h=v.filter(x=>x>line).length,open=NS.open===P.t+'|'+P.n,opp=oppOf(P.t),home=gameOf(P.t).home===P.t,lean=pj>line?'Over':'Under',diff=Math.abs(pj-line);
    let ex='';if(open){const r=simP(P,m,2000,line),pl=lean==='Over'?r.over:r.under;ex=window.XT.alerts('nhl',P)+`<div class="ex2">${chart(P,m,line)}<div class="grid4"><div><span>Season avg</span><b>${f1(avg(vals(P,m)))}</b></div><div><span>L10 avg</span><b>${f1(avg(v))}</b></div><div><span>L5 avg</span><b>${f1(avg(vals(P,m).slice(-5)))}</b></div><div><span>${opp} allows rk</span><b>#${sc}</b></div><div><span>TOI/game</span><b>${P.toi}</b></div><div><span>Sim ${lean}</span><b>${(pl*100).toFixed(0)}%</b></div></div><p class="mu">10,000 sims: ${lean} ${line} hits ${(pl*100).toFixed(0)}%, average ${f1(r.mean)}. Lower rank = tougher defense.</p><div class="row2"><button class="btn nhopen" type="button">Full page: change the defense &amp; graph</button></div></div>`}
    return`<article class="pc" data-id="${esc(P.t+'|'+P.n)}">${window.NBAH.starBtn('nhl',P.t+'|'+P.n,m.k)}<button class="ph" type="button"><span class="av" data-pk="nhl|${P.n}" style="${avs(P.t)}">${initials(P.n)}</span><span><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${P.pos} · ${gameOf(P.t).time}</div></span><span class="chev">${open?'⌃':'⌄'}</span></button>
    <div class="hit"><span>L${v.length} hit</span><span class="sq">${Array.from({length:10},(_,i)=>{const x=v[i-(10-v.length)];return x!=null?`<i class="${x>line?'h':''}"></i>`:'<i class="n"></i>'}).join('')}</span><span class="hr ${v.length?(h/v.length>=.6?'h':h/v.length>=.4?'m':'l'):'m'}">${h}/${v.length}</span><span>Matchup <span class="gr ${gcls(g)}">${g}</span> <small>D #${Math.round(sc)}</small></span></div>
    <div class="lnrow"><div class="lnbox"><button class="seg st" data-d="-1" type="button" aria-label="Lower line">−</button><span>${line} <small>${m.l}</small></span><button class="seg st" data-d="1" type="button" aria-label="Raise line">+</button></div><span class="pill ${diff<.25?'':lean==='Over'?'e':'n'}">Proj ${f1(pj)}${diff<.25?' · even':' · '+lean+' '+f1(diff)}</span></div>${window.XT.bk('nhl',P.n,m.k,line,lean)}${window.XT.bt(vals(P,m),line,lean)}${ex}</article>`}).join('')||'<div class="empty">No players match.</div>';
  $('nhmore').hidden=rows.length<=NS.shown;
  $('nhlist').querySelectorAll('.pc').forEach(c=>{const id=c.dataset.id,P=HD.players.find(x=>x.t+'|'+x.n===id);
    const op=c.querySelector('.nhopen');if(op)op.onclick=()=>openDet(id,NS.m);
    c.querySelector('.ph').onclick=()=>{NS.open=NS.open===id?null:id;renderProps()};
    c.querySelectorAll('.lnbox .st').forEach(b=>b.onclick=()=>{LN[P.t+'|'+P.n+'|'+m.k]=Math.max(.5,lineOf(P,m)+(+b.dataset.d));renderProps()})})}
const open=(id,m)=>openDet(id,m);

/* ---- detail page ---- */
const DT={id:null,k:'sog',n:10,wr:null,toi:null,x:null,pp:null,sv:null};
const LS={};MK.forEach(k=>{LS[k]=Object.values(HD.teams).map(t=>t.al[M[k].al]).sort((a,b)=>a-b)});
const allowedAt=(m,r)=>LS[m.k][clamp(Math.round(r),1,LS[m.k].length)-1];
const fAt=(m,r)=>clamp(1+.6*(allowedAt(m,r)/HD.league[m.al]-1),.8,1.25);
const curP=()=>HD.players.find(p=>p.t+'|'+p.n===DT.id);
/* ---- key stats per market: what moves each bet (slider 2) ---- */
const tAvg=(L,i)=>L.length?L.reduce((a,l)=>a+(+l[i]||0),0)/L.length:0;
const KX={sog:{l:'His shot attempts / game',src:(P)=>tAvg(P.logs.slice(-10),13),min:0,max:12,st:.1,pow:.8,why:'Shot attempts (on goal + missed + blocked) are the best predictor of shots on goal'},
  g:{l:'His shots / game',src:(P)=>tAvg(P.logs.slice(-10),6),min:0,max:6,st:.1,pow:1,why:'Goals come from shots: projection = shots × his shooting %'},
  a:{l:'Team goals / game',src:(P)=>HD.teams[P.t].pf.g,min:2,max:4.5,st:.05,pow:1,why:'Assists follow team scoring'},
  pts:{l:'Team goals / game',src:(P)=>HD.teams[P.t].pf.g,min:2,max:4.5,st:.05,pow:1,why:'Points follow team scoring'},
  hits:{l:'Opponent hits / game',src:(P)=>HD.teams[oppOf(P.t)].pf.hits,min:12,max:32,st:.5,pow:.5,why:'Physical games create more hits both ways'},
  blk:{l:'Opponent shots / game',src:(P)=>HD.teams[oppOf(P.t)].pf.sog,min:20,max:38,st:.5,pow:1,why:'More shots coming at him = more blocks'}};
const toiOf=P=>tAvg(P.logs.slice(-10),9)||15;
const ppOf=P=>tAvg(P.logs.slice(-10),15);
const TX=t=>(HD.teams[t]&&HD.teams[t].x)||{};
const dnum2=d=>{const[a,b]=String(d).split('-').map(Number);return(a>=8?0:400)+a*31+b};
/* likely starting goalie: most starts in the last 5; on a back-to-back the goalie who played yesterday usually sits */
function likelyG(t){const T=HD.teams[t]||{},G=(T.gl&&T.gl.g||[]).filter(g=>g.sv!=null);const DF=((window.XT&&window.XT.news?window.XT.news():{}).nhlg||{})[t];
  if(DF&&DF.n){const ln=String(DF.n).split(' ').slice(-1)[0].toLowerCase(),m=G.find(g=>String(g.n).toLowerCase().endsWith(ln)),sv=m?m.sv:parseFloat(DF.sv);if(sv)return{n:m?m.n:DF.n,sv,gs:m?m.gs:null,why:(DF.st==='Confirmed'?'confirmed':DF.st==='Likely'?'likely':'projected')+' by DailyFaceoff',backup:!!(m&&G[0]&&m!==G[0]),conf:DF.st}}
  if(!G.length)return null;const lg=T.gl.lastgame||'',day=String(HD.day||''),b2b=lg&&day&&dnum2(day.slice(5))-dnum2(lg.slice(5))===1;
  let g=G[0],why='most starts lately';if(b2b&&G[1]&&g.last===lg){g=G[1];why='back-to-back: starter played yesterday'}return Object.assign({},g,{b2b,why,backup:g!==G[0]})}
const gSv=t=>{const g=likelyG(t);return g&&g.sv?g.sv:(HD.league.sv||.9)};
const teamSv=t=>{const T=HD.teams[t];return T&&T.gl&&T.gl.tsv?T.gl.tsv:(HD.league.sv||.9)};
const PPW={g:2,a:2,pts:2,sog:.8,hits:-.3,blk:-.5};   /* a power-play minute is worth ~3x an even-strength minute for scoring, less for shots, and hurts hits/blocks */
const keyF=(P,m)=>{const t0=toiOf(P),t=DT.toi==null?t0:DT.toi,k=KX[m.k],x0=k.src(P)||1,x=DT.x==null?x0:DT.x,p0=ppOf(P),pp=DT.pp==null?p0:DT.pp,opp=oppOf(P.t),s0=gSv(opp),sv=DT.sv==null?s0:DT.sv;
  const fpp=Math.max(.3,1+PPW[m.k]*(pp-p0)/Math.max(t0,1)),fg=['g','a','pts'].includes(m.k)?Math.pow((1-sv)/Math.max(1-s0,.01),m.k==='g'?1:.7):1;
  return{t0,t,x0,x,p0,pp,s0,sv,f:Math.pow(t/t0,.9)*Math.pow(x/x0,k.pow)*fpp*fg}};

/* ---- key stats grid: the numbers that matter most for each bet ---- */
function teamTT(t){const g=window.XT&&window.XT.gameOdds?(()=>{const G=gameOf(t);return G?window.XT.gameOdds('nhl',G.away,G.home):null})():null;if(!g||!g.tot||!g.ml||!g.ml.a||!g.ml.h)return null;
  const im=a=>a>0?100/(a+100):-a/(-a+100),pa=im(g.ml.a[0]),ph=im(g.ml.h[0]),G=gameOf(t),pw=(G.away===t?pa:ph)/(pa+ph),tot=g.tot.o[0];return tot*(.5+(pw-.5)*.55)}
function statGrid(P,m,opp){const L=P.logs.slice(-10),O=HD.teams[opp],X=TX(opp),gl=likelyG(opp),lg=HD.league,tt=teamTT(P.t),c=(a,b,cl)=>`<div><span>${a}</span><b class="${cl||''}">${b}</b></div>`,rkc2=r=>r>=23?'u':r<=10?'d':'';
  const me=[c('Shot attempts / g',f1(tAvg(L,13))),c('Shots on goal / g',f1(tAvg(L,6))),c('Expected goals / g',tAvg(L,14).toFixed(2)),c('Ice time',f1(tAvg(L,9))+' min'),c('Power-play time',tAvg(L,15).toFixed(1)+' min',tAvg(L,15)>=2?'u':''),c('PP points (L10)',L.reduce((a,l)=>a+(+l[16]||0),0))];
  const them=[c(opp+' goalie',gl?esc(gl.n)+' '+gl.sv.toFixed(3).slice(1):'–',gl&&gl.sv<lg.sv?'u':gl&&gl.sv>lg.sv+.01?'d':''),c('Shot attempts allowed',(X.ca!=null?f1(X.ca):'–')+(X.rk_ca?' #'+X.rk_ca:''),rkc2(X.rk_ca)),c('Expected goals allowed',(X.xga!=null?X.xga.toFixed(2):'–')+(X.rk_xga?' #'+X.rk_xga:''),rkc2(X.rk_xga)),c('Power plays given / g',(X.pk!=null?X.pk.toFixed(1):'–')+(X.rk_pk?' #'+X.rk_pk:''),rkc2(X.rk_pk)),c(m.l+' allowed',f1(O.al[m.al])+' #'+O.rk[m.al],rkc2(O.rk[m.al])),c(P.t+' projected goals',tt?tt.toFixed(1):'–',tt&&tt>=3.3?'u':tt&&tt<2.7?'d':'')];
  return`<p class="mu" style="margin-top:0"><b>${esc(P.n)}, last 10 games</b></p><div class="evgrid">${me.join('')}</div>${P.lm&&P.lm.length?`<p class="mu"><b>Linemates (last 3 games):</b> ${P.lm.map(n=>esc(n)+((P.lmt||[]).includes(n)?' ★':'')).join(', ')}${P.pu&&P.pu.length?` · <b>power play with:</b> ${P.pu.map(n=>esc(n)+((P.lmt||[]).includes(n)?' ★':'')).join(', ')}`:''}${(P.lmt||[]).length?` <span>(★ = top-3 ${P.t} scorer: ${P.lmt.map(esc).join(', ')})</span>`:''}</p>`:''}<p class="mu"><b>Tonight vs ${opp}</b>${gl?` · likely goalie ${esc(gl.n)} (${gl.why}${gl.backup?', backup':''}), league save % ${lg.sv.toFixed(3).slice(1)}`:''}</p><div class="evgrid">${them.join('')}</div>
  <p class="mu">Ranks: #32 = gives up the most (best for overs). Green = helps the over, red = hurts it. Projected goals come from tonight's total and moneyline. Linemates come from shared even-strength ice time in the play-by-play.</p>`}
/* ---- backtest of supporting stats (all skaters in the data, last 30 games each) ---- */
const BT={};const LINE0=(m,v)=>['g','a','pts'].includes(m.k)?.5:Math.max(.5,Math.floor(avg(v))+.5);
const dnum=d=>{const[a,b]=String(d).split('-').map(Number);return(a>=8?0:400)+a*31+b};
const CONDS=[
 ['soft','Soft defense (opp. rank #22–#32)',(c)=>c.rk>=22],['tough','Tough defense (opp. rank #1–#10)',(c)=>c.rk<=10],
 ['home','Home game',(c)=>c.home],['away','Road game',(c)=>!c.home],
 ['tup','Ice time trending up (L5 ≥ L20 + 1 min)',(c)=>c.t5>=c.t20+1],['tdn','Ice time trending down (L5 ≤ L20 − 1 min)',(c)=>c.t5<=c.t20-1],
 ['big','Big minutes (19+ min last 10)',(c)=>c.t10>=19],['hot','Hot: last-5 average above the line',(c)=>c.a5>c.line],
 ['cold','Cold: last-5 average under 60% of the line',(c)=>c.a5<c.line*.6],['vol','Shooter: 3+ shots per game last 10',(c)=>c.s10>=3],
 ['pp','Power-play scorer (PP goal in last 10)',(c)=>c.pp>0],['b2b','Back-to-back (played yesterday)',(c)=>c.b2b],
 ['att','Shot attempts 6+ per game (last 10)',(c)=>c.cf10>=6],['pp1','Top power-play unit (2+ PP min per game)',(c)=>c.pp10>=2],['xg','High expected goals (0.30+ per game)',(c)=>c.xg10>=.3],
 ['ppp','Power-play points (2+ in last 10)',(c)=>c.ppp10>=2],['oca','Opponent allows lots of shot attempts (#23–#32)',(c)=>c.orca>=23],['oxg','Opponent allows lots of expected goals (#23–#32)',(c)=>c.orxg>=23],
 ['opk','Opponent takes lots of penalties (#23–#32)',(c)=>c.orpk>=23],['osv','Weak opposing goaltending (team save % under .885)',(c)=>c.osv<.885],['gsv','Strong opposing goaltending (team save % .905+)',(c)=>c.osv>=.905],['tl','Skates with a top-3 team scorer (even-strength linemate)',(c)=>c.tl]];
const ctxAt=(P,m,i,line)=>{const pre=P.logs.slice(Math.max(0,i-20),i),p10=pre.slice(-10),p5=pre.slice(-5),l=P.logs[i]||[],o=l[1];
  const ox=TX(o);return{tl:!!((i<P.logs.length?l:P.logs[P.logs.length-1]||[])[17]),cf10:tAvg(p10,13),pp10:tAvg(p10,15),xg10:tAvg(p10,14),ppp10:p10.reduce((a,x)=>a+(+x[16]||0),0),orca:ox.rk_ca||16,orxg:ox.rk_xga||16,orpk:ox.rk_pk||16,osv:teamSv(o),rk:HD.teams[o]?HD.teams[o].rk[m.al]:16,home:!!l[2],t5:tAvg(p5,9),t10:tAvg(p10,9),t20:tAvg(pre,9),a5:avg(p5.map(m.g)),s10:tAvg(p10,6),pp:p10.reduce((a,x)=>a+(+x[11]||0),0),b2b:pre.length&&i<P.logs.length?dnum(l[0])-dnum(pre[pre.length-1][0])===1:false,line}};
function backtest(m){if(BT[m.k])return BT[m.k];const rows=[];HD.players.forEach(P=>{const v=vals(P,m);for(let i=10;i<P.logs.length;i++){const line=LINE0(m,v.slice(i-10,i)),c=ctxAt(P,m,i,line);rows.push([c,v[i]])}});
  const out={n:rows.length,all:{},c:{}};const sum=(R,side)=>{const h=R.filter(([c,x])=>side==='Over'?x>c.line:x<c.line).length,p=R.filter(([c,x])=>x===c.line).length,d=R.length-p;return d?h/d:0};
  ['Over','Under'].forEach(sd=>out.all[sd]=sum(rows,sd));CONDS.forEach(([k,,fn])=>{const R=rows.filter(([c])=>fn(c));out.c[k]={n:R.length,Over:sum(R,'Over'),Under:sum(R,'Under')}});return BT[m.k]=out}
const roiAt=(p,am)=>{const d=am>0?1+am/100:1+100/-am;return p*(d-1)-(1-p)};
const ctxNow=(P,m,line)=>{const c=ctxAt(P,m,P.logs.length,line),g=gameOf(P.t);c.home=g.home===P.t;c.rk=oppRank(P,m);c.osv=gSv(oppOf(P.t));c.b2b=(()=>{const last=P.logs[P.logs.length-1];if(!last)return false;const t=String(HD.day||'').slice(5);return t?dnum(t)-dnum(last[0])===1:false})();return c};
function keyStats(P,m,line,lean){const bt=backtest(m),c=ctxNow(P,m,line),bk=window.XT&&window.XT.bookFor?window.XT.bookFor('nhl',P.n,m.k):null,pr=bk&&Math.abs(bk.l-line)<.01?(lean==='Over'?bk.o:bk.u):null,px=pr==null?-110:pr,base=bt.all[lean];
  const L=CONDS.map(([k,lab,fn])=>{const s=bt.c[k];return{k,lab,on:!!fn(c),n:s.n,p:s[lean],lift:s[lean]-base,roi:roiAt(s[lean],px)}}).filter(x=>x.n>=40).sort((a,b)=>b.lift-a.lift);return{L,base,px,pr,n:bt.n}}
function keyBox(P,m,line,lean){const K=keyStats(P,m,line,lean),pc=x=>(x*100).toFixed(0)+'%',sg=x=>(x>=0?'+':'')+(x*100).toFixed(1)+'%';
  return`<p class="mu" style="margin-top:0">Every ${m.l.toLowerCase()} result for the skaters in the data (${K.n.toLocaleString()} games) split by each stat. All games went ${lean.toLowerCase()} ${pc(K.base)} of the time. ROI is what a $1 ${lean.toLowerCase()} bet returned in those games at ${K.pr!=null?'tonight\'s best price '+(K.px>0?'+':'')+K.px:'-110'}. ✓ = true for ${esc(P.n.split(' ').slice(-1)[0])} tonight.</p>
  <div class="tw"><table><thead><tr><th>Supporting stat</th><th>Games</th><th>${lean} %</th><th>vs all</th><th>ROI</th></tr></thead><tbody>${K.L.map(x=>`<tr class="${x.on?'hl':''}"><td class="pl"><b>${x.on?'✓ ':''}${x.lab}</b></td><td>${x.n}</td><td>${pc(x.p)}</td><td class="${x.lift>=0?'u':'d'}"><b class="${x.lift>=0?'u':'d'}">${sg(x.lift)}</b></td><td><b class="${x.roi>=0?'u':'d'}">${sg(x.roi)}</b></td></tr>`).join('')}</tbody></table></div>`}

const PFR={};MK.forEach(k=>{const e=Object.entries(HD.teams).map(([t,o])=>[t,o.pf[M[k].al]]).sort((a,b)=>b[1]-a[1]);PFR[k]={};e.forEach(([t],i)=>PFR[k][t]=i+1)});
const rkc=r=>r<=8?'r':r<=16?'o':r<=24?'y':'g';
function openDet(id,m){window.XT.spl='all';DT.id=id;DT.k=m||DT.k;DT.wr=null;DT.toi=null;DT.x=null;DT.pp=null;DT.sv=null;DT.n=10;$('nhwrap').hidden=true;$('nhdetail').hidden=false;renderDet();window.scrollTo(0,0)}
function closeDet(){DT.id=null;$('nhdetail').hidden=true;$('nhwrap').hidden=false;renderProps();window.scrollTo(0,0);if(window.PAR.ret){const r=window.PAR.ret===true?'parlay':window.PAR.ret;window.PAR.ret=false;location.hash=r}}
function dchart(P,m,line,L,band){try{window.__cb=window.XT&&window.XT.bookFor?window.XT.bookFor('nhl',P.n,m.k):null}catch(e){window.__cb=null}if(window.GSMODE()==='pro')return window.proChart(L.map(l=>{const rk=HD.teams[l[1]]?HD.teams[l[1]].rk[m.al]:16;return{v:m.g(l),opp:l[1],home:!!l[2],d:l[0].replace('-','/'),on:!band||(rk>=band[0]&&rk<=band[1])}}),line,{});const W=360,H=210,pt=26,pb=44,pl=8,pr=8,cw=W-pl-pr,n=Math.max(L.length,1),bw=cw/n,vs=L.map(m.g),mx=Math.max(line*1.35,...vs,1.5),y=v=>pt+(H-pt-pb)*(1-v/mx);
  let s=`<svg viewBox="0 0 ${W} ${H}" class="nhchart" role="img" aria-label="Last ${L.length} games vs line">`;
  L.forEach((l,i)=>{const v=m.g(l),rk=HD.teams[l[1]]?HD.teams[l[1]].rk[m.al]:16,on=!band||(rk>=band[0]&&rk<=band[1]),x=pl+i*bw,yy=y(v);
    s+=`<g opacity="${on?1:.28}"><rect x="${(x+bw*.14).toFixed(1)}" y="${yy.toFixed(1)}" width="${(bw*.72).toFixed(1)}" height="${Math.max(H-pb-yy,1.5).toFixed(1)}" rx="3" fill="${v===line?'var(--muted)':window.hitS(v,line)?'var(--g)':'var(--red)'}"/><text x="${(x+bw/2).toFixed(1)}" y="${(yy-4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="var(--fg)">${v}</text>
    <text x="${(x+bw/2).toFixed(1)}" y="${H-pb+13}" text-anchor="middle" font-size="9" fill="var(--muted)">${l[2]?'vs':'@'}</text><text x="${(x+bw/2).toFixed(1)}" y="${H-pb+24}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--fg)">${l[1]}</text><text x="${(x+bw/2).toFixed(1)}" y="${H-pb+35}" text-anchor="middle" font-size="8.5" fill="var(--muted)">${l[0].replace('-','/')}</text></g>`});
  s+=`<line x1="0" x2="${W}" y1="${y(line).toFixed(1)}" y2="${y(line).toFixed(1)}" stroke="var(--fg)" stroke-dasharray="5 4" opacity=".7"/><text x="${W-2}" y="${(y(line)-4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="900" fill="var(--fg)">${line}</text></svg>`;return s}
function dcalc(){const P=curP(),m=M[DT.k],line=lineOf(P,m),opp=oppOf(P.t),O=HD.teams[opp],act=O.rk[m.al];if(DT.wr==null)DT.wr=act;const r=DT.wr,kf=keyF(P,m),fr=fAt(m,r)*kf.f,pj=base(P,m)*fr,pa=proj(P,m),lean=window.SIDE,all=P.logs,sa=window.XT.splitOf(all,opp,1,2),L=DT.n>=99?sa:sa.slice(-DT.n),vs=L.map(m.g),h=vs.filter(x=>window.hitS(x,line)).length,band=r!==act||DT.band?[Math.max(1,r-4),Math.min(32,r+4)]:null;
  const inb=band?L.filter(l=>{const k=HD.teams[l[1]]?HD.teams[l[1]].rk[m.al]:16;return k>=band[0]&&k<=band[1]}):[],hb=inb.filter(l=>window.hitS(m.g(l),line)).length,sim=simP(P,m,10000,line,{f:fr}),pl=lean==='Over'?sim.over:sim.under,sim0=simP(P,m,10000,line);
  return{P,m,line,opp,O,act,r,pj,pa,lean,all,L,vs,h,band,inb,hb,pl,sim0,kf}}
function dChartBox(c){return window.sideSeg()+window.XT.bk('nhl',c.P.n,c.m.k,c.line,c.lean)+`<div class="hit"><span>Last ${c.L.length}: ${c.m.l}</span><span class="hr ${c.h/c.L.length>=.6?'h':c.h/c.L.length>=.4?'m':'l'}">${c.h}/${c.L.length} ${c.lean.toLowerCase()}</span><span>avg <b>${f1(avg(c.vs))}</b></span></div>${dchart(c.P,c.m,c.line,c.L,c.band)}<p class="mu">Green = hit the ${c.lean.toLowerCase()} ${c.line}, red = missed. Each bar shows the game's opponent.${c.band?` Faded bars were against defenses outside ranks #${c.band[0]}–#${c.band[1]}.`:''}</p>`}
function dWhatBox(c){const{m,line,r,act,pj,pa,lean,pl,sim0,band,inb,hb,kf}=c;return`<div class="evgrid"><div><span>Allows / game</span><b>${f1(allowedAt(m,r))}</b></div><div><span>Projection</span><b>${f1(pj)}</b></div><div><span>${lean} ${line}</span><b class="${pl>=.55?'u':pl<.45?'d':''}">${(pl*100).toFixed(0)}%</b></div></div><p class="mu">${r===act&&Math.abs(c.kf.f-1)<.002?'This is the real matchup.':'Versus the real matchup: projection '+f1(pa)+' → '+f1(pj)+' ('+(pj>=pa?'+':'')+f1(pj-pa)+'), '+lean+' chance '+((lean==='Over'?sim0.over:sim0.under)*100).toFixed(0)+'% → '+(pl*100).toFixed(0)+'%.'}</p>${band?`<p class="mu"><b>Games vs defenses ranked #${band[0]}–#${band[1]}:</b> ${inb.length?`${hb} of ${inb.length} went ${lean.toLowerCase()} ${line}, averaging ${f1(avg(inb.map(m.g)))}.`:'none in the games shown.'}</p>`:''}`}
function renderDet(){const c=dcalc();if(!c.P)return closeDet();const{P,m,line,opp,O,act,r,pj,pa,lean,all,L,vs,h,band,inb,hb,pl,sim0}=c,g=gameOf(P.t),home=g.home===P.t;
  const streak=(()=>{let n=0,f;for(let i=all.length-1;i>=0;i--){const ov=m.g(all[i])>line;if(i===all.length-1)f=ov;if(ov===f)n++;else break}return{c:n,over:all.length?m.g(all[all.length-1])>line:false}})();
  const ts=(a,k)=>a.length?a.reduce((x,l)=>x+l[k],0)/a.length:0,l10=all.slice(-10),h2h=all.filter(l=>l[1]===opp);
  ['pdetail','ndetail'].forEach(i=>{const e=$(i);if(e)e.innerHTML=''});
  $('nhdetail').innerHTML=`<button type="button" class="btn alt" id="nhback" style="width:auto;margin:8px 0">‹ Back</button>
  <div class="dhead"><span class="av" data-pk="nhl|${P.n}" style="${avs(P.t)};width:54px;height:54px;font-size:18px">${initials(P.n)}</span><div><h2 style="margin:0">${esc(P.n)} <small class="mu">${P.pos}</small></h2><div class="mu">${P.t} ${home?'vs':'@'} ${opp} · ${g.time}</div></div>${window.NBAH.starBtn('nhl',P.t+'|'+P.n,m.k)}</div>
  <div class="scroll" id="dtm">${MK.map(k=>`<button class="mk${k===DT.k?' on':''}" data-k="${k}" type="button">${M[k].l}</button>`).join('')}</div>
  <div class="segs" id="dtn" style="margin:10px 0">${[[5,'L5'],[10,'L10'],[20,'L20'],[99,'All']].map(([v,l])=>`<button class="seg${v===DT.n?' on':''}" data-n="${v}" type="button">${l}</button>`).join('')}</div>${window.XT.splitBar(all,opp,1,2,'dsp')}
  <div class="lnrow"><div class="lnbox"><button class="seg st" data-d="-1" type="button" aria-label="Lower line">−</button><span>${line} <small>${m.l}</small></span><button class="seg st" data-d="1" type="button" aria-label="Raise line">+</button></div><span class="pill" id="dpill">Proj ${f1(pj)} · ${lean} ${(pl*100).toFixed(0)}%</span></div>
  <div class="simbox" id="dchartbox">${dChartBox(c)}</div>
  <h3>What if? Change the key stats</h3><div class="simbox"><p class="mu" style="margin-top:0">Drag any slider to see how the projection and hit chance move. Defense rank #1 allows the fewest ${m.l.toLowerCase()}, #32 the most.</p>
  <label class="sl"><span>Opponent defense rank <b id="wrv">#${r}</b> <small class="mu">${r===act?'(${opp} actual)'.replace('${opp}',opp):'(actual #'+act+')'}</small></span><input id="wr" type="range" min="1" max="32" value="${r}" step="1"></label>
  <label class="sl"><span>Ice time (min) <b id="wtv">${f1(c.kf.t)}</b> <small class="mu">(last 10: ${f1(c.kf.t0)})</small></span><input id="wt" type="range" min="6" max="28" value="${c.kf.t.toFixed(1)}" step="0.1"></label>
  <label class="sl"><span>${KX[m.k].l} <b id="wxv">${KX[m.k].st<.1?c.kf.x.toFixed(2):f1(c.kf.x)}</b> <small class="mu">(actual: ${KX[m.k].st<.1?c.kf.x0.toFixed(2):f1(c.kf.x0)})</small></span><input id="wx" type="range" min="${KX[m.k].min}" max="${KX[m.k].max}" value="${c.kf.x}" step="${KX[m.k].st}"></label>
  <label class="sl"><span>Power-play ice time (min) <b id="wpv">${c.kf.pp.toFixed(1)}</b> <small class="mu">(last 10: ${c.kf.p0.toFixed(1)})</small></span><input id="wp" type="range" min="0" max="6" value="${c.kf.pp.toFixed(1)}" step="0.1"></label>
  ${['g','a','pts'].includes(m.k)?`<label class="sl"><span>Opponent goalie save % <b id="wsv">${c.kf.sv.toFixed(3).slice(1)}</b> <small class="mu">(${esc((likelyG(opp)||{}).n||opp)}: ${c.kf.s0.toFixed(3).slice(1)})</small></span><input id="ws" type="range" min="0.860" max="0.930" value="${c.kf.sv.toFixed(3)}" step="0.001"></label>`:''}
  <p class="mu" style="margin:0 0 6px">${KX[m.k].why}.</p>
  <div id="dwhat">${dWhatBox(c)}</div>
  <div class="row2"><button class="btn alt" id="wrreset" type="button">Reset to actual</button><button class="btn alt" id="wrband" type="button">${DT.band?'Stop highlighting':'Highlight similar defenses'}</button></div></div>
  ${window.XT.injBlock('nhl',P,opp)}<h3>Key stats</h3>${statGrid(P,m,opp)}
  <h3>Best supporting stats for this bet</h3>${keyBox(P,m,line,lean)}
  <h3>Team rankings</h3><div class="tw"><table><thead><tr><th>Stat</th><th>${P.t} offense</th><th>${opp} defense allows</th></tr></thead><tbody>${MK.map(k=>{const mm=M[k];return`<tr><td class="pl"><b>${mm.l}</b></td><td>${f1(HD.teams[P.t].pf[mm.al])} <span class="rk ${rkc(33-PFR[k][P.t])}">#${PFR[k][P.t]}</span></td><td>${f1(O.al[mm.al])} <span class="rk ${rkc(O.rk[mm.al])}">#${O.rk[mm.al]}</span></td></tr>`}).join('')}</tbody></table></div>
  <p class="note">Rank #1 offense scores/shoots the most; rank #1 defense allows the fewest. Opponent ranks for past games use each team's current rank. Projections blend season, last 10 and last 5, then scale for the defense. Only the last 30 games per player are in the data.</p>`;
  $('nhback').onclick=closeDet;
  $('nhdetail').querySelectorAll('#dtm .mk').forEach(b=>b.onclick=()=>{DT.k=b.dataset.k;DT.wr=null;DT.x=null;DT.sv=null;renderDet()});
  $('dsp').onclick=e=>{const b=e.target.closest('[data-sp]');if(!b)return;window.XT.spl=b.dataset.sp;renderDet()};
  $('nhdetail').querySelectorAll('#dtn .seg').forEach(b=>b.onclick=()=>{DT.n=+b.dataset.n;renderDet()});
  $('nhdetail').querySelectorAll('.lnbox .st').forEach(b=>b.onclick=()=>{LN[P.t+'|'+P.n+'|'+m.k]=Math.max(.5,lineOf(P,m)+(+b.dataset.d));renderDet()});
  $('wr').oninput=e=>{DT.wr=+e.target.value;const k=dcalc();$('wrv').textContent='#'+k.r;$('dchartbox').innerHTML=dChartBox(k);$('dwhat').innerHTML=dWhatBox(k);$('dpill').textContent='Proj '+f1(k.pj)+' · '+k.lean+' '+(k.pl*100).toFixed(0)+'%'};$('wr').onchange=()=>renderDet();
  const live=()=>{const k=dcalc();$('wrv').textContent='#'+k.r;$('wtv').textContent=f1(k.kf.t);$('wpv').textContent=k.kf.pp.toFixed(1);if($('wsv'))$('wsv').textContent=k.kf.sv.toFixed(3).slice(1);$('wxv').textContent=KX[m.k].st<.1?k.kf.x.toFixed(2):f1(k.kf.x);$('dchartbox').innerHTML=dChartBox(k);$('dwhat').innerHTML=dWhatBox(k);$('dpill').textContent='Proj '+f1(k.pj)+' · '+k.lean+' '+(k.pl*100).toFixed(0)+'%'};
  $('wt').oninput=e=>{DT.toi=+e.target.value;live()};$('wp').oninput=e=>{DT.pp=+e.target.value;live()};$('wp').onchange=()=>renderDet();if($('ws')){$('ws').oninput=e=>{DT.sv=+e.target.value;live()};$('ws').onchange=()=>renderDet()}$('wx').oninput=e=>{DT.x=+e.target.value;live()};$('wt').onchange=$('wx').onchange=()=>renderDet();
  $('wrreset').onclick=()=>{DT.wr=null;DT.toi=null;DT.x=null;DT.pp=null;DT.sv=null;DT.band=false;renderDet()};$('wrband').onclick=()=>{DT.band=!DT.band;renderDet()}}
/* ---- matchups ---- */
const MS={k:'sog'};
function renderMatch(){$('nhmm').innerHTML=MK.map(k=>`<button class="mk${k===MS.k?' on':''}" data-k="${k}" type="button">${M[k].l}</button>`).join('');$('nhmm').querySelectorAll('.mk').forEach(b=>b.onclick=()=>{MS.k=b.dataset.k;renderMatch()});
  const m=M[MS.k],tm=[...new Set(HD.games.flatMap(g=>[g.away,g.home]))].map(t=>({t,O:HD.teams[t]})).filter(x=>x.O).sort((a,b)=>a.O.rk[m.al]-b.O.rk[m.al]);
  const best=t=>{const o=oppOf(t);const ps=HD.players.filter(p=>p.t===o).sort((a,b)=>avg(vals(b,m))-avg(vals(a,m)));return ps[0]};
  const row=x=>{const P=best(x.t),o=oppOf(x.t);return`<tr><td class="pl"><b>${x.t}</b><span>faces ${o}</span></td><td><span class="rk ${x.O.rk[m.al]<=8?'r':x.O.rk[m.al]>=25?'g':'y'}">#${x.O.rk[m.al]}</span></td><td>${f1(x.O.al[m.al])}</td><td>${P?esc(P.n)+' <small>'+f1(avg(vals(P,m)))+'</small>':'–'}</td></tr>`};
  const tbl=l=>`<div class="tw"><table><thead><tr><th>Defense</th><th>Rank</th><th>Allowed/g</th><th>Player to watch</th></tr></thead><tbody>${l.map(row).join('')}</tbody></table></div>`;
  $('nhmmout').innerHTML=`<h4 class="best">Softest defenses (best matchups)</h4>${tbl(tm.slice(-6).reverse())}<h4 class="worst">Toughest defenses</h4>${tbl(tm.slice(0,6))}`}
$('nhgame').innerHTML='<option value="all">All games</option>'+HD.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home}</option>`).join('');
$('nhsort').innerHTML='<option value="match">Sort: Matchup</option><option value="proj">Sort: Projection</option>';
$('nhgame').onchange=e=>{NS.game=e.target.value;NS.shown=30;NS.open=null;renderProps()};$('nhsort').onchange=e=>{NS.sort=e.target.value;renderProps()};
$('nhsearch').oninput=e=>{NS.q=e.target.value.trim().toLowerCase();NS.shown=30;renderProps()};$('nhmore').onclick=()=>{NS.shown+=30;renderProps()};
setHome();renderProps();renderMatch();
const PMIN={sog:2,pts:.6,g:.35,a:.45,hits:1.5,blk:1};
window.SIDEFN.push(()=>{if(DT.id&&!$('nhdetail').hidden)renderDet()});
/* game sim */
const GS={n:10000};
const gEx=g=>{const A=HD.teams[g.away],H=HD.teams[g.home];if(!A||!H)return null;return{ea:(A.pf.g+H.al.g)/2,eh:(H.pf.g+A.al.g)/2+.1}};
const poisK=L=>{const l=Math.exp(-L);let k=0,p=1;do{k++;p*=Math.random()}while(p>l);return k-1};
const gnum=s=>{const v=parseFloat(String(s).replace(/[^0-9.+\-]/g,''));return isFinite(v)?v:NaN};
$('hgame').innerHTML=HD.games.map((g,i)=>`<option value="${i}">${g.away} @ ${g.home} · ${g.time}</option>`).join('');
const gFill=()=>{const g=HD.games[+$('hgame').value];if(!g){return}const e=gEx(g);
  if(e){$('htot').value=(Math.round((e.ea+e.eh)*2)/2).toFixed(1);$('hsp').value=(e.eh>=e.ea?-1.5:1.5).toFixed(1)}
  $('hlsp').textContent=g.home+' puck line (negative = favorite)';
  const bo=window.XT.gameOdds('nhl',g.away,g.home);
  if(bo&&bo.tot&&bo.tot.o){$('htot').value=bo.tot.o[0];if(bo.sp&&bo.sp.h)$('hsp').value=bo.sp.h[0];$('hbk').innerHTML='<div class="mu">Sportsbook lines for this game are filled in. Edit any number to test another line.</div>'+window.XT.gl('nhl',g.away,g.home)}
  else $('hbk').innerHTML='<div class="mu">No sportsbook lines loaded for this game yet, so these are the model\'s own numbers.</div>';
  $('hres').innerHTML=''};
$('hgame').onchange=gFill;gFill();
$('hsn').innerHTML=[10000].map(n=>`<button type="button" class="seg${n===GS.n?' on':''}" data-n="${n}">${n.toLocaleString()}</button>`).join('');
$('hsn').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;GS.n=+b.dataset.n;$('hsn').querySelectorAll('.seg').forEach(x=>x.classList.toggle('on',x===b))};
$('hrun').onclick=()=>{const g=HD.games[+$('hgame').value],e=gEx(g);if(!e)return;const tl=gnum($('htot').value),sp=gnum($('hsp').value),N=GS.n;
  const m=new Array(N);let aw=0,hw=0,ov=0,un=0,cov=0,sa=0,sh=0,ts=0;
  for(let i=0;i<N;i++){let a=poisK(e.ea),h=poisK(e.eh),tot=a+h,mg=h-a;if(mg===0){const homeWin=Math.random()<e.eh/(e.ea+e.eh);mg=homeWin?1:-1;tot+=1}
    m[i]=mg;if(mg>0)hw++;else aw++;sa+=a;sh+=h;ts+=tot;if(isFinite(tl)){if(tot>tl)ov++;else if(tot<tl)un++}if(isFinite(sp)&&mg+sp>0)cov++}
  const p=v=>(v/N*100).toFixed(0)+'%';
  $('hres').innerHTML=`<div class="res"><div class="mu">${g.away} @ ${g.home} · ${N.toLocaleString()} sims</div>
   <div class="stats"><div><span>${g.away} goals</span><b>${(sa/N).toFixed(2)}</b></div><div><span>${g.home} goals</span><b>${(sh/N).toFixed(2)}</b></div><div><span>Total</span><b>${(ts/N).toFixed(2)}</b></div><div><span>${g.away} win</span><b>${p(aw)}</b></div><div><span>${g.home} win</span><b>${p(hw)}</b></div></div>
   ${window.XT.blow(m,g,isFinite(sp)?sp:0,ts/N,isFinite(tl)?tl:'—',[2,3,4],[38,28],'goals','Blowouts in hockey are rare, but a 3-goal lead means the favorite\'s top line plays fewer minutes and the trailing team pulls its goalie late, so empty-net goals can push the total up.')}
   <h5>Game total ${isFinite(tl)?tl:''}</h5><div class="sumline">Over <b>${p(ov)}</b> · Under <b>${p(un)}</b>${isFinite(tl)&&Number.isInteger(tl)?` · Push <b>${p(N-ov-un)}</b>`:''}</div>
   <h5>${g.home} puck line ${isFinite(sp)?(sp>0?'+':'')+sp:''}</h5><div class="sumline">${g.home} covers <b>${p(cov)}</b> · ${g.away} covers <b>${p(N-cov)}</b></div>
   <p class="mini">Goals come from each team's scoring and what the other side allows (season averages), home ice +0.1, Poisson scoring and a weighted overtime coin flip for ties. An estimate, not a guarantee.</p></div>`};

/* ---- Best ROI tonight: sim chance vs the best sportsbook / Kalshi price ---- */
const RO={k:'all',res:null,ls:false};
const pois=(lam,k)=>{let p=Math.exp(-lam),c=p;for(let i=1;i<=k;i++){p*=lam/i;c+=p}return c};/* P(X<=k) */
const imp=a=>a>0?100/(a+100):-a/(-a+100);
function mktFair(bk){const R=(bk.bk||[]).filter(r=>r[1]!=null&&r[2]!=null).map(r=>{const o=imp(r[1]),u=imp(r[2]);return o/(o+u)});return R.length?R.reduce((x,y)=>x+y,0)/R.length:(bk.o!=null&&bk.u!=null?imp(bk.o)/(imp(bk.o)+imp(bk.u)):null)}
const PRI={};MK.forEach(k=>{const a=HD.players.filter(p=>p.logs.length>=5).map(p=>avg(vals(p,M[k])));PRI[k]=avg(a)});
/* shrink small samples toward the league average skater (15 games of prior weight) */
function modelOver(P,m,line){const n=Math.min(P.logs.length,30),gf=['g','a','pts'].includes(m.k)?Math.pow((1-gSv(oppOf(P.t)))/(1-(HD.league.sv||.9)),m.k==='g'?1:.7):1,lam=Math.max(.01,gf*(n*proj(P,m)+15*PRI[m.k]*oppF(P,m))/(n+15));return 1-pois(lam,Math.floor(line))}
function renderROI(){const box=$('nhroiout');if(!box)return;box.innerHTML='<div class="empty">Running the numbers on every NHL prop with a posted price…</div>';
  setTimeout(()=>{RO.res=computeNHL();drawROI()},20)}
function computeNHL(){const res=[];HD.players.forEach(P=>{if(!gameOf(P.t))return;const ij=window.XT.injOf&&window.XT.injOf('nhl',P.t,P.n);if(ij&&/out|suspen/i.test(ij[2]))return;MK.forEach(k=>{const m=M[k],bk=window.XT&&window.XT.bookFor?window.XT.bookFor('nhl',P.n,k):null;if(!bk||bk.o==null||bk.u==null)return;
      const line=bk.l,mo=modelOver(P,m,line),fo=mktFair(bk);if(fo==null)return;const po=.5*mo+.5*fo;[['Over',po,bk.o,bk.ob,mo,fo],['Under',1-po,bk.u,bk.ub,1-mo,1-fo]].forEach(([sd,p,pr,bn,mp,fp_])=>{if(pr==null)return;
        const roi=roiAt(p,pr);if(roi<=0)return;const K=keyStats(P,m,line,sd),sup=K.L.filter(x=>x.on&&x.lift>0),hurt=K.L.filter(x=>x.on&&x.lift<0);
        const v=vals(P,m).slice(-10),hr=v.length?v.filter(x=>sd==='Over'?x>line:x<line).length/v.length:0;res.push({P,m,k,sd,line,p,pr,bn,roi,sup,hurt,hr,n:v.length,mp,fp:fp_})})})});
    return res.sort((a,b)=>b.roi-a.roi)}
window.NHLROI=computeNHL;
function drawROI(){const box=$('nhroiout');if(!box||!RO.res)return;const fp=x=>(x>0?'+':'')+x,L=RO.res.filter(x=>(RO.k==='all'||x.k===RO.k)&&(RO.ls||(x.pr>=-200&&x.pr<=137)));
  box.innerHTML=`<div class="scroll" id="roik">${[['all','All']].concat(MK.map(k=>[k,M[k].l])).map(([k,l])=>`<button class="mk${k===RO.k?' on':''}" data-k="${k}" type="button">${l}</button>`).join('')}</div>
  <label class="ck" style="margin:4px 0 8px"><input type="checkbox" id="roils" ${RO.ls?'checked':''}> Show long shots (outside your -200 to +137 range)</label><p class="mu">${L.length} plays with a positive expected return tonight, best first${RO.ls?'':', odds -200 to +137'}. Chance = half our model (his projection vs tonight's defense, pulled toward the league-average skater when he has few games) and half the market's no-vig price, so one hot streak can't fake an edge. ROI = what a $1 bet is expected to return at the best posted price. Last 10 = his hit rate at tonight's line.</p>`+
  (L.slice(0,30).map((x,i)=>`<article class="pc"><div class="podw"><span class="av" data-pk="nhl|${x.P.n}" style="${avs(x.P.t)}">${initials(x.P.n)}</span><div style="min-width:0"><div class="nm"><button type="button" class="lname" data-roi="${i}">${esc(x.P.n)} ›</button></div><div class="mu">${x.P.t} ${gameOf(x.P.t).home===x.P.t?'vs':'@'} ${oppOf(x.P.t)} · ${gameOf(x.P.t).time}</div></div>${window.NBAH.starBtn('nhl',x.P.t+'|'+x.P.n,x.k)}</div>
   <div class="podp"><b class="${x.sd==='Over'?'ov':'un'}">${x.sd} ${x.line}</b> ${x.m.l} <span class="mu" style="font-size:14px">${fp(x.pr)} ${esc(x.bn||'')}</span></div>
   <div class="evgrid"><div><span>ROI</span><b class="u">+${(x.roi*100).toFixed(1)}%</b></div><div><span>Chance</span><b>${(x.p*100).toFixed(0)}%</b><small class="mu" style="display:block;font-size:10.5px">model ${(x.mp*100).toFixed(0)} · mkt ${(x.fp*100).toFixed(0)}</small></div><div><span>Last 10</span><b>${Math.round(x.hr*x.n)}/${x.n}</b></div></div>
   ${x.sup.length?`<p class="mu" style="margin:8px 0 0"><b class="u">Backs it:</b> ${x.sup.slice(0,3).map(s=>esc(s.lab.split(' (')[0])+' ('+(s.lift>=0?'+':'')+(s.lift*100).toFixed(0)+'%)').join(' · ')}</p>`:''}
   ${x.hurt.length?`<p class="mu" style="margin:4px 0 0"><b class="d">Works against it:</b> ${x.hurt.slice(0,2).map(s=>esc(s.lab.split(' (')[0])).join(' · ')}</p>`:''}
   ${x.roi>.2?'<p class="mu" style="margin:4px 0 0">Very big edge: double-check the line and injuries before betting.</p>':''}</article>`).join('')||'<div class="empty">No NHL prices posted yet for tonight. Odds update every 2 hours; sportsbook player props load nightly.</div>');
  box.querySelectorAll('#roik .mk').forEach(b=>b.onclick=()=>{RO.k=b.dataset.k;drawROI()});$('roils').onchange=e=>{RO.ls=e.target.checked;drawROI()};
  box.querySelectorAll('[data-roi]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.roi];window.SIDE=x.sd;try{localStorage.setItem('side',x.sd)}catch(_){}window.PAR.ret='nhroi';window.NBAH.setSport('nhl');location.hash='nhprops';open(x.P.t+'|'+x.P.n,x.k);window.scrollTo(0,0)})}
addEventListener('hashchange',()=>{if(location.hash==='#nhroi')renderROI()});if(location.hash==='#nhroi')setTimeout(renderROI,60);
window.NHLH={HD,M,MK,MIN,PMIN,vals,lineOf,proj,oppRank,grade,avs,legInfo,legProb,newLeg,open,gameOf,oppOf,initials,avg,simP};
})();
