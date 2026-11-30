/* NFL Deep Data: game info, snaps and depth, QB pressure, receiver/rusher extras, secondaries (2026 season to date) */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let C=null;try{C=JSON.parse($('deepdata').textContent)}catch(e){}
const ST={ref:'',gm:0,tab:'game',win:'r5',srt:'ov'};
const TABS=[['game','Game'],['snaps','Snaps'],['qb','QB'],['rec','Receivers'],['sec','Secondary'],['ref','Refs']];
const MAP={LAR:'LA'};const T=t=>MAP[t]||t;
const sgn=(x,d)=>(x>=0?'+':'')+x.toFixed(d==null?1:d);
const oc=(txt,k)=>`<span class="oc ${k}">${txt}</span>`;
const tbl=(head,rows,cls)=>`<div class="tw"><table class="${cls||''}" style="min-width:0"><thead><tr>${head.map((h,i)=>`<th${i?'':' style="text-align:left"'}>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const nm=(n,s)=>`<td class="pl"><b>${esc(n)}</b>${s?`<span>${esc(s)}</span>`:''}</td>`;
function roof(r){return({outdoors:'Outdoors',dome:'Dome',closed:'Roof closed',open:'Roof open'})[r]||r||'-'}
function gameTab(g,inf){const a=g.away,h=g.home;
  const rest=(r)=>r==null?'-':r+' days'+(r<=6?' · short':r>=10?' · extra rest':'');
  const row=(l,v)=>`<div class="spr"><span>${l}</span><b>${v}</b></div>`;
  const ml=x=>x==null?'-':(x>0?'+':'')+x;
  const sec=t=>{const s=C.secs[T(t)];return s?`${esc(t)} defense allows ${s.ypt.toFixed(1)} yds/target (league ${C.lg.ypt.toFixed(1)}), ${s.rt==null?'-':s.rt.toFixed(0)} passer rating, ${s.sk} sacks`:''};
  return`<article class="pc">${inf?`${row('Kickoff',esc(inf.day.slice(5))+' · '+esc(inf.time||'')+' ET')}${row('Stadium',esc(inf.stad||'-')+' · '+esc(roof(inf.roof))+(inf.surf?' · '+esc(inf.surf):''))}${row('Spread / total',(inf.sp==null?'-':(inf.sp>0?esc(h)+' -'+inf.sp:inf.sp<0?esc(a)+' '+inf.sp:'PK'))+' · '+(inf.tot==null?'-':'O/U '+inf.tot))}${row('Moneyline',esc(a)+' '+ml(inf.aml)+' · '+esc(h)+' '+ml(inf.hml))}${row('Rest',esc(a)+' '+rest(inf.ar)+'<br>'+esc(h)+' '+rest(inf.hr))}${row('Head coaches',esc(a)+' '+esc(inf.aco||'-')+'<br>'+esc(h)+' '+esc(inf.hco||'-'))}${inf.ref?row('Referee',esc(inf.ref)+(C.refs.r[inf.ref]&&C.refs.r[inf.ref].r5.g?(()=>{const v=rv(C.refs.r[inf.ref].r5);return'<br><small>since 2022: '+v.o+'% over · home '+v.h+'% · fav '+(v.f==null?'-':v.f)+'% ATS ('+v.n+' games)</small>'})():'')):''}${inf.div?row('Matchup','Division game'):''}`:'<div class="mu">No game info yet.</div>'}
  <div class="mu" style="margin-top:8px">${sec(a)}.</div><div class="mu">${sec(h)}.</div></article>`}
function snapsTab(g){return[g.away,g.home].map(t=>{const L=(C.snaps[T(t)]||[]).filter(x=>x.av>=15),dp=C.depth[T(t)]||[];
  const rows=L.slice(0,14).map(x=>{const d=x.s.length>1?x.s[x.s.length-1]-x.s[0]:0;
    return`<tr>${nm(x.n,x.pos)}<td>${x.s.map(v=>v+'%').join(' · ')}<small>wk ${x.w[0]}-${x.w[x.w.length-1]}</small></td><td><b>${x.av}%</b></td><td>${Math.abs(d)>=10?oc((d>0?'▲ ':'▼ ')+Math.abs(d),d>0?'g':'r'):'<small>steady</small>'}</td></tr>`}).join('');
  const st=dp.filter(x=>x[2]===1).map(x=>`${x[0]} ${esc(x[3])}`),bk=dp.filter(x=>x[2]===2).map(x=>`${x[0]} ${esc(x[3])}`);
  return`<article class="pc"><div class="nm">${esc(t)} offense snaps</div><div class="mu">Share of offensive snaps, last 4 games played</div>${tbl(['Player','Last 4','Avg','Trend'],rows.split('</tr>').filter(Boolean).map(r=>r+'</tr>'))}
  <h5>Depth chart · ${esc(t)}</h5><div class="mu"><b>Starters:</b> ${st.join(' · ')||'-'}</div><div class="mu"><b>Backups:</b> ${bk.join(' · ')||'-'}</div></article>`}).join('')}
function qbTab(g){return[g.away,g.home].map(t=>{const d=C.depth[T(t)]||[],q1=d.find(x=>x[0]==='QB'&&x[2]===1),sn=(C.snaps[T(t)]||[]).find(x=>x.pos==='QB'),name=(q1&&C.qbp[q1[3]])?q1[3]:(sn&&C.qbp[sn.n]?sn.n:(Object.keys(C.qbp).find(k=>C.qbp[k].t===T(t))||null)),q=name&&C.qbp[name],opp=t===g.away?g.home:g.away,ds=C.secs[T(opp)];
  if(!q)return`<article class="pc"><div class="nm">${esc(t)} QB</div><div class="mu">Not enough charted dropbacks yet.</div></article>`;
  const lgP=20.5;const cell=(l,v,k)=>`<div><span>${l}</span><b${k?` class="${k}"`:''}>${v}</b></div>`;
  return`<article class="pc"><div class="nm">${esc(name)} <small class="mu">${esc(t)} · ${q.g} games · ${q.db} dropbacks</small></div>
  <div class="evgrid">${cell('Pressured',q.pr+'%',q.pr>=24?'d':q.pr<=17?'u':'')}${cell('Blitzed',q.bl+'%')}${cell('Sacked',q.sk)}${cell('Hurried',q.hu)}${cell('Hit',q.hit)}${cell('Bad throws',q.bad+'%',q.bad>=18?'d':q.bad<=12?'u':'')}</div>
  <div class="mu" style="margin-top:8px">Receivers dropped ${q.dr} of his passes.${ds?` ${esc(opp)}'s defense has ${ds.pr} pressures and ${ds.sk} sacks on the season.`:''}</div></article>`}).join('')}
function recTab(g){return[g.away,g.home].map(t=>{const T2=T(t),r=Object.entries(C.rec).filter(([n,x])=>x.t===T2).sort((a,b)=>b[1].tg-a[1].tg).slice(0,8),ru=Object.entries(C.rush).filter(([n,x])=>x.t===T2).sort((a,b)=>b[1].c-a[1].c).slice(0,4);
  const rr=r.map(([n,x])=>`<tr>${nm(n)}<td>${x.tg}</td><td>${x.dr} <small>${x.drp}%</small></td><td>${x.bt}</td><td>${x.rat==null?'-':x.rat.toFixed(0)}</td></tr>`),
  uu=ru.map(([n,x])=>`<tr>${nm(n)}<td>${x.c}</td><td>${x.ybc.toFixed(1)}</td><td>${x.yac.toFixed(1)}</td><td>${x.bt}</td></tr>`);
  return`<article class="pc"><div class="nm">${esc(t)} pass catchers</div><div class="mu">Targets, drops, broken tackles and passer rating when targeted</div>${tbl(['Player','Tgt','Drops','Brk tkl','Rtg'],rr)}
  <h5>${esc(t)} rushers</h5><div class="mu">Yards before contact and after contact per carry</div>${tbl(['Player','Car','Before','After','Brk tkl'],uu)}</article>`}).join('')}
function secTab(g){return[g.away,g.home].map(t=>{const s=C.secs[T(t)],L=C.dfp[T(t)]||[];if(!s)return'';
  const rows=L.map(x=>`<tr>${nm(x.n,x.pos)}<td>${x.tg}</td><td>${x.ypt.toFixed(1)}</td><td>${x.rt==null?'-':x.rt.toFixed(0)}</td><td>${x.adot.toFixed(1)}</td><td>${x.int}</td><td>${x.td}</td></tr>`),
  d=s.ypt-C.lg.ypt;
  return`<article class="pc"><div class="nm">${esc(t)} secondary</div><div class="frm"><span><b>${s.ypt.toFixed(1)}</b> yds/target allowed ${oc(sgn(d)+' vs league',d<=-.4?'g':d>=.4?'r':'y')}</span><span><b>${(s.cmp/s.tg*100).toFixed(0)}%</b> completions</span><span><b>${s.rt==null?'-':s.rt.toFixed(0)}</b> rating allowed</span><span>${s.int} INT · ${s.td} TD · ${s.sk} sacks · ${s.pr} pressures</span></div>
  <h5>Most-targeted defenders</h5><div class="mu">Each defender's coverage numbers when he was the target's man. Lower yards/target and rating is better for the defense.</div>${tbl(['Defender','Tgt','Yds/tgt','Rating','ADOT','INT','TD'],rows)}</article>`}).join('')}

const WL={all:'All since 1999',r5:'Since 2022',cur:'This season'};
const pc=(a,b)=>a+b?Math.round(a/(a+b)*100):null;
function rv(x){if(!x||!x.g)return null;return{o:pc(x.ov,x.un),h:pc(x.hc,x.ac),f:pc(x.fc,x.fl),n:x.g}}
const col=(p,hi)=>p==null?'':p>=hi?'u':p<=100-hi?'d':'';
function refCard(name,win){const R=C.refs.r[name];if(!R)return`<article class="pc"><div class="nm">${esc(name)}</div><div class="mu">No history in the data for this referee.</div></article>`;
  const x=R[win],lg=C.refs.lg[win],v=rv(x),l=rv(lg);
  const cell=(lb,val,b,k)=>`<div><span>${lb}</span><b${k?` class="${k}"`:''}>${val}</b></div>`;
  const ss=Object.entries(R.ssn||{}).map(([y,p])=>`<span class="oc ${p>=55?'g':p<=45?'r':'y'}">'${y.slice(2)} ${p}%</span>`).join(' ');
  if(!v)return`<article class="pc"><div class="nm">${esc(name)} <small class="mu">${WL[win]}</small></div><div class="mu">No games in this window yet.</div></article>`;
  return`<article class="pc"><div class="nm">${esc(name)} <small class="mu">${x.g} games · ${WL[win]}</small></div>
  <div class="evgrid">${cell('Over',v.o+'%',0,col(v.o,55))}${cell('Home cover',v.h+'%',0,col(v.h,55))}${cell('Fav cover',v.f==null?'-':v.f+'%',0,col(v.f,55))}${cell('Avg total',x.tot,0)}${cell('Avg line',x.ln,0)}${cell('Home win',x.hw+'%',0)}</div>
  <div class="mu" style="margin-top:8px">Games went <b>${x.ov}-${x.un}</b> over/under (league ${lg.ov}-${lg.un}, ${l.o}% over). Home teams <b>${x.hc}-${x.ac}</b> against the spread, favorites <b>${x.fc}-${x.fl}</b>. Averaged ${x.tot} points vs a ${x.ln} line (${sgn(x.tot-x.ln)}). ${x.ot} overtime games.</div>
  ${ss?`<h5>Over % by season</h5><div class="frm">${ss}</div>`:''}</article>`}
function winBar(){return`<div class="segs" id="rfwin" style="margin:8px 0">${Object.entries(WL).map(([k,l])=>`<button type="button" class="seg${ST.win===k?' on':''}" data-w="${k}">${l}</button>`).join('')}</div>`}
function refTab(g,inf){const name=ST.ref||(inf&&inf.ref);
  const pick=`<select id="rfpick" class="sel" style="width:100%;margin:8px 0"><option value="">${inf&&inf.ref?'Assigned: '+esc(inf.ref):'Pick the referee for this game'}</option>${Object.keys(C.refs.r).sort().map(n=>`<option value="${esc(n)}"${ST.ref===n?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
  const SR=[['ov','Over %'],['hc','Home cover %'],['fc','Fav cover %'],['tot','Avg total']];
  const rows=Object.entries(C.refs.r).map(([n,R])=>({n,x:R[ST.win]})).filter(o=>o.x&&o.x.g>=(ST.win==='cur'?3:10)).map(o=>({n:o.n,x:o.x,ov:pc(o.x.ov,o.x.un),hc:pc(o.x.hc,o.x.ac),fc:pc(o.x.fc,o.x.fl),tot:o.x.tot-o.x.ln}));
  rows.sort((a,b)=>(b[ST.srt]??-99)-(a[ST.srt]??-99));
  const trs=rows.map(o=>`<tr${o.n===name?' style="outline:1px solid var(--acc,#f43f5e)"':''}>${nm(o.n,o.x.g+' games')}<td>${o.ov==null?'-':oc(o.ov+'%',o.ov>=55?'g':o.ov<=45?'r':'y')}</td><td>${o.hc==null?'-':oc(o.hc+'%',o.hc>=55?'g':o.hc<=45?'r':'y')}</td><td>${o.fc==null?'-':oc(o.fc+'%',o.fc>=55?'g':o.fc<=45?'r':'y')}</td><td>${sgn(o.tot)}</td></tr>`);
  return`${pick}${winBar()}${name?refCard(name,ST.win):'<article class="pc"><div class="mu">The league has not posted this game\'s referee in the data yet (it usually comes out midweek). Pick one above to see his history.</div></article>'}
  <article class="pc"><div class="nm">All active referees</div><div class="mu">Over %, home-team cover %, favorite cover % and average points above or below the total line. Tap a button to sort.</div>
  <div class="segs" id="rfsrt" style="margin:8px 0">${SR.map(([k,l])=>`<button type="button" class="seg${ST.srt===k?' on':''}" data-s="${k}">${l}</button>`).join('')}</div>
  ${tbl(['Referee','Over','Home cov','Fav cov','vs line'],trs)}<div class="mu" style="margin-top:8px">Green is 55% or better, red is 45% or worse. Pushes are left out. Small samples swing, so lean on the games count.</div></article>`}
function render(){const box=$('ndeepout');if(!box||!C)return;const gs=window.NFLH.ND.games,sel=$('dpgame');
  if(!sel.options.length){gs.forEach((g,i)=>sel.add(new Option(g.away+' @ '+g.home+' · '+(g.day||'').slice(5),i)));sel.onchange=()=>{ST.gm=+sel.value;ST.ref='';render()}}
  $('dptabs').innerHTML=TABS.map(([k,l])=>`<button type="button" class="seg${ST.tab===k?' on':''}" data-k="${k}" aria-pressed="${ST.tab===k}">${l}</button>`).join('');
  $('dptabs').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;ST.tab=b.dataset.k;render()};
  sel.value=ST.gm;const g=gs[ST.gm];if(!g){box.innerHTML='<div class="empty">No games this week.</div>';return}
  const inf=C.info[T(g.away)+'@'+T(g.home)];
  box.innerHTML=({game:()=>gameTab(g,inf),snaps:()=>snapsTab(g),qb:()=>qbTab(g),rec:()=>recTab(g),sec:()=>secTab(g),ref:()=>refTab(g,inf)})[ST.tab]()}
document.addEventListener('click',e=>{const b=e.target.closest('#rfwin [data-w],#rfsrt [data-s]');if(!b||ST.tab!=='ref')return;if(b.dataset.w)ST.win=b.dataset.w;if(b.dataset.s)ST.srt=b.dataset.s;render()});
document.addEventListener('change',e=>{if(e.target.id==='rfpick'){ST.ref=e.target.value;render()}});
const run=()=>{if(location.hash==='#ndeep')try{render()}catch(e){console.error(e)}};
addEventListener('hashchange',run);run();
})();
