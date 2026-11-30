/* My Bets: save and grade every kind of bet (props, TDs, spreads, totals, moneylines, parlays) on this device */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SN={nba:'NBA',nfl:'NFL',nhl:'NHL',wnba:'WNBA',mlb:'MLB'};
const TY=[['prop','Player prop'],['td','Touchdown'],['spread','Spread'],['total','Over/Under'],['ml','Moneyline'],['parlay','Parlay'],['other','Other']];
const TYS={prop:'Props',td:'TDs',spread:'Spreads',total:'Totals',ml:'Moneylines',parlay:'Parlays',other:'Other'};
const TDK=['Anytime TD','First TD','2+ TDs','Last TD'];
const STATS={nba:['Points','Rebounds','Assists','Threes','Pts+Reb+Ast','Pts+Reb','Pts+Ast','Reb+Ast','Steals','Blocks','First basket'],
 nfl:['Receiving yards','Receptions','Rushing yards','Passing yards','Pass TDs','Rush attempts','Completions','Longest reception','Interceptions'],
 nhl:['Shots on goal','Points','Goals','Assists','Saves','Blocked shots'],wnba:['Points','Rebounds','Assists','Threes','Pts+Reb+Ast'],mlb:['Hits','Total bases','Strikeouts','Home run','RBIs','Runs']};
const UNIT=10, K='plays_v1';
const B=window.BETS={list:[],pre:null,tab:'all',ty:'all',show:'all'};
const dec=o=>o>0?1+o/100:1+100/-o;
const fo=o=>o>0?'+'+o:String(o);
const sg=x=>(x>=0?'+':'−')+Math.abs(x).toFixed(2);
const money=x=>(x>=0?'+$':'−$')+Math.abs(x).toFixed(2);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function load(){try{B.list=JSON.parse(localStorage.getItem(K)||'[]')||[]}catch(e){B.list=[]}
  B.list.forEach((p,i)=>{if(!p.type)p.type=(p.side==='Over'||p.side==='Under')?'prop':'other';if(!p.id)p.id='b'+i+'_'+(p.day||'')})}
function save(){try{localStorage.setItem(K,JSON.stringify(B.list));return true}catch(e){return false}}
const profit=p=>p.res==='W'?p.u*(dec(p.odds)-1):p.res==='L'?-p.u:0;
function stat(L){const d=L.filter(p=>p.res&&p.res!=='pending'),w=d.filter(p=>p.res==='W').length,l=d.filter(p=>p.res==='L').length,ps=d.filter(p=>p.res==='P').length,
  pr=d.reduce((a,p)=>a+profit(p),0),st=d.filter(p=>p.res!=='P').reduce((a,p)=>a+p.u,0);return{w,l,ps,pr,roi:st?pr/st:0,n:L.length,open:L.length-d.length}}
const nick=s=>{const w=String(s).split(' ');return /^(Red|Blue|Golden|Maple|Trail|White)$/.test(w[w.length-2]||'')?w.slice(-2).join(' '):w[w.length-1]};
function games(sp){const G=((window.XT&&window.XT.OD&&window.XT.OD.g)||{})[sp]||[],now=Date.now()-4*3600e3;
  return G.filter(g=>!g.t||new Date(g.t).getTime()>now).map(g=>({...g,lab:nick(g.a)+' @ '+nick(g.h),when:g.t?new Date(g.t).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}):''}))}
/* the add-a-bet form keeps its own state so switching type keeps what you typed */
const F={type:'prop',sp:null,player:'',stat:'',side:'Over',line:'',tdk:'Anytime TD',game:'',pick:'',odds:'-110',amt:String(UNIT),book:'',desc:'',legs:'2',note:''};
function descOf(f){const g=games(f.sp).find(x=>x.id===f.game);
  switch(f.type){
  case'prop':return `${f.player||'Player'} ${f.side} ${f.line||'?'} ${f.stat||''}`.trim();
  case'td':return `${f.player||'Player'} ${f.tdk}`;
  case'spread':{const tm=f.pick==='h'?g&&g.h:f.pick==='a'?g&&g.a:f.player;return `${tm?nick(tm):'Team'} ${f.line===''?'?':(+f.line>0?'+':'')+f.line}`}
  case'total':return `${g?g.lab:(f.player||'Game')} ${f.side} ${f.line||'?'}`;
  case'ml':{const tm=f.pick==='h'?g&&g.h:f.pick==='a'?g&&g.a:f.player;return `${tm?nick(tm):'Team'} moneyline`}
  case'parlay':return `${f.legs}-leg parlay${f.desc?': '+f.desc:''}`;
  default:return f.desc||'Bet'}}
/* fill line and odds from the book when a game and side are picked */
function fillFromGame(){if(window.XT&&window.XT.ODDS_OFF)return;const g=games(F.sp).find(x=>x.id===F.game);if(!g)return;
  if(F.type==='spread'&&g.sp&&g.sp[F.pick]){F.line=String(g.sp[F.pick][0]);F.odds=fo(g.sp[F.pick][1]);F.book=g.sp[F.pick][2]||''}
  if(F.type==='total'&&g.tot){const k=F.side==='Under'?'u':'o';if(g.tot[k]){F.line=String(g.tot[k][0]);F.odds=fo(g.tot[k][1]);F.book=g.tot[k][2]||''}}
  if(F.type==='ml'&&g.ml&&g.ml[F.pick]){F.odds=fo(g.ml[F.pick][0]);F.book=g.ml[F.pick][1]||''}}
B.prefill=function(o){o=o||{};if(!o.game&&o.ga&&o.gh){try{const g=(window.XT.findGame||window.XT.gameOdds)(o.sp,o.ga,o.gh);if(g)o.game=g.id}catch(e){}}delete o.ga;delete o.gh;Object.assign(F,{player:'',stat:'',line:'',game:'',pick:'',desc:'',book:'',note:'',tm:'',odds:'-110',amt:String(UNIT)},o||{});B.open=true;
  if(o&&o.sp)F.sp=o.sp;B.pre=true;if(o&&o.game&&!o.odds)fillFromGame();
  if(location.hash!=='#plays')location.hash='#plays';else render()};
function chips(id,items,cur){return `<div class="scroll" id="${id}">${items.map(([k,l])=>`<button class="mk${k===cur?' on':''}" data-k="${k}" type="button">${esc(l)}</button>`).join('')}</div>`}
function formHTML(){const sp=F.sp,G=games(sp),g=G.find(x=>x.id===F.game),T=F.type;
  const gameSel=`<label class="f">Game<select id="bg" class="srch"><option value="">${G.length?'Pick a game':'No games with lines (type it below)'}</option>${G.map(x=>`<option value="${x.id}"${x.id===F.game?' selected':''}>${esc(x.lab)}${x.when?' · '+esc(x.when):''}</option>`).join('')}</select></label>`;
  const teamSeg=g?`<div class="segs bseg">${[['a',g.a],['h',g.h]].map(([k,n])=>{const s=T==='spread'&&g.sp&&g.sp[k]?' '+(g.sp[k][0]>0?'+':'')+g.sp[k][0]:T==='ml'&&g.ml&&g.ml[k]?' '+fo(g.ml[k][0]):'';return `<button type="button" class="seg${F.pick===k?' on':''}" data-pick="${k}">${esc(nick(n))}${s}</button>`}).join('')}</div>`:`<label class="f">Team<input id="bpl" class="srch" type="text" maxlength="40" placeholder="e.g. Ravens" value="${esc(F.player)}"></label>`;
  const ou=`<div class="segs bseg">${['Over','Under'].map(s=>`<button type="button" class="seg${F.side===s?' on':''}" data-side="${s}">${s}</button>`).join('')}</div>`;
  const line=(ph)=>`<label class="f">Line<input id="bline" class="srch" type="text" inputmode="decimal" placeholder="${ph}" value="${esc(F.line)}"></label>`;
  let body='';
  if(T==='prop')body=`<div class="form bf2"><label class="f">Player<input id="bpl" class="srch" type="text" maxlength="40" placeholder="e.g. Stefon Diggs" value="${esc(F.player)}" list="bplist"></label>
    <label class="f">Stat<input id="bst" class="srch" type="text" maxlength="30" placeholder="Pick or type" value="${esc(F.stat)}" list="bstlist"></label></div>
    <datalist id="bstlist">${(STATS[sp]||[]).map(s=>`<option value="${esc(s)}">`).join('')}</datalist>${ou}<div class="form bf2">${line('e.g. 4.5')}</div>`;
  else if(T==='td')body=`<div class="form bf2"><label class="f">Player<input id="bpl" class="srch" type="text" maxlength="40" placeholder="e.g. Stefon Diggs" value="${esc(F.player)}" list="bplist"></label>${gameSel}</div>
    <div class="segs bseg">${TDK.map(s=>`<button type="button" class="seg${F.tdk===s?' on':''}" data-tdk="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
  else if(T==='spread')body=`<div class="form bf2">${gameSel}</div>${teamSeg}<div class="form bf2">${line('e.g. -6.5')}</div>`;
  else if(T==='total')body=`<div class="form bf2">${gameSel}${g?'':`<label class="f">Or type the game<input id="bpl" class="srch" type="text" maxlength="40" placeholder="e.g. Ravens @ Texans" value="${esc(F.player)}"></label>`}</div>${ou}<div class="form bf2">${line('e.g. 47.5')}</div>`;
  else if(T==='ml')body=`<div class="form bf2">${gameSel}</div>${teamSeg}`;
  else if(T==='parlay')body=`<div class="form bf2"><label class="f">Legs<input id="blegs" class="srch" type="text" inputmode="numeric" value="${esc(F.legs)}"></label><label class="f">Legs in it<input id="bdesc" class="srch" type="text" maxlength="120" placeholder="e.g. Diggs TD, Ravens +6.5, Over 47.5" value="${esc(F.desc)}"></label></div>`;
  else body=`<label class="f">Bet<input id="bdesc" class="srch" type="text" maxlength="90" placeholder="Describe the bet" value="${esc(F.desc)}"></label>`;
  const o=parseInt(F.odds,10),a=parseFloat(F.amt),win=isFinite(o)&&Math.abs(o)>=100&&a>0?a*(dec(o)-1):null;
  return `<form id="bf" class="pc bform"><div class="bfh"><b>Save a bet</b><select id="bsp" class="sel" aria-label="Sport">${Object.entries(SN).map(([k,l])=>`<option value="${k}"${k===sp?' selected':''}>${l}</option>`).join('')}</select></div>
   <div class="segs bseg btype" role="group" aria-label="Bet type">${TY.map(([k,l])=>`<button type="button" class="seg${T===k?' on':''}" data-ty="${k}" aria-pressed="${T===k}">${l}</button>`).join('')}</div>
   ${body}
   <div class="form bf3"><label class="f">Odds<input id="bodds" class="srch" type="text" inputmode="numeric" value="${esc(F.odds)}"></label><label class="f">Bet ($)<input id="bamt" class="srch" type="text" inputmode="decimal" value="${esc(F.amt)}"></label><label class="f">Book<input id="bbook" class="srch" type="text" maxlength="24" placeholder="optional" value="${esc(F.book)}"></label></div>
   ${F.note?`<p class="mu">${esc(F.note)}</p>`:''}
   <div class="bprev"><span>${esc(descOf(F))} <i>${isFinite(o)?fo(o):''}</i></span>${win!=null?`<b>$${a.toFixed(2)} wins $${win.toFixed(2)}</b>`:''}</div>
   <button class="btn" type="submit" style="width:100%;margin-top:10px">Save bet</button><div id="bmsg" class="mu" aria-live="polite"></div></form>`}
function players(sp){try{if(sp==='nba'&&window.NBAD)return(window.NBAD.players||window.NBAD.P||[]).map(p=>p.n)}catch(e){}
  try{const T=JSON.parse(($('tddata')||{}).textContent||'{}');if(sp==='nfl')return(T.rows||[]).map(r=>r.n)}catch(e){}return[]}
const resLab=p=>{const pr=profit(p);return !p.res||p.res==='pending'?['Open','n']:p.res==='W'?['Win '+money(pr*UNIT),'g']:p.res==='L'?['Loss '+money(pr*UNIT),'r']:['Push','n']};
const ini=s=>String(s||'?').replace(/[^A-Za-z0-9 ]/g,'').split(' ').filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'?';
function avStyle(p){try{if(p.tm&&window.XT&&window.XT.av)return window.XT.av(p.sp,{t:p.tm})}catch(e){}return 'background:var(--card2);color:var(--fg)'}
const fmtL=v=>v==null?'?':(v>0?'+':'')+v;
function rowHTML(p){const i=B.list.indexOf(p),[rl,rc]=resLab(p),stk=p.u*UNIT,win=stk*(dec(p.odds)-1),T=p.type;
  const who=p.who||p.d,legacy=!p.who;
  const sub=[SN[p.sp]||'',TYS[T]||'Other',p.game&&T!=='total'?p.game:'',p.book||'',p.day].filter(Boolean).map(esc).join(' · ');
  const ln=(txt)=>`<div class="lnbox"><button class="seg st" data-ln="${i}|-0.5" type="button" aria-label="Lower line">−</button><span>${txt}</span><button class="seg st" data-ln="${i}|0.5" type="button" aria-label="Raise line">+</button></div>`;
  let mid='';
  if(legacy)mid=`<div class="lnbox"><span>${esc(p.d)}</span></div>`;
  else if(T==='prop'||T==='total')mid=`<div class="segs">${['Over','Under'].map(x=>`<button type="button" class="seg${p.side===x?' on':''}" data-bs="${i}|${x}">${x}</button>`).join('')}</div>${ln(`${p.line??'?'}${T==='prop'&&p.stat?` <small>${esc(p.stat)}</small>`:''}`)}`;
  else if(T==='spread')mid=ln(`${fmtL(p.line)} <small>spread</small>`);
  else if(T==='td')mid=`<div class="segs">${TDK.map(x=>`<button type="button" class="seg${(p.tdk||p.side)===x?' on':''}" data-bk="${i}|${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  else if(T==='ml')mid=`<div class="lnbox"><span>Moneyline</span></div>`;
  else if(T==='parlay')mid=`<div class="lnbox"><span style="font-weight:700">${esc(p.stat||'')}</span></div>`;
  return `<div class="leg bleg ${rc==='g'?'bw':rc==='r'?'bl':''}"><div class="legh"><span class="av" style="${avStyle(p)}">${esc(T==="prop"||T==="td"||!p.tm?ini(who):p.tm)}</span><div class="who"><b>${esc(who)}</b><span>${sub}</span></div><span class="pbad ${rc==='g'?'g':rc==='r'?'r':'y'}">${rl}</span><button class="x" type="button" data-del="${i}" aria-label="Delete bet">✕</button></div>
   <div class="legc">${mid}</div>
   <div class="legp"><label>Odds <input class="oin" type="text" inputmode="numeric" data-od="${i}" value="${fo(p.odds)}" aria-label="Odds"></label><label>Bet $ <input class="oin" type="text" inputmode="decimal" data-am="${i}" value="${+stk.toFixed(2)}" aria-label="Bet amount"></label><span class="lwin">$${+stk.toFixed(2)} wins <b>$${win.toFixed(2)}</b></span></div>
   <div class="segs bres">${[['W','Win'],['L','Loss'],['P','Push'],['pending','Open']].map(([k,l])=>`<button class="seg${(p.res||'pending')===k?' on':''}" type="button" data-r="${i}|${k}">${l}</button>`).join('')}</div></div>`}
function legacyRelabel(p){if(!p.who)return;const T=p.type;
  p.d=T==='prop'?`${p.who} ${p.side} ${p.line} ${p.stat||''}`.trim():T==='total'?`${p.who} ${p.side} ${p.line}`:T==='spread'?`${p.who} ${fmtL(p.line)}`:T==='td'?`${p.who} ${p.tdk||p.side}`:p.d}
function render(){const box=$('plout');if(!box)return;load();if(!F.sp)F.sp=(()=>{try{return localStorage.getItem('sport')||'nba'}catch(e){return'nba'}})();
  const L=B.list.filter(p=>(B.tab==='all'||p.sp===B.tab)&&(B.ty==='all'||p.type===B.ty)&&(B.show==='all'||(B.show==='open'?(!p.res||p.res==='pending'):(p.res&&p.res!=='pending')))),s=stat(L);
  const byT=Object.keys(TYS).map(k=>({k,s:stat(B.list.filter(p=>p.type===k&&(B.tab==='all'||p.sp===B.tab)))})).filter(x=>x.s.n);
  const pl=players(F.sp);
  const open=B.list.filter(p=>(!p.res||p.res==='pending')&&(B.tab==='all'||p.sp===B.tab)),risk=open.reduce((a,p)=>a+p.u*UNIT,0),toWin=open.reduce((a,p)=>a+p.u*UNIT*(dec(p.odds)-1),0);
  box.innerHTML=`<div class="simbox"><div class="evbig ${s.pr>=0?'u':'d'}"><span>${B.tab==='all'?'All sports':SN[B.tab]} record</span><b>${s.w}-${s.l}${s.ps?'-'+s.ps:''}</b><em>${money(s.pr*UNIT)} · ${sg(s.pr)}u · ROI ${(s.roi*100).toFixed(1)}%</em></div>
   <div class="evgrid"><div><span>Open bets</span><b>${open.length}</b></div><div><span>Money on them</span><b>$${risk.toFixed(2)}</b></div><div><span>Wins if all hit</span><b class="u">$${toWin.toFixed(2)}</b></div></div>
   ${byT.length?`<div class="splist" style="margin-top:10px">${byT.map(x=>`<span class="oc ${x.s.pr>=0?'g':'r'}">${TYS[x.k]} ${x.s.w}-${x.s.l}${x.s.ps?'-'+x.s.ps:''} · ${money(x.s.pr*UNIT)}</span>`).join('')}</div>`:''}</div>`
  +chips('bspt',[['all','All sports']].concat(Object.entries(SN)),B.tab)+chips('btyt',[['all','All bets']].concat(Object.entries(TYS)),B.ty)+chips('bsht',[['all','All'],['open','Open'],['done','Settled']],B.show)
  +(L.slice().reverse().map(rowHTML).join('')||'<div class="empty">No bets here yet. Tap the save icon on any player card, a TD Finder card, or a game\'s spread and total, or add one below.</div>')
  +`<details class="pc badd" id="badd"${B.open||!B.list.length?' open':''}><summary>+ Add a bet by hand</summary>${formHTML()}</details><datalist id="bplist">${[...new Set(pl)].slice(0,400).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`
  +`<p class="note">Saved on this device and browser only; clearing site data erases it. $${UNIT} = 1 unit. Profit uses the odds you entered.</p>`;
  wire(box);
  if(B.pre){B.pre=false;const f=$('badd')||$('bf');if(f)f.scrollIntoView({block:'start'});const od=$('bodds');if(od&&F.type!=='spread'&&F.type!=='total'&&F.type!=='ml')setTimeout(()=>{try{od.focus();od.select()}catch(e){}},250)}}
function grab(){const v=id=>{const e=$(id);return e?e.value:null};
  [['bpl','player'],['bst','stat'],['bline','line'],['bodds','odds'],['bamt','amt'],['bbook','book'],['bdesc','desc'],['blegs','legs']].forEach(([id,k])=>{const x=v(id);if(x!=null)F[k]=x})}
function rerender(){const y=scrollY;render();scrollTo(0,y)}
function prev(){grab();const el=document.querySelector('#bf .bprev');if(!el)return;const o=parseInt(String(F.odds).replace(/[^\d+-]/g,''),10),a=parseFloat(String(F.amt).replace(/[$,]/g,'')),ok=isFinite(o)&&Math.abs(o)>=100&&a>0;
  el.innerHTML=`<span>${esc(descOf(F))} <i>${isFinite(o)&&Math.abs(o)>=100?fo(o):''}</i></span>${ok?`<b>$${a.toFixed(2)} wins $${(a*(dec(o)-1)).toFixed(2)}</b>`:''}`}
function wire(box){
  const tab=(id,fn)=>{const el=box.querySelector('#'+id);if(el)el.onclick=e=>{const b=e.target.closest('[data-k]');if(b)fn(b.dataset.k)}};
  tab('bspt',k=>{grab();B.tab=k;rerender()});tab('btyt',k=>{grab();B.ty=k;rerender()});tab('bsht',k=>{grab();B.show=k;rerender()});
  const f=$('bf');
  f.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{grab();F.type=b.dataset.ty;F.note='';if(F.type==='td')F.sp='nfl';if(['spread','total','ml'].includes(F.type)){F.line='';F.pick=F.pick||'a';fillFromGame()}rerender()});
  f.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{grab();F.side=b.dataset.side;if(F.type==='total')fillFromGame();rerender()});
  f.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{grab();F.pick=b.dataset.pick;fillFromGame();rerender()});
  f.querySelectorAll('[data-tdk]').forEach(b=>b.onclick=()=>{grab();F.tdk=b.dataset.tdk;rerender()});
  const gs=$('bg');if(gs)gs.onchange=()=>{grab();F.game=gs.value;if(!F.pick)F.pick='a';fillFromGame();rerender()};
  $('bsp').onchange=e=>{grab();F.sp=e.target.value;F.game='';rerender()};
  ['bodds','bamt','bline','bpl','bst','bdesc','blegs','bbook'].forEach(id=>{const el=$(id);if(el)el.oninput=prev});
  f.onsubmit=e=>{e.preventDefault();grab();const o=parseInt(String(F.odds).replace(/[^\d+-]/g,''),10),a=parseFloat(String(F.amt).replace(/[$,]/g,'')),m=$('bmsg');
    const need={prop:F.player&&F.line,td:F.player,spread:(F.game&&F.pick)||F.player,total:F.line,ml:(F.game&&F.pick)||F.player,parlay:+F.legs>=2,other:F.desc}[F.type];
    if(!need){m.textContent={prop:'Add the player and the line.',td:'Add the player.',spread:'Pick a game and a team (or type the team).',total:'Add the line.',ml:'Pick a game and a team (or type the team).',parlay:'A parlay needs 2 or more legs.',other:'Describe the bet.'}[F.type];return}
    if(!isFinite(o)||Math.abs(o)<100){m.textContent='Odds need to be American odds like -110 or +165.';return}
    if(!(a>0)){m.textContent='Enter how much you bet in dollars.';return}
    const g=games(F.sp).find(x=>x.id===F.game);
    const tmName=F.pick==='h'?g&&g.h:F.pick==='a'?g&&g.a:F.player;
    const who={prop:F.player,td:F.player,spread:tmName?nick(tmName):'Team',ml:tmName?nick(tmName):'Team',total:g?g.lab:(F.player||'Game'),parlay:F.legs+'-leg parlay',other:F.desc}[F.type];
    B.list.push({id:'b'+Date.now(),sp:F.sp,type:F.type,d:descOf(F),who,stat:F.type==='parlay'?F.desc:F.stat,side:F.type==='prop'||F.type==='total'?F.side:F.type==='td'?F.tdk:'',tdk:F.tdk,line:F.line===''?null:+F.line,
      odds:o,u:a/UNIT,book:F.book.trim(),game:g?g.lab:'',tm:F.tm||'',res:'pending',day:today()});
    if(!save()){m.textContent='Could not save on this device.';return}
    Object.assign(F,{player:'',stat:'',line:'',desc:'',game:'',pick:'',book:'',note:'',tm:'',odds:'-110',amt:String(UNIT)});
    B.open=false;render();const mm=$('bmsg');if(mm)mm.textContent='Saved. Mark it Win, Loss or Push below once it settles.'};
  const ed=(i,fn)=>{grab();const p=B.list[+i];if(!p)return;fn(p);legacyRelabel(p);save();rerender()};
  box.querySelectorAll('[data-bs]').forEach(b=>b.onclick=()=>{const[i,v]=b.dataset.bs.split('|');ed(i,p=>{p.side=v})});
  box.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>{const[i,v]=b.dataset.bk.split('|');ed(i,p=>{p.tdk=v;p.side=v})});
  box.querySelectorAll('[data-ln]').forEach(b=>b.onclick=()=>{const[i,v]=b.dataset.ln.split('|');ed(i,p=>{p.line=Math.round(((+p.line||0)+ +v)*2)/2})});
  box.querySelectorAll('[data-od]').forEach(n=>n.onchange=()=>{const v=parseInt(String(n.value).replace(/[^\d+-]/g,''),10);ed(n.dataset.od,p=>{if(isFinite(v)&&Math.abs(v)>=100)p.odds=v})});
  box.querySelectorAll('[data-am]').forEach(n=>n.onchange=()=>{const v=parseFloat(String(n.value).replace(/[$,]/g,''));ed(n.dataset.am,p=>{if(v>0)p.u=v/UNIT})});
  const da=$('badd');if(da)da.ontoggle=()=>{B.open=da.open};
  box.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{grab();const[i,k]=b.dataset.r.split('|');B.list[+i].res=k;save();rerender()});
  box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const i=+b.dataset.del;if(b.dataset.sure){grab();B.list.splice(i,1);save();rerender()}else{b.dataset.sure='1';b.textContent='Delete?';b.classList.add('sure')}})}
B.render=render;
/* "Save" buttons elsewhere in the app */
document.addEventListener('click',e=>{const b=e.target.closest('[data-savebet]');if(!b)return;e.preventDefault();let o={};try{o=JSON.parse(b.dataset.savebet)}catch(_){}B.prefill(o)});
const run=()=>{if(location.hash==='#plays')try{render()}catch(e){console.error(e)}};addEventListener('hashchange',run);run();
})();
