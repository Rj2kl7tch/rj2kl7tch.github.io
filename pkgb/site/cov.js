/* NFL Coverage Splits: man vs zone usage, coverage mix, target-share boosts and QB passer rating vs coverage (2025 regular season) */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let C=null;try{C=JSON.parse($('covdata').textContent)}catch(e){}
const G=C?C.g:[],NAME={man:'Man',zone:'Zone',c0:'Cover 0',c1:'Cover 1',c2:'Cover 2',c3:'Cover 3',c4:'Cover 4',c6:'Cover 6',m2:'2-Man'},gi=g=>G.indexOf(g);
const ST={gm:0,cv:'top'};
const pct=x=>Math.round(x*100)+'%',pct1=x=>(x*100).toFixed(1)+'%';
function rating(s){const[a,c,y,t,i]=s;if(!a)return null;const f=v=>Math.max(0,Math.min(2.375,v));return(f((c/a-.3)*5)+f((y/a-3)*.25)+f(t/a*20)+f(2.375-i/a*25))/6*100}
const rc=r=>r==null?'y':r>=100?'g':r<80?'r':'y';
function topCovs(t){const u=C.def[t].u;return ['c0','c1','c2','c3','c4','c6','m2'].sort((a,b)=>u[gi(b)]-u[gi(a)])}
function usageHTML(t){const d=C.def[t],u=d.u,lg=C.lg.u,m=u[0],tops=topCovs(t);
  const chips=['c0','c1','c2','c3','c4','c6','m2'].sort((a,b)=>u[gi(b)]-u[gi(a)]).map((g,k)=>{const v=u[gi(g)],l=lg[gi(g)],diff=v-l;return`<span class="cvch${k<2?' top':''}"><b>${NAME[g]}</b> ${pct(v)}<small>${diff>=0?'+':''}${Math.round(diff*100)} vs lg</small>${d.b[gi(g)]!=null?`<small>blitz ${pct(d.b[gi(g)])}</small>`:''}</span>`}).join('');
  return`<div class="cvu"><div class="cvbar"><i class="man" style="width:${m*100}%">Man ${pct(m)}</i><i class="zone" style="width:${(1-m)*100}%">Zone ${pct(1-m)}</i></div><div class="mu">${esc(t)} defense: league average is ${pct(lg[0])} man / ${pct(lg[1])} zone · ${d.n} charted dropbacks</div><div class="cvchs">${chips}</div></div>`}
function qbOf(team){const ps=window.NFLH.ND.players.filter(p=>p.t===team&&p.pos==='QB').sort((a,b)=>b.logs.length-a.logs.length);return ps[0]}
function qbHTML(team,def){const P=qbOf(team);if(!P)return'';const q=C.qb[P.n];if(!q)return`<div class="mu">${esc(P.n)}: no 2025 coverage sample (needs 80+ charted attempts).</div>`;
  const tops=topCovs(def).slice(0,3),u=C.def[def].u,o=rating(q.s.all);
  const rows=['all','man','zone','c1','c2','c3','c4','c0','c6','m2'].map(g=>{const s=q.s[g];if(!s||s[0]<8)return'';const r=rating(s),isT=tops.includes(g)||(g==='man'&&u[0]>.33)||(g==='zone'&&u[1]>.7);
    return`<tr${isT?' class="hl"':''}><td>${g==='all'?'Overall':NAME[g]}${g!=='all'&&u[gi(g)]!=null?` <small>${esc(def)} ${pct(u[gi(g)])}</small>`:''}</td><td>${s[0]}</td><td>${Math.round(s[1]/s[0]*100)}%</td><td>${(s[2]/s[0]).toFixed(1)}</td><td>${s[3]}-${s[4]}</td><td><span class="oc ${rc(r)}">${r.toFixed(0)}</span></td></tr>`}).join('');
  return`<h5>${esc(P.n)} passer rating vs coverage</h5><div class="tw"><table><thead><tr><th>Coverage</th><th>Att</th><th>Cmp%</th><th>Y/A</th><th>TD-INT</th><th>Rating</th></tr></thead><tbody>${rows}</tbody></table></div><div class="mu">Overall ${o.toFixed(0)} · highlighted rows are what ${esc(def)} runs most.</div>`}
function suggest(P,cv,rel){const F=window.NFLH,ks=P.pos==='RB'?['rec']:['rcy','rec'];let best=null;
  ks.forEach(k=>{const m=F.M[k];if(!m)return;let v;try{v=F.vals(P,m)}catch(e){return}if(!v||v.length<5)return;const line=F.lineOf(P,m),pr=F.proj(P,m),adj=pr*(1+Math.max(-.25,Math.min(.25,rel*.6))),mean=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.max(1,Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length)),z=(adj-line)/sd;
    if(!best||Math.abs(z)>Math.abs(best.z))best={k,l:m.l,line,pr,adj,z,side:adj>=line?'Over':'Under'}});return best}
function recHTML(team,def,cv){const g=cv==='top'?topCovs(def)[0]:cv,ps=window.NFLH.ND.players.filter(p=>p.t===team&&['WR','TE','RB'].includes(p.pos));
  const rows=[];ps.forEach(P=>{const r=C.rec[P.n];if(!r)return;const s=r.s[g],a=r.s.all,T=r.T;if(!s||s[0]<8||!T[g]||!T.all)return;const sh=s[0]/T[g],base=a[0]/T.all;rows.push({P,n:P.n,pos:P.pos,sh,base,d:sh-base,rel:base?sh/base-1:0,tg:s[0],ypt:s[2]/s[0],rec:s[1]})});
  rows.sort((x,y)=>y.d-x.d);const up=rows.slice(0,5),dn=rows.slice(-2).filter(x=>x.d<-.02&&!up.includes(x));
  const line=r=>{const ist=(window.XT.injStatus&&window.XT.injStatus(team,r.n))||'',bad=ist==='Out'||ist==='Doubtful',sg=bad?null:suggest(r.P,g,r.rel);const bet=sg?`<button type="button" class="cvbet ${sg.side==='Over'?'ov':'un'}" data-cvopen="${esc(r.P.t+'|'+r.P.n)}" data-m="${sg.k}"><span>Suggested play</span><b>${sg.side} ${sg.line} ${esc(sg.l)}</b><small>adj. proj ${sg.adj.toFixed(1)} · tap for graph</small></button>`:'';
    return`<div class="cvp"><div class="frm cvr"><span><b>${esc(r.n)}</b> <small>${r.pos}</small>${ist?` <span class="oc ${bad?'r':'y'}">${ist}</span>`:''}</span><span>${pct1(r.sh)} <small>of team targets (normally ${pct1(r.base)})</small></span><span class="oc ${r.d>=.02?'g':r.d<=-.02?'r':'y'}">${r.d>=0?'+':''}${(r.d*100).toFixed(1)}% share</span><span>${r.tg} tgt · ${r.ypt.toFixed(1)} yds/tgt</span></div>${bet}</div>`};
  return`<h5>Target boost vs ${NAME[g]}${cv==='top'?' <small>(most-used by '+esc(def)+')</small>':''}</h5><div class="mu">The green/red badge is the change in his share of the team's targets against this coverage compared with his normal share (percentage points). Suggested play uses his usual line and projection, nudged up or down by that change.</div>${up.length?up.map(line).join('')+(dn.length?'<div class="mu" style="margin-top:6px">Loses targets:</div>'+dn.map(line).join(''):''):'<div class="mu">Not enough 2025 targets vs this coverage (needs 8+).</div>'}`}
function blitzHTML(off,def){const d=C.def[def],lg=C.lg,gs=ST.cv==='top'?topCovs(def).slice(0,3):[ST.cv];
  const rows=gs.map(g=>{const ix=gi(g),b=d.b[ix],l=lg.b[ix],n=d.bn[ix];return`<tr><td>${NAME[g]} <small>${pct(d.u[ix])} of snaps</small></td><td>${b==null?'<small>small sample</small>':pct(b)}</td><td>${pct(l)}</td><td>${b==null?'':`<span class="oc ${b-l>=.04?'r':b-l<=-.04?'g':'y'}">${b-l>=0?'+':''}${Math.round((b-l)*100)}</span>`}</td></tr>`}).join('');
  const g0=gs[0],P=qbOf(off),q=P&&C.qb[P.n];let qh='';
  if(q){const bs=q.bs&&q.bs[g0],use=bs&&bs[0][0]>=8&&bs[1][0]>=8?bs:q.ba,lab=use===bs?' vs '+NAME[g0]:' overall';
    if(use&&use[0][0]>=8&&use[1][0]>=8){const r1=rating(use[0]),r0=rating(use[1]);
      qh=`<div class="frm cvr"><span><b>${esc(P.n)}</b> <small>QB${lab}</small></span><span>Blitzed: <b>${r1.toFixed(0)}</b> rating, ${(use[0][2]/use[0][0]).toFixed(1)} Y/A (${use[0][0]} att)</span><span>Not blitzed: <b>${r0.toFixed(0)}</b>, ${(use[1][2]/use[1][0]).toFixed(1)} Y/A (${use[1][0]} att)</span><span class="oc ${r1-r0>=8?'g':r1-r0<=-8?'r':'y'}">${r1-r0>=0?'+':''}${(r1-r0).toFixed(0)} vs blitz</span></div>`}}
  const ps=window.NFLH.ND.players.filter(p=>p.t===off&&['WR','TE','RB'].includes(p.pos)),rows2=[];
  ps.forEach(p=>{const r=C.rec[p.n];if(!r||!r.ba)return;const bs=r.bs&&r.bs[g0],useC=bs&&bs[0][0]>=5&&bs[1][0]>=8,u=useC?bs:r.ba;if(u[0][0]<5||u[1][0]<8)return;
    const y1=u[0][2]/u[0][0],y0=u[1][2]/u[1][0];rows2.push({n:p.n,pos:p.pos,y1,y0,d:y1-y0,t1:u[0][0],c:useC})});
  rows2.sort((a,b)=>b.d-a.d);const win=rows2.filter(x=>x.d>=1).slice(0,4),lose=rows2.filter(x=>x.d<=-1).slice(-2);
  const line=(x,good)=>`<div class="frm cvr"><span><b>${esc(x.n)}</b> <small>${x.pos}</small></span><span>${x.y1.toFixed(1)} yds/tgt vs blitz <small>(${x.y0.toFixed(1)} without · ${x.t1} tgt${x.c?' · '+NAME[g0]:''})</small></span><span class="oc ${good?'g':'r'}">${x.d>=0?'+':''}${x.d.toFixed(1)}</span></div>`;
  return`<h5>Blitz rate by coverage · ${esc(def)}</h5><div class="mu">${esc(def)} sends 5+ rushers on ${pct(d.ba)} of dropbacks (league ${pct(lg.ba)}).</div><div class="tw"><table><thead><tr><th>Coverage</th><th>${esc(def)} blitz</th><th>League</th><th>Diff</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h5>Who benefits vs the blitz · ${esc(off)}</h5>${qh}${win.length?win.map(x=>line(x,1)).join(''):'<div class="mu">No ${esc(off)} receiver has a clear yards-per-target jump against the blitz (needs 5+ blitzed targets).</div>'}${lose.length?'<div class="mu">Hurt by the blitz:</div>'+lose.map(x=>line(x,0)).join(''):''}<div class="mu">Blitz means 5 or more pass rushers. Yds/tgt compares blitzed vs non-blitzed targets (2025 regular season). Coverage-specific numbers appear when there are enough plays, otherwise overall.</div>`}
function side(off,def){return`<article class="pc"><div class="podw"><div><div class="nm">${esc(off)} offense vs ${esc(def)} defense</div><div class="mu">What ${esc(def)} runs, and how ${esc(off)} does against it</div></div></div>${usageHTML(def)}${blitzHTML(off,def)}${qbHTML(off,def)}${recHTML(off,def,ST.cv)}</article>`}
function leagueHTML(){const g=ST.cv==='top'?'zone':ST.cv,ix=gi(g),lg=C.lg.u[ix];const T=Object.keys(C.def).sort((a,b)=>C.def[b].u[ix]-C.def[a].u[ix]),mx=Math.max(...T.map(t=>C.def[t].u[ix]));
  return`<h2 class="tkh">Who plays ${NAME[g]} most</h2><p class="mu">League average ${pct(lg)}</p>`+T.map((t,i)=>`<div class="dvr"><span class="rk">${i+1}</span><b>${esc(t)}</b><div class="bar"><i style="width:${Math.max(3,C.def[t].u[ix]/mx*100)}%"></i></div><span>${pct(C.def[t].u[ix])}</span></div>`).join('')}
function render(){const box=$('ncovout');if(!box||!C)return;const ND=window.NFLH.ND,gs=ND.games;
  const sel=$('cvgame');if(!sel.options.length){gs.forEach((g,i)=>sel.add(new Option(g.away+' @ '+g.home+' · '+(g.day||'').slice(5),i)));sel.onchange=()=>{ST.gm=+sel.value;render()}}
  sel.value=ST.gm;const g=gs[ST.gm];
  const chips=[['top','Most-used'],...G.map(x=>[x,NAME[x]])];$('cvchips').innerHTML=chips.map(([k,l])=>`<button type="button" class="seg${ST.cv===k?' on':''}" data-k="${k}">${l}</button>`).join('');
  $('cvchips').querySelectorAll('button').forEach(b=>b.onclick=()=>{ST.cv=b.dataset.k;render()});
  if(!g){box.innerHTML='<div class="empty">No games this week.</div>';return}
  box.innerHTML=side(g.away,g.home)+side(g.home,g.away)+leagueHTML();box.querySelectorAll('[data-cvopen]').forEach(b=>b.onclick=()=>window.XT.openPlayer('nfl',b.dataset.cvopen,b.dataset.m))}
const run=()=>{if(location.hash==='#ncov')try{render()}catch(e){console.error(e)}};
addEventListener('hashchange',run);run();
})();
