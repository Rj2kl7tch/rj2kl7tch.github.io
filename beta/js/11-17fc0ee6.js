/* LIVE: in-game tracker with pace-based bet signals (NBA + NFL). Data: ESPN's public scoreboard/summary feeds, polled every 30s.
   Works where the page may load other sites (the GitHub site). Inside the Claude link those requests are blocked, so it offers demo data. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SPORT=()=>($('sportsel')||{}).value||'nba';
const API={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl'},BASE='https://site.api.espn.com/apis/site/v2/sports/';
const GLEN={nba:48,nfl:60,nhl:60},QLEN={nba:12,nfl:15,nhl:20};
const FIXNFL={WSH:'WAS',LAR:'LA',JAC:'JAX'};
const norm=s=>String(s||'').toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
const f1=x=>(Math.round(x*10)/10).toFixed(1),sl=v=>(v>0?'+':'')+v;
const PENDING=true;  // set to false once live odds are connected
const S={sp:null,games:[],box:{},t:0,err:null,demo:false,timer:null,busy:false,lines:{},filt:'all',sel:null,tab:'box'};
try{S.lines=JSON.parse(localStorage.getItem('live_lines')||'{}')||{}}catch(e){}
const saveLines=()=>{try{localStorage.setItem('live_lines',JSON.stringify(S.lines))}catch(e){}};

/* ---------- clock ---------- */
function elapsed(sp,period,clock){const q=QLEN[sp],L=GLEN[sp];const [mm,ss]=String(clock||'0:00').split(':').map(Number);const left=(mm||0)+(ss||0)/60;
  if(period<=4)return Math.min(L,(period-1)*q+(q-left));return L}  // overtime: treat as full game
/* ---------- fetch ---------- */
async function j(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function pull(){if(S.busy||S.demo)return;S.busy=true;const sp=S.sp;
  try{const sb=await j(BASE+API[sp]+'/scoreboard');
    S.games=(sb.events||[]).map(ev=>{const c=ev.competitions[0],st=ev.status||c.status,h=c.competitors.find(x=>x.homeAway==='home'),a=c.competitors.find(x=>x.homeAway==='away'),o=(c.odds||[])[0]||{};
      const ab=t=>{const x=t.team.abbreviation;return sp==='nfl'?(FIXNFL[x]||x):x};
      return{id:ev.id,state:st.type.state,detail:st.type.shortDetail,period:st.period,clock:st.displayClock,a:ab(a),h:ab(h),as:+a.score||0,hs:+h.score||0,ou:o.overUnder!=null?+o.overUnder:null,spd:o.details||''}});
    const live=sp==='nhl'?[]:S.games.filter(g=>g.state==='in');
    await Promise.all(live.map(async g=>{try{S.box[g.id]=await j(BASE+API[sp]+'/summary?event='+g.id)}catch(e){}}));
    const sg=selGame();if(sg&&sg.state!=='pre'&&(!S.box[sg.id]||sg.state==='in'||!S.box[sg.id].header)){try{S.box[sg.id]=await j(BASE+API[sp]+'/summary?event='+sg.id)}catch(e){}}
    S.t=Date.now();S.err=null}catch(e){S.err=e.message||'blocked'}
  S.busy=false;draw()}
/* ---------- parse box scores into players ---------- */
function players(sp,g){const B=S.box[g.id];if(!B||!B.boxscore||!B.boxscore.players)return[];const out=[];
  for(const tm of B.boxscore.players){let t=tm.team.abbreviation;if(sp==='nfl')t=FIXNFL[t]||t;
    for(const cat of tm.statistics||[]){const lab=(cat.labels||cat.names||[]).map(x=>String(x).toUpperCase());
      for(const at of cat.athletes||[]){if(at.didNotPlay)continue;const v=k=>{const i=lab.indexOf(k);return i<0?null:at.stats[i]};
        let p=out.find(x=>x.id===at.athlete.id);if(!p){p={id:at.athlete.id,n:at.athlete.displayName,t,st:{}};out.push(p)}
        if(sp==='nba'){const num=k=>parseFloat(v(k))||0;p.st.min=num('MIN');p.st.pts=num('PTS');p.st.reb=num('REB');p.st.ast=num('AST');p.st.tpm=parseFloat(String(v('3PT')||'0').split('-')[0])||0;p.st.pf=num('PF')}
        else{const nm=(cat.name||'').toLowerCase(),num=k=>parseFloat(String(v(k)||'0').split('/')[0])||0;
          if(nm==='passing')p.st.py=num('YDS');if(nm==='rushing'){p.st.ry=num('YDS');p.st.car=num('CAR')}if(nm==='receiving'){p.st.rcy=num('YDS');p.st.rec=num('REC')}}}}}
  return out}
/* ---------- projection + signal ---------- */
const NBAM=[['pts','Points'],['reb','Rebounds'],['ast','Assists'],['tpm','Threes'],['pra','Pts+Reb+Ast']];
const NFLM=[['py','Pass Yds'],['ry','Rush Yds'],['rcy','Rec Yds'],['rec','Receptions']];
function nbaP(n){const D=window.NBAD;if(!D)return null;const k=norm(n);return(D.players||[]).find(P=>norm(P.n)===k)||null}
function nflP(n){const N=window.NFLH&&window.NFLH.ND;if(!N)return null;const k=norm(n);return(N.players||[]).find(P=>norm(P.n)===k)||null}
function lineFor(sp,P,m){try{if(sp==='nba')return window.NBAH.lineOf(P,m);return window.NFLH.lineOf(P,window.NFLH.M[m])}catch(e){return null}}
function signals(sp,g){const E=elapsed(sp,g.period,g.clock),L=GLEN[sp],R=Math.max(0,L-E),out=[],marg=g.hs-g.as,late=g.period>=4;
  if(E<(sp==='nba'?10:12))return out;
  for(const p of players(sp,g)){
    if(sp==='nba'){const P=nbaP(p.n);if(!P||!P.mp10)continue;const m=p.st.min||0;if(m<4)continue;
      const expS=P.mp10/L,liveS=E>0?m/E:expS;let share=.5*liveS+.5*expS;const foul=p.st.pf>=5||(p.st.pf>=4&&g.period<=3);if(foul)share*=.75;
      const blow=late&&Math.abs(marg)>=20&&P.mp10>=24;if(blow)share*=.4;const remMin=share*R;
      for(const [k,lab] of NBAM){const cur=k==='pra'?p.st.pts+p.st.reb+p.st.ast:p.st[k];const sea=k==='pra'?(P.l10.pts+P.l10.reb+P.l10.ast):P.l10[k];if(sea==null)continue;
        const line=lineFor(sp,P,k);if(line==null)continue;const key=g.id+'|'+p.n+'|'+k,user=S.lines[key];const L2=user!=null?user:line;
        const sr=sea/P.mp10,lr=m>0?cur/m:sr,w=m/(m+20),rate=w*lr+(1-w)*sr,proj=cur+rate*remMin;
        const over=proj>L2;if(cur>L2)continue;               // over already cashed / under already lost
        const scale=Math.max(1.5,L2*.18),edge=Math.abs(proj-L2);if(edge<scale)continue;
        const checks=[['Pace',`on pace for ${f1(proj)}`,true],
          ['Minutes',over?(liveS>=expS*.9&&!foul&&!blow?`${f1(m)} min, on his usual workload`:`${f1(m)} min, playing less than usual`):(foul?`${p.st.pf} fouls`:blow?'blowout, starters may sit':liveS<=expS*1.05?`${f1(m)} min, normal or light`:`${f1(m)} min, playing a lot`),over?(liveS>=expS*.9&&!foul&&!blow):(foul||blow||liveS<=expS*1.05)],
          ['Rate',`${f1(lr*36)} per 36 tonight vs ${f1(sr*36)} usual`,over?lr>=sr*.9:lr<=sr*1.1]];
        out.push({sp,g,n:p.n,t:p.t,lab,k,side:over?'Over':'Under',line:L2,book:user!=null,cur,proj,edge,scale,checks,key,st:p.st,ctx:`${f1(m)} min · ${p.st.pf} PF`})}}
    else{const P=nflP(p.n);if(!P)continue;
      for(const [k,lab] of NFLM){const cur=p.st[k];if(cur==null)continue;const mm=window.NFLH.M[k];if(!mm||!mm.pos.includes(P.pos))continue;
        const vals=P.logs.slice(-6).map(mm.g),avg=vals.reduce((a,b)=>a+b,0)/Math.max(1,vals.length);if(avg<(k==='rec'?2:20))continue;
        const line=lineFor(sp,P,k);if(line==null)continue;const key=g.id+'|'+p.n+'|'+k,user=S.lines[key];const L2=user!=null?user:line;
        const live=E>0?cur*L/E:avg,w=Math.min(.5,E/L),per=w*live+(1-w)*avg,proj=cur+per*R/L;
        const over=proj>L2;if(cur>L2)continue;const scale=k==='rec'?Math.max(1,L2*.15):Math.max(8,L2*.15),edge=Math.abs(proj-L2);if(edge<scale)continue;
        const blow=late&&Math.abs(marg)>=17,trail=(p.t===g.h?marg:-marg)<0;
        const checks=[['Pace',`on pace for ${f1(proj)}`,true],['Usual',`${f1(avg)} avg last 6`,over?avg>=L2*.9:avg<=L2*1.1],
          ['Script',blow?'blowout, could get pulled or run out the clock':trail?(k==='py'||k==='rcy'||k==='rec'?'trailing, should throw more':'trailing, may run less'):(k==='ry'?'leading, should run more':'leading, may throw less'),
            over?(!blow&&(trail?k!=='ry':k==='ry')):(blow||(trail?k==='ry':k!=='ry'))]];
        out.push({sp,g,n:p.n,t:p.t,lab,k,side:over?'Over':'Under',line:L2,book:user!=null,cur,proj,edge,scale,checks,key,st:p.st,ctx:''})}}}
  /* game total + spread */
  const tot=g.as+g.hs,pre=g.ou;
  if(pre){const proj=tot+R*(.5*tot/Math.max(E,1)+.5*pre/L),d=proj-pre,sc=sp==='nba'?6:6;
    if(Math.abs(d)>=sc)out.push({sp,g,n:`${g.a} @ ${g.h}`,t:'',lab:'Game total',k:'tot',side:d>0?'Over':'Under',line:pre,book:false,cur:tot,proj,edge:Math.abs(d),scale:sc,game:1,key:g.id+'|tot',
      checks:[['Pace',`on pace for ${f1(proj)} points`,true],['Scoring',`${f1(tot/Math.max(E,1)*L)} full-game pace vs ${pre} total`,(d>0)===(tot/Math.max(E,1)*L>pre)],['Time',`${f1(R)} min left`,R<=L*.6]],ctx:''})}
  return out}
const strength=s=>{const al=s.checks.filter(c=>c[2]).length,r=s.edge/s.scale;return r>=1.8&&al===3?['Strong','g']:r>=1.3&&al>=2?['Moderate','y']:['Early','n']};

/* ---------- Live Center: game picker, box score, game flow ---------- */
function selGame(){const G=S.games;if(!G.length)return null;return G.find(g=>g.id===S.sel)||G.find(g=>g.state==='in')||G.find(g=>g.state==='post')||G[0]}
function picker(sp){if(S.games.length<2)return'';const cur=selGame();
  return `<div class="lc-pick" role="tablist" aria-label="Games">${S.games.map(g=>`<button type="button" role="tab" class="lc-g ${g.state}${cur&&g.id===cur.id?' on':''}" data-gsel="${esc(g.id)}"><span>${esc(g.a)} <b>${g.state==='pre'?'':g.as}</b></span><span>${esc(g.h)} <b>${g.state==='pre'?'':g.hs}</b></span><small>${esc(g.detail)}</small></button>`).join('')}</div>`}
const BXC={nba:{'':['MIN','PTS','REB','AST','3PT','FG','+/-']},nhl:{forwards:['G','A','SOG','HT','BS','TOI','+/-'],defenses:['G','A','SOG','HT','BS','TOI','+/-'],goalies:['SA','GA','SV%','TOI']},
  nfl:{passing:['C/ATT','YDS','TD','INT','RTG'],rushing:['CAR','YDS','AVG','TD','LONG'],receiving:['REC','YDS','TD','LONG','TGTS']}};
const CATL={forwards:'Forwards',defenses:'Defense',goalies:'Goalies',passing:'Passing',rushing:'Rushing',receiving:'Receiving'};
function boxHTML(sp,B){const T=(B&&B.boxscore&&B.boxscore.players)||[];if(!T.length)return'<div class="empty">Box score shows up once the game starts.</div>';
  return T.map(tm=>{const ab=tm.team.abbreviation;const cats=(tm.statistics||[]).filter(c=>(BXC[sp]||{})[c.name||'']);if(!cats.length)return'';
    return `<div class="lc-tm"><h4>${esc(ab)}</h4>${cats.map(c=>{const want=BXC[sp][c.name||''],lab=(c.labels||[]).map(x=>String(x).toUpperCase()),ix=want.map(w=>lab.indexOf(w)).filter(i=>i>=0);
      const rows=(c.athletes||[]).filter(a=>!a.didNotPlay&&(a.stats||[]).length);if(!rows.length)return'';
      return `${c.name?`<p class="lc-cat">${esc(CATL[c.name]||c.name)}</p>`:''}<div class="lc-tw"><table class="lc-tab"><thead><tr><th>Player</th>${ix.map(i=>`<th>${esc(lab[i])}</th>`).join('')}</tr></thead><tbody>
       ${rows.map(a=>`<tr><td>${esc((a.athlete||{}).shortName||(a.athlete||{}).displayName||'')}${a.starter?'':''}</td>${ix.map(i=>`<td>${esc(a.stats[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}).join('')}</div>`}).join('')}
function flowHTML(sp,g,B){const H=B&&B.header&&B.header.competitions&&B.header.competitions[0];let out='';
  if(H){const C=H.competitors.slice().sort((a,b)=>a.homeAway==='away'?-1:1),n=Math.max(...C.map(c=>(c.linescores||[]).length));
    if(n){const lab=i=>sp==='nhl'?(i<3?'P'+(i+1):i===3?'OT':'SO'):(i<4?'Q'+(i+1):'OT'+(i>4?i-3:''));
      out+=`<div class="lc-tw"><table class="lc-tab lc-ls"><thead><tr><th>Team</th>${Array.from({length:n},(_,i)=>`<th>${lab(i)}</th>`).join('')}<th>T</th></tr></thead><tbody>
       ${C.map(c=>`<tr><td><b>${esc(c.team.abbreviation)}</b></td>${Array.from({length:n},(_,i)=>`<td>${esc(((c.linescores||[])[i]||{}).displayValue||'')}</td>`).join('')}<td><b>${esc(c.score||'')}</b></td></tr>`).join('')}</tbody></table></div>`}}
  const W=(B&&B.winprobability)||[];
  if(W.length>3){const w=600,h=160,pts=W.map((p,i)=>[i/(W.length-1)*w,h-(p.homeWinPercentage*h)]);const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
    const last=W[W.length-1].homeWinPercentage;
    out+=`<div class="lc-wp"><p class="lc-cat">Win probability · ESPN</p><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="lc-wps" aria-label="Win probability chart"><line x1="0" x2="${w}" y1="${h/2}" y2="${h/2}" class="mid"/><path d="${d} L${w} ${h} L0 ${h}Z" class="ar"/><path d="${d}" class="st"/></svg>
     <div class="lc-wpl"><span>${esc(g.a)} ${Math.round((1-last)*100)}%</span><span>${esc(g.h)} ${Math.round(last*100)}%</span></div><p class="lc-note">Top = ${esc(g.h)} more likely to win, bottom = ${esc(g.a)}. Across the game, play by play.</p></div>`}
  return out||'<div class="empty">Game flow shows up once the game starts.</div>'}
function center(sp,g){if(!g||g.state==='pre')return'';const B=S.box[g.id];if(!B)return S.err&&!S.demo?'':`<div class="empty">Loading box score…</div>`;
  return `<section class="lc"><div class="lc-tabs" role="tablist">${[['box','Live Stats'],['flow','Game Flow']].map(([k,l])=>`<button type="button" role="tab" class="${S.tab===k?'on':''}" data-ltab="${k}">${l}</button>`).join('')}</div>
   ${S.tab==='box'?boxHTML(sp,B):flowHTML(sp,g,B)}</section>`}
document.addEventListener('click',e=>{const g=e.target.closest('[data-gsel]');if(g){S.sel=g.dataset.gsel;draw();if(!S.demo){S.busy=false;pull()}return}
  const t=e.target.closest('[data-ltab]');if(t){S.tab=t.dataset.ltab;draw()}});
/* ---------- render ---------- */
const avs=(sp,t)=>{try{return sp==='nba'?window.NBAH.avs({t}):sp==='nfl'?window.NFLH.avs(t):window.NHLH.avs(t)}catch(e){return''}};
const ini=n=>String(n||'').replace(/[^A-Za-z .'-]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
function statRow(s){const t=s.st||{};const L=s.sp==='nba'?[['PTS',t.pts],['REB',t.reb],['AST',t.ast]]:[['PASS',t.py],['RUSH',t.ry],['REC YDS',t.rcy]].filter(x=>x[1]!=null);
  return L.length?`<div class="lo-st">${L.map(([l,v])=>`<div><b>${v==null?'–':fmt(v)}</b><span>${l}</span></div>`).join('')}</div>`:''}
function ring(al){const c=2*Math.PI*18,f=al/3;return `<svg class="lo-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" class="bg"/><circle cx="22" cy="22" r="18" class="fg" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 22 22)"/></svg>`}
function card(s){const [st,cls]=strength(s),al=s.checks.filter(c=>c[2]).length,g=s.g,d=s.proj-s.line,up=s.side==='Over';
  return `<article class="lo ${up?'up':'dn'}"><span class="lo-tag">${up?'▲ PACE UP':'▼ UNDER WATCH'} · ${st}</span>
   <div class="lo-top">${s.game?`<span class="lo-av" style="${avs(s.sp,g.h)}">${esc(g.h)}</span>`:`<span class="lo-av" data-pk="${s.sp}|${esc(s.n)}" style="${avs(s.sp,s.t)}">${esc(ini(s.n))}</span>`}
    <div class="lo-who"><b>${esc(s.n)}</b><small>${s.t?esc(s.t)+' · ':''}${esc(s.lab)} ${s.side} ${s.line}${s.ctx?' · '+esc(s.ctx):''}</small>${s.game?`<div class="lo-st"><div><b>${s.cur}</b><span>PTS NOW</span></div></div>`:statRow(s)}</div>
    <div class="lo-est"><span>EST. FINAL</span><b>${f1(s.proj)}</b><small>(${s.book?'Your line':'Line'}: ${s.line})</small></div>
    <div class="lo-edge ${d>=0?'g':'r'}"><b>${d>=0?'+':''}${f1(d)}</b><small>Proj Edge</small></div></div>
   <div class="lo-why"><div><b class="lo-wh">WHY IT'S FLAGGED:</b><ul>${s.checks.map(c=>`<li class="${c[2]?'ok':'no'}">${c[2]?'✓':'✗'} <b>${c[0]}</b> ${esc(c[1])}</li>`).join('')}</ul></div>
    <div class="lo-conf"><span>Checks</span>${ring(al)}<b>${al}/3</b></div></div>
   <div class="lo-warn">ⓘ MODEL ESTIMATE — NOT A GUARANTEE</div>
   ${s.game?'':`<label class="lvin">Your book's live line <input type="text" inputmode="decimal" data-lk="${esc(s.key)}" value="${s.book?s.line:''}" placeholder="${s.line}"></label>`}
   <button type="button" class="btn alt lvsave" data-savebet="${esc(JSON.stringify(s.game?{sp:s.sp,type:'total',side:s.side,line:String(s.line),player:`${g.a} @ ${g.h}`,ga:g.a,gh:g.h,odds:'-110'}:{sp:s.sp,type:'prop',player:s.n,stat:s.lab,side:s.side,line:String(s.line),odds:'-110',tm:s.t}))}">Save as live bet</button></article>`}
function hero(sp,g){if(!g)return'';const live=g.state==='in';let o=null;try{o=window.XT.gameOdds(sp,g.a,g.h)}catch(e){}
  const E=live?elapsed(sp,g.period,g.clock):g.state==='post'?GLEN[sp]:0,pct=Math.min(100,E/GLEN[sp]*100);
  const L=[];if(o&&o.sp&&o.sp.h)L.push([`${g.h} ${o.sp.h[0]>0?'+':''}${o.sp.h[0]}`,fo(o.sp.h[1])]);else if(g.spd)L.push([g.spd,'']);
  if(o&&o.tot&&o.tot.o)L.push([`O/U ${o.tot.o[0]}`,fo(o.tot.o[1])]);else if(g.ou)L.push([`O/U ${g.ou}`,'']);
  if(o&&o.ml&&o.ml.a)L.push([`${g.a} ML`,fo(o.ml.a[0])],[`${g.h} ML`,fo(o.ml.h[0])]);
  return `<section class="lh"><div class="lh-h"><span class="lh-dot ${live?'on':''}"></span><b>${live?'LIVE GAME':g.state==='pre'?'NEXT UP':'FINAL'}</b><span class="lh-n">${S.games.filter(x=>x.state==='in').length} game${S.games.filter(x=>x.state==='in').length===1?'':'s'} live</span></div>
   <div class="lh-sb"><div class="lh-t"><span class="lh-av" style="${avs(sp,g.a)}">${esc(g.a)}</span><b>${g.state==='pre'?'–':g.as}</b></div>
    <div class="lh-c"><b>${esc(live?g.detail:g.detail)}</b>${live?'<span class="lh-live">LIVE</span>':''}</div>
    <div class="lh-t"><span class="lh-av" style="${avs(sp,g.h)}">${esc(g.h)}</span><b>${g.state==='pre'?'–':g.hs}</b></div></div>
   <div class="lh-bar"><i style="width:${pct.toFixed(0)}%"></i></div>
   ${L.length?`<div class="lh-ln">${L.map(([a,b])=>`<div><b>${esc(a)}</b>${b?`<small>(${esc(b)})</small>`:''}</div>`).join('')}</div><p class="lh-src">Pregame prices (Kalshi${sp==='nhl'?' / Polymarket':''}); live odds are not connected yet.</p>`:''}</section>`}
const fo=a=>a==null?'':(a>0?'+'+a:''+a);
const fmt=v=>Number.isInteger(v)?v:f1(v);
function draw(){const o=$('liveout');if(!o)return;const sp=S.sp;
  if(false){o.innerHTML=`<div class="pc lvpend"><span class="lvst y">Pending</span><h3>Live signals are coming soon</h3><p class="mu">Live in-game signals turn on once live sportsbook odds are connected. They'll show players and games running well ahead of or behind their line while the game is on, with a strength rating and 3 checks.</p><button type="button" class="btn alt" data-lvdemo="1">Preview with demo data</button></div>`;
    const db=o.querySelector('[data-lvdemo]');if(db)db.onclick=()=>{S.demo=true;demo();draw()};return}
  const pend=PENDING&&!S.demo;
  const live=S.games.filter(g=>g.state==='in'),up=S.games.filter(g=>g.state==='pre'),done=S.games.filter(g=>g.state==='post');
  let sig=[];if(sp!=='nhl')live.forEach(g=>{sig=sig.concat(signals(sp,g))});const feat=selGame();
  {const best={};sig.forEach(x=>{const k=x.g.id+'|'+x.n;if(!best[k]||x.edge/x.scale>best[k].edge/best[k].scale)best[k]=x});sig=Object.values(best)}
  sig.sort((a,b)=>{const r=x=>({Strong:0,Moderate:1,Early:2})[strength(x)[0]];return r(a)-r(b)||b.edge/b.scale-a.edge/a.scale});
  const shown=sig.filter(s=>S.filt==='all'||strength(s)[0]!=='Early').slice(0,40);
  const ago=S.t?Math.round((Date.now()-S.t)/1000):null;
  const blocked=S.err&&!S.demo;
  o.innerHTML=hero(sp,feat)+picker(sp)+center(sp,feat)+`<div class="pc lvbar"><span class="lvdot${S.demo?' demo':blocked?' off':''}"></span><div><b>${S.demo?'Demo data':blocked?'Live data is blocked here':live.length?live.length+' game'+(live.length>1?'s':'')+' live':'No games live right now'}</b>
    <small>${S.demo?'Made-up numbers so you can see how signals look.':blocked?`Live scores load on your GitHub site: <a href="https://rj2kl7tch.github.io/beta/" target="_blank" rel="noopener">rj2kl7tch.github.io/beta</a>`:ago!=null?`Updated ${ago}s ago · refreshes every 30 seconds`:'Loading…'}</small></div>
    ${S.demo||(!pend&&sp!=='nhl')?`<button type="button" class="btn alt lvdemo" data-lvdemo="1">${S.demo?'Back to live':'Show demo'}</button>`:''}</div>
   <h3 class="lo-h">⚡ LIVE OPPORTUNITIES</h3>${pend?`<div class="pc lvpend"><span class="lvst y">Pending</span><p class="mu">Live player signals turn on once live sportsbook odds are connected. Scores above are live from ESPN.</p><button type="button" class="btn alt" data-lvdemo="1">Preview with demo data</button></div>`:sp==='nhl'?'<div class="empty">Live player signals are on for NBA and NFL. NHL shows live scores only.</div>':`<div class="segs lvf">${[['all','All signals'],['strong','Moderate + Strong']].map(([k,l])=>`<button type="button" class="seg${S.filt===k?' on':''}" data-lvf="${k}">${l}</button>`).join('')}</div>
   ${shown.length?shown.map(card).join(''):`<div class="empty">${live.length||S.demo?'No signals yet. They show up once a player or game is clearly ahead of or behind pace (after about the first quarter).':'Signals show up here once games tip off.'}</div>`}`}
   ${live.length||up.length||done.length?`<h3 class="lvh3">Games</h3><div class="lvg">${live.concat(up,done).map(g=>`<div class="lvgm ${g.state}"><span>${esc(g.a)} <b>${g.state==='pre'?'':g.as}</b></span><span>${esc(g.h)} <b>${g.state==='pre'?'':g.hs}</b></span><small>${esc(g.detail)}${g.ou?' · O/U '+g.ou:''}</small></div>`).join('')}</div>`:''}
   <p class="note">How it works: each player's final number is projected from what he has now plus his per-minute rate (tonight blended with his last 10) times the minutes he should still play, cut for foul trouble and blowouts. A signal needs the projection to beat the line by about 15% of the line. "Aligned" counts how many of the 3 checks agree. The line is the pregame line from Props until you type your book's live line. Not a guarantee; live lines move fast.</p>`;
  o.querySelectorAll('[data-lk]').forEach(i=>i.onchange=()=>{const v=parseFloat(i.value);if(isFinite(v))S.lines[i.dataset.lk]=v;else delete S.lines[i.dataset.lk];saveLines();draw()});
  o.querySelectorAll('[data-lvf]').forEach(b=>b.onclick=()=>{S.filt=b.dataset.lvf;draw()});
  o.querySelectorAll('[data-lvdemo]').forEach(db=>db.onclick=()=>{S.demo=!S.demo;if(S.demo)demo();else{S.games=[];S.box={};S.err=null;pull()}draw()})}
/* ---------- demo: tonight's real players with made-up in-game numbers ---------- */
function demo(){const sp=S.sp;S.games=[];S.box={};let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  if(sp==='nba'){const D=window.NBAD;const G=(D.games||[]).slice(0,2);G.forEach((gm,i)=>{const id='demo'+i,per=3,clock='2:00',E=elapsed('nba',per,clock);
      const mk=t=>(D.players||[]).filter(P=>P.t===t&&P.mp10>=14).slice(0,8).map(P=>{const m=P.mp10*E/48*(0.85+rnd()*.3),z=s=>Math.max(0,Math.round(P.l10[s]/P.mp10*m*(0.6+rnd()*0.8)));
        return{athlete:{id:P.n,displayName:P.n},stats:[String(Math.round(m)),String(z('pts')),String(z('reb')),String(z('ast')),z('tpm')+'-'+(z('tpm')+3),String(Math.floor(rnd()*5))]}});
      const box={boxscore:{players:[gm.away,gm.home].map(t=>({team:{abbreviation:t},statistics:[{labels:['MIN','PTS','REB','AST','3PT','PF'],athletes:mk(t)}]}))}};
      const sc=t=>Math.round(226.5/2*E/48*(0.9+rnd()*0.2));
      S.games.push({id,state:'in',detail:'Q3 2:00',period:per,clock,a:gm.away,h:gm.home,as:sc(gm.away),hs:sc(gm.home),ou:226.5,spd:''});S.box[id]=box})}
  else{const N=window.NFLH.ND;const G=(N.games||[]).filter(g=>!g.done).slice(0,1);G.forEach((gm,i)=>{const id='demo'+i,per=3,clock='5:00',E=elapsed('nfl',per,clock);
      const pick=t=>(N.players||[]).filter(P=>P.t===t&&['QB','RB','WR','TE'].includes(P.pos)).slice(0,6);
      const cats=t=>{const ps=pick(t);const g6=(P,f)=>P.logs.slice(-6).reduce((a,l)=>a+f(l),0)/6;const r=()=>0.4+rnd()*1.2;
        return[{name:'passing',labels:['C/ATT','YDS'],athletes:ps.filter(P=>P.pos==='QB').map(P=>({athlete:{id:P.n,displayName:P.n},stats:['15/24',String(Math.round(g6(P,l=>l[3])*E/60*r()))]}))},
          {name:'rushing',labels:['CAR','YDS'],athletes:ps.filter(P=>P.pos!=='WR').map(P=>({athlete:{id:P.n+'r',displayName:P.n},stats:['8',String(Math.round(g6(P,l=>l[8])*E/60*r()))]}))},
          {name:'receiving',labels:['REC','YDS'],athletes:ps.filter(P=>P.pos!=='QB').map(P=>({athlete:{id:P.n+'c',displayName:P.n},stats:[String(Math.round(g6(P,l=>l[11])*E/60*r())),String(Math.round(g6(P,l=>l[12])*E/60*r()))]}))}]};
      S.games.push({id,state:'in',detail:'Q3 5:00',period:per,clock,a:gm.away||gm.a,h:gm.home||gm.h,as:17,hs:13,ou:44.5,spd:''});
      S.box[id]={boxscore:{players:[S.games[0].a,S.games[0].h].map(t=>({team:{abbreviation:t},statistics:cats(t)}))}}})}
  S.t=Date.now()}
/* ---------- lifecycle ---------- */
function start(){const sp=SPORT();if(S.sp!==sp){S.sp=sp;S.games=[];S.box={};S.demo=false;S.err=null}
  draw();if(!S.demo)pull();clearInterval(S.timer);S.timer=setInterval(()=>{if(location.hash==='#live'&&!document.hidden){if(!S.demo)pull();else draw()}},30000)}
function stop(){clearInterval(S.timer);S.timer=null}
const run=()=>{if(location.hash==='#live')start();else stop()};
addEventListener('hashchange',run);const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>setTimeout(run,40));run();
})();
