/* NFL Blitz Splits: how often each defense blitzes (5+ rushers), how it works, and who benefits (2026 season to date) */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let C=null;try{C=JSON.parse($('blitzdata').textContent)}catch(e){}
const ST={gm:0};
const pct=x=>Math.round(x*100)+'%';
function rating(s){const a=s[1],c=s[2],y=s[3],t=s[4],i=s[5];if(a<8)return null;const f=v=>Math.max(0,Math.min(2.375,v));return(f((c/a-.3)*5)+f((y/a-3)*.25)+f(t/a*20)+f(2.375-i/a*25))/6*100}
const ya=s=>s[1]?s[3]/s[1]:null,sr=s=>s[0]?s[6]/s[0]:0,cp=s=>s[1]?s[2]/s[1]:0;
const br=d=>d.b[0]/(d.b[0]+d.n[0]);
function ranks(){const T=Object.keys(C.def).sort((a,b)=>br(C.def[b])-br(C.def[a]));return T}
function qbOf(team){return window.NFLH.ND.players.filter(p=>p.t===team&&p.pos==='QB').sort((a,b)=>b.logs.length-a.logs.length)[0]}
function defCard(def){const d=C.def[def],r=br(d),lr=br(C.lg),rk=ranks().indexOf(def)+1,n=d.b[0]+d.n[0];
  const row=(l,k)=>{const s=d[k],ls=C.lg[k];return`<tr><td>${l} <small>${s[0]} snaps</small></td><td>${ya(s)==null?'-':ya(s).toFixed(1)}</td><td>${Math.round(cp(s)*100)}%</td><td>${(sr(s)*100).toFixed(1)}%</td><td>${rating(s)==null?'-':rating(s).toFixed(0)}</td></tr>`};
  const yb=ya(d.b),yn=ya(d.n),works=yb!=null&&yn!=null?(yb<yn-.6?'The blitz works: QBs average fewer yards per attempt when ${DEF} sends it.':yb>yn+.6?'The blitz gets burned: QBs average more yards per attempt when ${DEF} sends it.':'The blitz is about neutral.'):'';
  return`<div class="cvu"><div class="cvbar"><i class="man" style="width:${r*100}%">Blitz ${pct(r)}</i><i class="zone" style="width:${(1-r)*100}%">4 or fewer ${pct(1-r)}</i></div><div class="mu">${esc(def)} sends 5+ rushers on ${pct(r)} of dropbacks (#${rk} of 32, league ${pct(lr)}) · ${n} charted dropbacks</div></div>
  <div class="tw"><table><thead><tr><th>${esc(def)} defense</th><th>Y/A</th><th>Cmp%</th><th>Sack%</th><th>Rating</th></tr></thead><tbody>${row('Blitzing','b')}${row('Not blitzing','n')}</tbody></table></div><div class="mu">${works.replace('${DEF}',esc(def))}</div>`}
function qbCard(off){const P=qbOf(off),q=P&&C.qb[P.n];if(!q)return`<div class="mu">${esc(off)} QB: not enough charted attempts yet (needs 60+).</div>`;
  const rb=rating(q.b),rn=rating(q.n),d=rb!=null&&rn!=null?rb-rn:null;
  return`<h5>${esc(P.n)} vs the blitz</h5><div class="frm cvr"><span><b>Blitzed</b> <small>${q.b[1]} att</small></span><span>${rb==null?'-':rb.toFixed(0)} rating · ${ya(q.b)==null?'-':ya(q.b).toFixed(1)} Y/A · ${(sr(q.b)*100).toFixed(1)}% sacked</span></div><div class="frm cvr"><span><b>Not blitzed</b> <small>${q.n[1]} att</small></span><span>${rn==null?'-':rn.toFixed(0)} rating · ${ya(q.n).toFixed(1)} Y/A · ${(sr(q.n)*100).toFixed(1)}% sacked</span>${d==null?'':`<span class="oc ${d>=8?'g':d<=-8?'r':'y'}">${d>=0?'+':''}${d.toFixed(0)} vs blitz</span>`}</div>`}
function recCard(off,def){const ps=window.NFLH.ND.players.filter(p=>p.t===off&&['WR','TE','RB'].includes(p.pos)),rows=[];
  ps.forEach(p=>{const r=C.rec[p.n];if(!r||r.b[0]<5||r.n[0]<8)return;const y1=r.b[2]/r.b[0],y0=r.n[2]/r.n[0],s1=r.b[0]/r.T[0],s0=r.n[0]/r.T[1];rows.push({n:p.n,pos:p.pos,y1,y0,d:y1-y0,t1:r.b[0],s1,s0})});
  rows.sort((a,b)=>b.d-a.d);const win=rows.filter(x=>x.d>=1).slice(0,5),lose=rows.filter(x=>x.d<=-1).slice(-2);
  const line=(x,g)=>`<div class="frm cvr"><span><b>${esc(x.n)}</b> <small>${x.pos}</small></span><span>${x.y1.toFixed(1)} yds/tgt vs blitz <small>(${x.y0.toFixed(1)} without · ${x.t1} blitzed tgt · ${pct(x.s1)} of targets vs ${pct(x.s0)} normally)</small></span><span class="oc ${g?'g':'r'}">${x.d>=0?'+':''}${x.d.toFixed(1)}</span></div>`;
  return`<h5>Who benefits vs the blitz · ${esc(off)}</h5>${win.length?win.map(x=>line(x,1)).join(''):'<div class="mu">No clear winner yet (needs 5+ blitzed targets).</div>'}${lose.length?'<div class="mu">Hurt by the blitz:</div>'+lose.map(x=>line(x,0)).join(''):''}`}
function side(off,def){return`<article class="pc"><div class="podw"><div><div class="nm">${esc(off)} offense vs ${esc(def)} defense</div><div class="mu">How often ${esc(def)} blitzes, and how ${esc(off)} handles it</div></div></div>${defCard(def)}${qbCard(off)}${recCard(off,def)}</article>`}
function leagueHTML(){const T=ranks(),mx=br(C.def[T[0]]);return`<h2 class="tkh">Who blitzes most</h2><p class="mu">League average ${pct(br(C.lg))}</p>`+T.map((t,i)=>`<div class="dvr"><span class="rk">${i+1}</span><b>${esc(t)}</b><div class="bar"><i style="width:${Math.max(3,br(C.def[t])/mx*100)}%"></i></div><span>${pct(br(C.def[t]))}</span></div>`).join('')}
function render(){const box=$('nblitzout');if(!box||!C)return;const gs=window.NFLH.ND.games;
  const sel=$('blgame');if(!sel.options.length){gs.forEach((g,i)=>sel.add(new Option(g.away+' @ '+g.home+' · '+(g.day||'').slice(5),i)));sel.onchange=()=>{ST.gm=+sel.value;render()}}
  sel.value=ST.gm;const g=gs[ST.gm];if(!g){box.innerHTML='<div class="empty">No games this week.</div>';return}
  box.innerHTML=side(g.away,g.home)+side(g.home,g.away)+leagueHTML()}
const run=()=>{if(location.hash==='#nblitz')try{render()}catch(e){console.error(e)}};
addEventListener('hashchange',run);run();
})();
