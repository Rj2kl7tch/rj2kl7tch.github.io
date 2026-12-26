/* RJ2KLTCH sportsbook odds from PropLine (DraftKings, FanDuel, Fanatics, BetMGM, Kalshi).
   The odds come from rjbetzhq.com/api/odds, a Cloudflare Worker that holds the PropLine key, caches the odds
   and shares them with every member. Nothing here holds a key. When the feed is missing or old, the site
   falls back to the DraftKings lines from SportsGameOdds, exactly as before.
   1) X.bookFor (Find a Play, EV board, scans): prefers PropLine prices when they are fresh.
   2) X.bk (book box on every card): all books side by side, best price marked, no-vig fair %, update time.
   3) Game lines (moneyline, spread, total) on game pages, best book filled in.
   4) Odds board page (#odds): every prop and game line, filters for game, player, book, market and live games. */
(function(){
const X=window.XT;if(!X)return;
const ON=/(^|\.)rjbetzhq\.com$/.test(location.hostname);
const SP=['nba','nhl','nfl'];
const BN={dk:'DraftKings',fd:'FanDuel',fn:'Fanatics',mgm:'BetMGM',kal:'Kalshi'},BS={dk:'DK',fd:'FD',fn:'Fanatics',mgm:'MGM',kal:'Kalshi'};
const ORDER=['dk','fn','fd','mgm','kal'];
/* Dec 22 (RJ: show every sportsbook PropLine has): the Worker now sends every book. The odds math (X.bookFor: EV, scans,
   Find a Play) still uses only the five books above, so the numbers behind those don't change. The book box, the props
   table and the player page show every sportsbook, grouped by line: best Over and best Under for each line, books on
   different lines never compared. Kalshi and Polymarket stay hidden (RJ bets DraftKings and Fanatics). */
Object.assign(BN,{betrivers:'BetRivers',bovada:'Bovada',pinnacle:'Pinnacle',unibet:'Unibet',betonlineag:'BetOnline',lowvig:'LowVig',novig:'Novig',prophetx:'ProphetX',smarkets:'Smarkets',
  espnbet:'ESPN BET',thescore:'theScore Bet',hardrockbet:'Hard Rock',ballybet:'Bally Bet',betparx:'betPARX',fliff:'Fliff',caesars:'Caesars',williamhill_us:'Caesars',betway:'Betway',
  pointsbetus:'PointsBet',superbook:'SuperBook',wynnbet:'WynnBET',betus:'BetUS',mybookieag:'MyBookie',betanysports:'BetAnySports',circasports:'Circa',si:'SI Sportsbook',fanatics:'Fanatics',draftkings:'DraftKings',fanduel:'FanDuel',betmgm:'BetMGM'});
Object.assign(BN,{hardrock:'Hard Rock',thescorebet:'theScore Bet'});
Object.assign(BS,{hardrock:'Hard Rock',thescorebet:'theScore',betrivers:'BetRivers',bovada:'Bovada',pinnacle:'Pinnacle',unibet:'Unibet',betonlineag:'BetOnline',lowvig:'LowVig',novig:'Novig',prophetx:'ProphetX',smarkets:'Smarkets',
  espnbet:'ESPN',thescore:'theScore',hardrockbet:'Hard Rock',ballybet:'Bally',betparx:'betPARX',fliff:'Fliff',caesars:'Caesars',williamhill_us:'Caesars',betway:'Betway',pointsbetus:'PointsBet',
  superbook:'SuperBook',wynnbet:'WynnBET',betus:'BetUS',mybookieag:'MyBookie',betanysports:'BASports',circasports:'Circa',si:'SI'});
const HIDEB=new Set(['kal','kalshi','polymarket','poly','prizepicks','underdog','dabble','betr','sleeper','parlayplay','chalkboard','boom']);
const bnm=b=>BN[b]||String(b).replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const bsh=b=>BS[b]||bnm(b);
const MK={nba:{pts:['player_points'],reb:['player_rebounds'],ast:['player_assists'],tpm:['player_threes','player_threes_made','player_3pt_made'],pra:['player_points_rebounds_assists','player_pra'],pr:['player_points_rebounds'],pa:['player_points_assists'],ra:['player_rebounds_assists'],stl:['player_steals'],blk:['player_blocks'],stocks:['player_blocks_steals','player_steals_blocks'],tov:['player_turnovers']},
  nhl:{sog:['player_shots_on_goal','player_shots'],pts:['player_points'],g:['player_goals','player_goal_scorer_anytime'],a:['player_assists'],blk:['player_blocked_shots'],sv:['player_total_saves','player_saves'],hits:['player_hits']},
  nfl:{py:['player_pass_yds'],ptd:['player_pass_tds'],cmp:['player_pass_completions'],att:['player_pass_attempts'],int:['player_pass_interceptions'],ry:['player_rush_yds'],car:['player_rush_attempts'],rcy:['player_reception_yds','player_receiving_yds'],rec:['player_receptions'],rr:['player_rush_reception_yds'],td:['player_anytime_td','player_td_anytime']}};
const ML={player_points:'Points',player_rebounds:'Rebounds',player_assists:'Assists',player_threes:'Threes',player_steals:'Steals',player_blocks:'Blocks',player_turnovers:'Turnovers',
  player_points_rebounds_assists:'Pts+Reb+Ast',player_points_rebounds:'Pts+Reb',player_points_assists:'Pts+Ast',player_rebounds_assists:'Reb+Ast',player_blocks_steals:'Stl+Blk',
  player_shots_on_goal:'Shots on Goal',player_goals:'Goals',player_blocked_shots:'Blocked Shots',player_total_saves:'Saves',player_hits:'Hits',
  player_pass_yds:'Pass Yds',player_pass_tds:'Pass TDs',player_pass_completions:'Completions',player_pass_attempts:'Pass Att',player_pass_interceptions:'INTs',player_rush_yds:'Rush Yds',
  player_rush_attempts:'Rush Att',player_reception_yds:'Rec Yds',player_receptions:'Receptions',player_rush_reception_yds:'Rush+Rec Yds',player_anytime_td:'Anytime TD'};
const mlab=k=>ML[k]||String(k).replace(/^player_/,'').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fp=p=>p==null?'–':(p>0?'+'+p:''+p);
const imp=p=>p==null?null:p>0?100/(p+100):-p/(-p+100);
const NC=new Map(),norm=n=>{n=String(n||'');let v=NC.get(n);if(v===undefined){v=n.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.'`]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean).join(' ');NC.set(n,v)}return v};
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-new Date(t))/6e4);return isNaN(m)?'':m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const PL={},IX={};
/* fresh = new enough to price a bet; old data is still shown, with a warning, but never used for EV */
const ageS=sp=>{const d=PL[sp];return d&&d.fetched_at?(Date.now()-new Date(d.fetched_at))/1e3:1e9};
const maxAge=sp=>Math.max(900,3*((PL[sp]&&PL[sp].ttl)||300));
const fresh=sp=>!!(PL[sp]&&PL[sp].ok&&!PL[sp].stale&&ageS(sp)<maxAge(sp));
X.PL=PL;X.plFresh=fresh;

function index(sp){const d=PL[sp],m=IX[sp]={full:{},short:{},mk:new Set(d.markets||[])};
  (d.g||[]).forEach(G=>G.p.forEach(R=>{R.G=G;m.mk.add(R.m);const n=norm(R.n),w=n.split(' ');
    (m.full[n+'|'+R.m]=m.full[n+'|'+R.m]||[]).push(R);
    if(w.length>1)(m.short[w[0][0]+' '+w[w.length-1]+'|'+R.m]=m.short[w[0][0]+' '+w[w.length-1]+'|'+R.m]||[]).push(R)}))}
function keyFor(sp,mk){const c=MK[sp]&&MK[sp][mk];if(!c||!IX[sp])return null;return c.find(k=>IX[sp].mk.has(k))||null}
function row(sp,name,mk){if(!PL[sp]||!PL[sp].ok||!IX[sp])return null;const k=keyFor(sp,mk);if(!k)return null;const n=norm(name),w=n.split(' ');
  let L=IX[sp].full[n+'|'+k];if(L&&L.length)return L[0];
  if(w.length>1){L=IX[sp].short[w[0][0]+' '+w[w.length-1]+'|'+k];if(L&&L.length===1)return L[0]}   // "C. Perry" style names: only when one player fits
  return null}
/* a stat with real lines (threes 0.5, points 24.5...): a book price with no line there is some other bet (milestone, first basket), not an Over */
const lined=R=>Object.values(R.bk).some(r=>r&&r[0]!=null);
/* prices for every book at one line (main line or an alt line the book also posts) */
function atLine(R,line){const out=[],L=lined(R);for(const b of ORDER){const r=R.bk[b];if(!r)continue;if(L&&r[0]==null&&!(r[4]&&line!=null&&r[4][String(+line)]))continue;
  if(line==null||(r[0]==null&&!L)||(r[0]!=null&&Math.abs(r[0]-line)<.01))out.push([b,r[0],r[1],r[2],r[3]]);
  else if(r[4]&&r[4][String(+line)]){const a=r[4][String(+line)];out.push([b,+line,a[0],a[1],r[3]])}}return out}
function refLine(R){const L=lined(R);for(const b of ORDER){const r=R.bk[b];if(r&&(!L||r[0]!=null))return r[0]}return null}
function bestOf(rows,i){let b=null;rows.forEach(r=>{if(r[i]!=null&&(b==null||r[i]>b[i]))b=r});return b}
function fair(rows){const ps=rows.filter(r=>r[2]!=null&&r[3]!=null).map(r=>{const o=imp(r[2]),u=imp(r[3]);return o/(o+u)});return ps.length?ps.reduce((a,b)=>a+b,0)/ps.length:null}
/* every shown book, DraftKings and Fanatics first */
function shown(R){const k=Object.keys(R.bk).filter(b=>!HIDEB.has(b));const pri=['dk','fn','fd','mgm'];return pri.filter(b=>k.includes(b)).concat(k.filter(b=>!pri.includes(b)).sort((a,b)=>bnm(a).localeCompare(bnm(b))))}
/* one group per line: each book's main line, plus the card's own line from alt lines; best price per side inside each line only */
const OLDP=90*60e3,oldP=t=>!!t&&(Date.now()-new Date(t))>OLDP;
const pickBest=(rows,i)=>{const has=rows.filter(r=>r[i]!=null),nw=has.filter(r=>!oldP(r[3]));return(nw.length?nw:has).sort((a,b)=>b[i]-a[i])[0]||null};
function groups(R,line){const LN=lined(R),G={},add=(l,b,o,u,t)=>{if(o==null&&u==null)return;if(LN&&l==null)return;const k=l==null?'y':String(+l);const g=G[k]=G[k]||{l:l==null?null:+l,rows:[]};if(!g.rows.find(r=>r[0]===b))g.rows.push([b,o,u,t])};
  const bs=shown(R);bs.forEach(b=>{const r=R.bk[b];add(r[0],b,r[1],r[2],r[3])});
  if(line!=null&&!G[String(+line)])bs.forEach(b=>{const r=R.bk[b];if(r[4]&&r[4][String(+line)]){const a=r[4][String(+line)];add(+line,b,a[0],a[1],r[3])}});
  const out=Object.values(G).map(g=>{const bo=pickBest(g.rows,1),bu=pickBest(g.rows,2);return{l:g.l,rows:g.rows,o:bo,u:bu,n:g.rows.length}});
  const ref=line!=null?+line:(out.length?out.slice().sort((a,b)=>b.n-a.n)[0].l:null);
  out.sort((a,b)=>(a.l===ref?-1:b.l===ref?1:0)||(b.n-a.n)||Math.abs((a.l||0)-(ref||0))-Math.abs((b.l||0)-(ref||0)));const used=[...new Set(out.flatMap(g=>g.rows.map(r=>r[0])))];return{groups:out,books:used.length,first:used[0]||null}}
/* best real price posted at exactly this line (main or alt line), for the draggable graph line; null when no book has it */
X.priceAt=(sp,name,mk,line)=>{try{if(X.ODDS_OFF||!PL[sp]||!PL[sp].ok)return null;const R=row(sp,name,mk);if(!R)return null;const g=groups(R,line).groups.find(g=>g.l!=null&&Math.abs(g.l-line)<.01);if(!g)return null;
  return{o:g.o?g.o[1]:null,ob:g.o?bsh(g.o[0]):'',u:g.u?g.u[2]:null,ub:g.u?bsh(g.u[0]):'',old:!!((g.o&&oldP(g.o[3]))||(g.u&&oldP(g.u[3])))}}catch(e){return null}};
X.plLines=(sp,name,mk,line)=>{if(X.ODDS_OFF||!PL[sp]||!PL[sp].ok)return null;const R=row(sp,name,mk);if(!R)return null;const r=groups(R,line);r.old=!fresh(sp);return r};
function stripHTML(r,line){if(!r||!r.groups.length)return'';if(r.books===1)return'';
  return`<div class="rbbooks rblines" aria-label="Best price at each line">`+r.groups.map(g=>{const two=g.n>1,mine=line!=null&&g.l!=null&&Math.abs(g.l-line)<.01;
    const side=(x,i,t)=>x?`<b class="${two?'best':''}">${t} ${fp(x[i])} <i>${esc(bsh(x[0]))}${oldP(x[3])?' · '+esc(ago(x[3])):''}</i></b>`:'';
    return`<span class="rbbk${mine?' mine':''}"><i>${g.l==null?'Yes':g.l}</i>${side(g.o,1,'O')}${side(g.u,2,'U')}<em>${g.n} book${g.n===1?'':'s'}</em></span>`}).join('')+`<span class="rbbl">Best price at each line</span></div>`}
X.plName=b=>bsh(b);
X.plStrip=(sp,name,mk,line)=>{const r=X.plLines(sp,name,mk,line);return r?stripHTML(r,line):''};

/* 1) book entry used by Find a Play, the EV board and the scans */
const bookFor0=X.bookFor;
X.bookFor=(sp,name,mk)=>{if(X.ODDS_OFF)return null;if(fresh(sp)){const R=row(sp,name,mk);if(R){const l=refLine(R),rows=atLine(R,l).filter(r=>r[2]!=null||r[3]!=null);
  if(rows.length){const bo=bestOf(rows,2),bu=bestOf(rows,3),ref=R.bk[ORDER.find(b=>R.bk[b])];
    return{l,o:bo?bo[2]:null,u:bu?bu[3]:null,ob:bo?BN[bo[0]]:'',ub:bu?BN[bu[0]]:'',bk:rows.map(r=>[BN[r[0]],r[2],r[3]]),n:rows.length,alt:ref&&ref[4]?Object.keys(ref[4]).map(Number).sort((a,b)=>a-b):[],src:'PropLine',ts:PL[sp].fetched_at}}}}
  return bookFor0?bookFor0(sp,name,mk):null};

/* 2) book box on the cards */
const bk0=X.bk;
/* when the backup DK feed has no row, say why in plain words instead of blaming DraftKings */
const PLERR={};
const noLine=(sp,h)=>{if(!ON||!h||h.indexOf('bknone')<0)return h;
  const msg=PL[sp]&&PL[sp].ok?'No sportsbook has posted this prop right now, or the game already started.':(PLERR[sp]||(PL[sp]&&!PL[sp].ok))?"Odds aren't loading right now. They'll show again on the next refresh.":'Loading odds…';
  return`<div class="bkx bknone"><span class="bkl">ODDS</span> <span class="mu">${msg}</span></div>`};
X.bk=(sp,name,mk,line,lean)=>{if(X.ODDS_OFF)return'';const R=PL[sp]&&PL[sp].ok?row(sp,name,mk):null;if(!R)return bk0?noLine(sp,bk0(sp,name,mk,line,lean)):'';
  const old=!fresh(sp),A=groups(R,line),G=A.groups;if(!G.length)return bk0?noLine(sp,bk0(sp,name,mk,line,lean)):'';
  const g0=G[0],l=g0.l,two=g0.n>1,bo=g0.o,bu=g0.u;
  const f=fair(g0.rows.map(r=>[r[0],l,r[1],r[2]]));
  const side=lean==='Under'?`<span class="bku">U ${fp(bu&&bu[2])}<i>${bu?esc(bsh(bu[0])):''}</i></span>`:lean==='Over'?`<span class="bko">O ${fp(bo&&bo[1])}<i>${bo?esc(bsh(bo[0])):''}</i></span>`:
    `<span class="bko">O ${fp(bo&&bo[1])}<i>${bo?esc(bsh(bo[0])):''}</i></span><span class="bku">U ${fp(bu&&bu[2])}<i>${bu?esc(bsh(bu[0])):''}</i></span>`;
  const fv=f==null||!two?'':`<span class="bki">fair ${Math.round((lean==='Under'?1-f:f)*100)}% ${lean==='Under'?'U':'O'}</span>`;
  const tr=G.map(g=>g.rows.map(r=>`<div><span>${esc(bnm(r[0]))} <i class="mu">line ${g.l==null?'Yes':g.l}${r[3]?' · '+esc(ago(r[3])):''}</i></span><b${g.n>1&&g.o&&r===g.o?` class="plbest${oldP(r[3])?' plbold':''}"`:''}>O ${fp(r[1])}</b><b${g.n>1&&g.u&&r===g.u?` class="plbest${oldP(r[3])?' plbold':''}"`:''}>U ${fp(r[2])}</b></div>`).join('')).join('');
  const dkl=(()=>{try{const r=X.sgoRow&&X.sgoRow(sp,name,mk),u=r&&r.lk&&r.lk.dk;if(u&&/^https:\/\/sportsbook\.draftkings\.com\//.test(u))return u}catch(e){}return''})(); /* DK link for this exact market only */
  const only=A.books===1?`<em class="rbonly">${esc(bsh(A.first))} only</em>`:'';
  return`<details class="bkx plx${old?' plold':''}"><summary><span class="bkl">LINE</span><b class="bkn">${l==null?'Yes':l}</b>${side}${fv}${line!=null&&l!=null&&Math.abs(+line-l)>.01?`<em class="bkd">your line ${line}</em>`:''}${old?'<em class="bkd">old</em>':''}${only}<small>${A.books} book${A.books===1?'':'s'} ▾</small></summary>`+
    `<div class="bkt">${tr}${f!=null&&two?`<p>No-vig fair chance at ${l}: Over ${Math.round(f*100)}%, Under ${Math.round((1-f)*100)}%.</p>`:''}`+
    `<p>${dkl?`<a href="${dkl}" target="_blank" rel="noopener">Open in DraftKings</a> · `:''}Best price at each line in green, from prices under 90 min old when there are any. Odds from PropLine, updated ${esc(ago(PL[sp].fetched_at))}.${old?' <b class="plwarn">These odds are old, so check the book before you bet.</b>':''}</p></div></details>`+stripHTML(A,line)};

/* line movement (PropLine history, Hobby plan and up) */
document.addEventListener('click',async e=>{const b=e.target.closest('.plmove');if(!b)return;const box=b.parentElement.nextElementSibling;box.innerHTML='<div class="mu">Loading line moves…</div>';
  try{const r=await fetch(`/api/history?sport=${b.dataset.sp}&event=${encodeURIComponent(b.dataset.ev)}&market=${encodeURIComponent(b.dataset.mk)}&player=${encodeURIComponent(b.dataset.n)}`,{credentials:'same-origin'});const d=await r.json();
    if(!d.ok){box.innerHTML='<div class="mu">Line history isn\'t available on the current PropLine plan.</div>';return}
    const pts=moves(d.data,b.dataset.n,b.dataset.mk);box.innerHTML=pts.length?chart(pts):'<div class="mu">No line moves recorded for this prop yet.</div>'}
  catch(err){box.innerHTML='<div class="mu">Couldn\'t load line moves right now.</div>'}});
/* history can come as snapshots with bookmakers, or as a flat list: read both, keep Over prices per book */
function moves(d,name,mk){const out=[],n=norm(name);const walk=(snap,t)=>{(snap.bookmakers||[]).forEach(b=>{const k=b.key;(b.markets||[]).forEach(m=>{if(m.key!==mk)return;(m.outcomes||[]).forEach(o=>{if(norm(o.description||o.player)!==n||!/^over/i.test(o.name||''))return;out.push({b:k,t:new Date(o.last_change_at||o.recorded_at||t).getTime(),l:+o.point,p:+(o.price_american!=null?o.price_american:o.price)})})})})};
  const L=Array.isArray(d)?d:(d&&(d.history||d.snapshots||d.data))||[];
  L.forEach(s=>{if(s.bookmakers)walk(s,s.timestamp||s.recorded_at||s.t);else if(s.player||s.description){if(norm(s.player||s.description)===n&&(!s.market||s.market===mk)&&(!s.name||/^over/i.test(s.name)))out.push({b:s.bookmaker||s.book,t:new Date(s.recorded_at||s.timestamp||s.last_change_at).getTime(),l:+s.point,p:+(s.price_american!=null?s.price_american:s.price)})}});
  if(d&&d.bookmakers)walk(d,d.timestamp);
  return out.filter(x=>!isNaN(x.t)&&!isNaN(x.l)).sort((a,b)=>a.t-b.t)}
function chart(pts){const W=300,H=90,t0=pts[0].t,t1=pts[pts.length-1].t||t0+1,ls=pts.map(p=>p.l),lo=Math.min(...ls)-.5,hi=Math.max(...ls)+.5;
  const x=t=>8+(W-16)*((t-t0)/((t1-t0)||1)),y=l=>H-10-(H-20)*((l-lo)/((hi-lo)||1));const C={draftkings:'#16E77A',fanduel:'#08A9FF',fanatics:'#FF8A00'};
  const by={};pts.forEach(p=>(by[p.b]=by[p.b]||[]).push(p));
  const lines=Object.entries(by).map(([b,L])=>`<polyline fill="none" stroke="${C[b]||'#aaa'}" stroke-width="2" points="${L.map(p=>x(p.t).toFixed(1)+','+y(p.l).toFixed(1)).join(' ')}"/>`).join('');
  const first=pts[0],last=pts[pts.length-1];
  return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Line moves">${lines}</svg><p class="mu">Opened ${first.l} (${fp(first.p)}), now ${last.l} (${fp(last.p)}). ${Object.keys(by).map(b=>`<span style="color:${C[b]||'#aaa'}">■</span> ${esc(b)}`).join(' ')}</p>`}

/* 3) game lines: best available book fills the game cards (DraftKings first) */
function gameLines(sp){const L=(X.OD&&X.OD.g&&X.OD.g[sp])||null;if(!L||!fresh(sp))return;const lw=n=>String(n||'').trim().split(/\s+/).pop().toLowerCase();
  (PL[sp].g||[]).forEach(G=>{const t=new Date(G.t).getTime();let e=L.find(g=>Math.abs(new Date(g.t)-t)<12*36e5&&lw(g.a)===lw(G.al)&&lw(g.h)===lw(G.hl));
    const b=ORDER.find(k=>G.gl[k]&&(G.gl[k].ml||G.gl[k].sp||G.gl[k].tot));if(!b)return;const gl=G.gl[b];
    if(!e){e={id:G.id,a:G.al,h:G.hl,t:G.t};L.push(e)}
    if(gl.ml&&gl.ml.a!=null&&gl.ml.h!=null)e.ml={a:[gl.ml.a,BN[b]],h:[gl.ml.h,BN[b]]};
    if(gl.sp&&gl.sp.a&&gl.sp.h)e.sp={a:[gl.sp.a[0],gl.sp.a[1],BN[b],1],h:[gl.sp.h[0],gl.sp.h[1],BN[b],1]};
    if(gl.tot&&gl.tot.o&&gl.tot.u)e.tot={o:[gl.tot.o[0],gl.tot.o[1],BN[b],1],u:[gl.tot.u[0],gl.tot.u[1],BN[b],1]};
    e.pl=G.gl;e.live=G.live})}

/* 4) Odds board page */
const $=id=>document.getElementById(id);const UI={sp:null,g:'',m:'',q:'',b:'',live:false};
const sportSel=()=>{const s=$('sportsel');return s&&SP.includes(s.value)?s.value:'nba'};
function board(){const box=$('oddsout');if(!box)return;const sp=UI.sp||sportSel();const d=PL[sp];
  if(!ON){box.innerHTML='<div class="empty">Open the site at rjbetzhq.com to see the odds board.</div>';return}
  if(!d){box.innerHTML='<div class="empty">Loading odds…</div>';return}
  if(!d.ok){box.innerHTML=`<div class="empty">${d.error==='no_key'?'The odds feed starts once the PropLine key is added.':'The odds feed is down right now. Cards are using the DraftKings lines instead.'}</div>`;return}
  const G=(d.g||[]).filter(g=>!UI.live||g.live);const mks=[...new Set((d.g||[]).flatMap(g=>g.p.map(r=>r.m)))].sort();
  const opt=(v,l,s)=>`<option value="${esc(v)}"${s===v?' selected':''}>${esc(l)}</option>`;
  let h=`<div class="plf"><select id="plsp">${SP.map(s=>opt(s,s.toUpperCase(),sp)).join('')}</select><select id="plg">${opt('','All games',UI.g)}${G.map(g=>opt(g.id,(g.live?'🔴 ':'')+g.al.split(' ').pop()+' @ '+g.hl.split(' ').pop(),UI.g)).join('')}</select>`+
    `<select id="plm">${opt('','All markets',UI.m)}${opt('_game','Game lines',UI.m)}${mks.map(m=>opt(m,mlab(m),UI.m)).join('')}</select><select id="plb">${opt('','All books',UI.b)}${ORDER.map(b=>opt(b,BN[b],UI.b)).join('')}</select>`+
    `<input id="plq" type="search" placeholder="Player" value="${esc(UI.q)}"><label class="mu"><input id="pllive" type="checkbox"${UI.live?' checked':''}> Live only</label></div>`;
  h+=`<p class="mu">${(d.g||[]).length} games · ${(d.g||[]).filter(g=>g.live).length} live · updated ${esc(ago(d.fetched_at))}${!fresh(sp)?' · <b class="plwarn">old odds, the feed hasn\'t refreshed</b>':''} · from PropLine</p>`;
  const books=UI.b?[UI.b]:ORDER,q=norm(UI.q);let rows=0;
  for(const g of G){if(UI.g&&g.id!==UI.g)continue;const when=g.live?'<b class="plwarn">LIVE</b>':new Date(g.t).toLocaleString('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'2-digit'})+' ET';
    let body='';
    if(!UI.m||UI.m==='_game'){const gb=books.filter(b=>g.gl[b]);if(gb.length&&!q)body+=`<table class="pltab"><tr><th>Game line</th>${gb.map(b=>`<th>${BS[b]}</th>`).join('')}</tr>`+
      [['ML '+g.al.split(' ').pop(),b=>fp(g.gl[b].ml&&g.gl[b].ml.a)],['ML '+g.hl.split(' ').pop(),b=>fp(g.gl[b].ml&&g.gl[b].ml.h)],
       ['Spread '+g.al.split(' ').pop(),b=>{const s=g.gl[b].sp&&g.gl[b].sp.a;return s?`${s[0]>0?'+':''}${s[0]} (${fp(s[1])})`:'–'}],['Spread '+g.hl.split(' ').pop(),b=>{const s=g.gl[b].sp&&g.gl[b].sp.h;return s?`${s[0]>0?'+':''}${s[0]} (${fp(s[1])})`:'–'}],
       ['Over',b=>{const s=g.gl[b].tot&&g.gl[b].tot.o;return s?`${s[0]} (${fp(s[1])})`:'–'}],['Under',b=>{const s=g.gl[b].tot&&g.gl[b].tot.u;return s?`${s[0]} (${fp(s[1])})`:'–'}]]
      .map(([lab,f])=>`<tr><td>${esc(lab)}</td>${gb.map(b=>`<td>${f(b)}</td>`).join('')}</tr>`).join('')+'</table>'}
    if(UI.m!=='_game'){const P=g.p.filter(r=>(!UI.m||r.m===UI.m)&&(!q||norm(r.n).includes(q))&&books.some(b=>r.bk[b]));
      if(P.length){rows+=P.length;body+=`<table class="pltab"><tr><th>Player</th><th>Market</th>${books.map(b=>`<th>${BS[b]}</th>`).join('')}</tr>`+P.map(r=>{const bo=bestOf(atLine(r,refLine(r)),2),bu=bestOf(atLine(r,refLine(r)),3);
        return`<tr><td>${esc(r.n)}</td><td>${esc(mlab(r.m))}</td>${books.map(b=>{const x=r.bk[b];if(!x)return'<td class="mu">–</td>';
          return`<td>${x[0]==null?'Yes':x[0]} <span class="${bo&&bo[0]===b?'plbest':''}">O ${fp(x[1])}</span> <span class="${bu&&bu[0]===b?'plbest':''}">U ${fp(x[2])}</span></td>`}).join('')}</tr>`}).join('')+'</table>'}}
    if(body)h+=`<article class="pc"><div class="nm">${esc(g.al)} @ ${esc(g.hl)} <span class="mu">${when}</span></div><div class="plscroll">${body}</div></article>`}
  if(!rows&&UI.m!=='_game'&&(q||UI.m||UI.b))h+='<div class="empty">No book has posted that right now.</div>';
  box.innerHTML=h;
  const on=(id,ev,f)=>{const el=$(id);if(el)el.addEventListener(ev,f)};
  on('plsp','change',e=>{UI.sp=e.target.value;UI.g='';UI.m='';load(UI.sp).then(board)});on('plg','change',e=>{UI.g=e.target.value;board()});on('plm','change',e=>{UI.m=e.target.value;board()});
  on('plb','change',e=>{UI.b=e.target.value;board()});on('pllive','change',e=>{UI.live=e.target.checked;board()});
  on('plq','input',e=>{UI.q=e.target.value;clearTimeout(board.t);board.t=setTimeout(()=>{board();const i=$('plq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)})}


/* 5) Live Signals page: in-game odds from each book, above the live signals */
function liveBox(){const box=$('plliveout');if(!box)return;const sp=sportSel(),d=PL[sp];
  if(!ON||!d||!d.ok){box.innerHTML='';return}
  const G=(d.g||[]).filter(g=>g.live);if(!G.length){box.innerHTML='';return}
  const cell=(gl,f)=>{try{return f(gl)}catch(e){return'–'}};
  box.innerHTML=`<article class="pc"><div class="nm">Live odds <span class="mu">updated ${esc(ago(d.fetched_at))}${!fresh(sp)?' · <b class="plwarn">old, the feed hasn\'t refreshed</b>':''}</span></div><div class="plscroll">`+G.map(g=>{const bs=ORDER.filter(b=>g.gl[b]);
    const row=(lab,f)=>`<tr><td>${esc(lab)}</td>${bs.map(b=>`<td>${cell(g.gl[b],f)}</td>`).join('')}</tr>`;const A=g.al.split(' ').pop(),H=g.hl.split(' ').pop();
    return`<table class="pltab"><tr><th>${esc(A)} @ ${esc(H)} <span class="plwarn">LIVE</span></th>${bs.map(b=>`<th>${BS[b]}</th>`).join('')}</tr>`+
      row('ML '+A,l=>fp(l.ml.a))+row('ML '+H,l=>fp(l.ml.h))+row('Spread '+A,l=>`${l.sp.a[0]>0?'+':''}${l.sp.a[0]} (${fp(l.sp.a[1])})`)+row('Total',l=>`${l.tot.o[0]} O ${fp(l.tot.o[1])} / U ${fp(l.tot.u[1])}`)+
      `<tr><td colspan="${bs.length+1}" class="mu">${g.p.length} live player props posted</td></tr></table>`}).join('')+'</div></article>'}
/* loading: one shared cache on the Worker, refreshed for everyone; this page checks it every minute */
const inflight={};
function load(sp){if(!ON)return Promise.resolve(null);if(inflight[sp])return inflight[sp];
  return inflight[sp]=fetch('/api/odds?sport='+sp,{credentials:'same-origin',cache:'no-store'}).then(r=>r.json()).then(d=>{PLERR[sp]=!(d&&d.ok);if(d&&(d.ok||!PL[sp])){PL[sp]=d;if(d.ok){index(sp);gameLines(sp)}}return d})
    .catch(()=>{PLERR[sp]=true;return null}).finally(()=>{delete inflight[sp]})}
function redraw(){const h=location.hash;liveBox();if(h==='#odds')return board();if(h==='#cards'){const s=$('sportsel');if(s)s.dispatchEvent(new Event('change'));return}window.dispatchEvent(new HashChangeEvent('hashchange'))}
async function all(){const st=()=>SP.map(s=>fresh(s)+'/'+!!PLERR[s]).join();const before=st();await Promise.all(SP.map(load));liveBox();if(st()!==before){const y0=scrollY;redraw();try{dispatchEvent(new Event('rjodds'))}catch(e){}scrollTo(0,y0)}else if(location.hash==='#odds')redraw()}
addEventListener('hashchange',()=>{if(location.hash==='#odds')board();if(location.hash==='#live')liveBox()});{const s0=$('sportsel');if(s0)s0.addEventListener('change',()=>setTimeout(liveBox,60))}
if(ON){all();setInterval(()=>{if(!document.hidden)all()},60e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)all()})}
if(location.hash==='#odds')board();
})();
