/* Odds history (oddshist block, filled every odds refresh): closing-line tracker for Top Plays + Line moves page */
(function(){
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const H={s:[],p:{},g:{},t:{}};let HL=false;function ld(){if(HL)return;const e=$('oddshist');if(!e)return;HL=true;try{Object.assign(H,JSON.parse(e.textContent)||{})}catch(_){}}   /* the data block sits below this script */
const imp=a=>a==null?null:a>0?100/(a+100):-a/(-a+100),fp=a=>a==null?'–':(a>0?'+'+a:''+a);
const norm=n=>String(n||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[.'`]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean).join(' ');
const MKC={nba:{points:'pts',rebounds:'reb',assists:'ast',threes:'tpm','3-pointers':'tpm','pts+reb+ast':'pra',pra:'pra'},nfl:{'receiving yards':'rcy','rushing yards':'ry','passing yards':'py',receptions:'rec'},nhl:{'shots on goal':'sog',points:'pts',goals:'g',assists:'a','blocked shots':'blk',hits:'hits'}};
const LAB={pts:'Points',reb:'Rebounds',ast:'Assists',tpm:'Threes',pra:'Pts+Reb+Ast',rcy:'Rec yds',ry:'Rush yds',py:'Pass yds',rec:'Receptions',sog:'Shots on goal',g:'Goals',a:'Assists',blk:'Blocks',hits:'Hits'};
function keyFor(sp,name,mk){ld();const P=H.p[sp]||{},n=norm(name),k=n+'|'+mk;if(P[k])return k;const w=n.split(' '),f=w[0]&&w[0][0],l=w[w.length-1];const c=Object.keys(P).filter(x=>{const[nm,m]=x.split('|');if(m!==mk)return false;const ww=nm.split(' ');return ww[0][0]===f&&ww[ww.length-1]===l});return c.length===1?c[0]:null}
const tsOf=i=>H.s[i]||'';
/* closing line for a posted play: last price before the game started */
function close(sp,key){ld();const L=(H.p[sp]||{})[key];if(!L||!L.length)return null;const st=H.t[sp+'|'+key];let r=null;for(const x of L){if(st&&tsOf(x[0])>=st)break;r=x}return r?{l:r[1],o:r[2],u:r[3],b:r[4],at:tsOf(r[0]),final:!!(st&&new Date(st)<new Date())}:null}
function clv(p){ld();if(!p||/parlay/i.test(p.mkt||''))return null;const sp=p.sp,mk=(MKC[sp]||{})[String(p.mkt||'').toLowerCase()];if(!mk)return null;const k=keyFor(sp,p.player,mk);if(!k)return null;const c=close(sp,k);if(!c)return null;
  const side=p.side,pl=+p.line,po=parseInt(String(p.odds||'').match(/[+-]?\d+/)||'',10),cp=side==='Under'?c.u:c.o;
  if(Math.abs(c.l-pl)>.01){const better=side==='Over'?c.l>pl:c.l<pl;return{beat:better,txt:`Line moved ${pl} → ${c.l} ${better?'(your way)':'(against you)'}`,c}}
  if(!isFinite(po)||cp==null)return{beat:null,txt:`Closed ${side==='Under'?'U':'O'} ${c.l} ${fp(cp)}`,c};
  const d=imp(cp)-imp(po);return{beat:d>0,d,txt:`Posted ${fp(po)} → closed ${fp(cp)} (${d>=0?'+':''}${(d*100).toFixed(1)}% ${d>0?'beat the close':d<0?'worse than close':'even'})`,c}}
window.HIST={H,clv,keyFor,close,
  clvChip(p){const r=clv(p);if(!r)return'';return`<div class="clv ${r.beat===true?'g':r.beat===false?'r':''}"><b>Closing line</b> ${esc(r.txt)}${r.c.final?'':' · <i>game not started, still moving</i>'}</div>`},
  clvSum(L){let n=0,b=0;L.forEach(p=>{const r=clv(p);if(r&&r.beat!=null&&r.c.final){n++;if(r.beat)b++}});return n?`${b}/${n}`:'–'}};
/* ---------- Line moves page ---------- */
const MV={sp:null,kind:'props'};
const etDay=t=>{const d=new Date(new Date(t).getTime()-5*3600e3);return d.toISOString().slice(0,10)};
function render(){ld();const box=$('mvout');if(!box)return;const sp=(($('sportsel')||{}).value)||'nba';const today=H.s.length?etDay(H.s[H.s.length-1]):'';
  const first=H.s.findIndex(t=>etDay(t)===today),last=H.s.length-1,lastT=H.s[last];
  const rows=[];
  if(MV.kind==='props'){for(const[k,L]of Object.entries(H.p[sp]||{})){const st=H.t[sp+'|'+k];if(st&&new Date(st)<new Date(lastT))continue;
      let a=null;for(const x of L){if(x[0]<=first)a=x}a=a||L[0];const b=L[L.length-1];if(a===b)continue;
      const dl=b[1]-a[1],dp=(imp(b[2])!=null&&imp(a[2])!=null)?imp(b[2])-imp(a[2]):0;const sz=Math.abs(dl)*(['pts','reb','ast','pra','rcy','ry','py'].includes(k.split('|')[1])?.08:.35)+Math.abs(dp);
      if(Math.abs(dl)<.01&&Math.abs(dp)<.05)continue;const[nm,mk]=k.split('|');
      rows.push({sz,h:`<b>${esc(nm.replace(/\b\w/g,c=>c.toUpperCase()))}</b> ${esc(LAB[mk]||mk)}`,from:`${a[1]} · O ${fp(a[2])} / U ${fp(a[3])}`,to:`${b[1]} · O ${fp(b[2])} / U ${fp(b[3])}`,dir:dl>0||(Math.abs(dl)<.01&&dp>0)?'Over':'Under',at:tsOf(b[0]),bk:b[4]})}}
  else{for(const[k,L]of Object.entries(H.g[sp]||{})){const st=H.t[sp+'|g|'+k];if(st&&new Date(st)<new Date(lastT))continue;let a=null;for(const x of L){if(x[0]<=first)a=x}a=a||L[0];const b=L[L.length-1];if(a===b)continue;
      const dm=(imp(b[1])!=null&&imp(a[1])!=null)?imp(b[1])-imp(a[1]):0,ds=(b[3]!=null&&a[3]!=null)?b[3]-a[3]:0,dt=(b[5]!=null&&a[5]!=null)?b[5]-a[5]:0,sz=Math.abs(dm)+Math.abs(ds)*.12+Math.abs(dt)*.12;
      if(sz<.03)continue;const[aw,hm]=k.split(' @ ');
      rows.push({sz,h:`<b>${esc(aw)} @ ${esc(hm)}</b>`,from:`ML ${fp(a[1])}/${fp(a[2])} · spread ${a[3]==null?'–':(a[3]>0?'+':'')+a[3]} · total ${a[5]==null?'–':a[5]}`,to:`ML ${fp(b[1])}/${fp(b[2])} · spread ${b[3]==null?'–':(b[3]>0?'+':'')+b[3]} · total ${b[5]==null?'–':b[5]}`,dir:dm>0?'Away':'Home',at:tsOf(b[0])})}}
  rows.sort((x,y)=>y.sz-x.sz);
  const tm=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
  box.innerHTML=`<div class="segs" id="mvk" style="margin:4px 0 10px">${[['props','Player props'],['games','Games']].map(([k,l])=>`<button class="seg${MV.kind===k?' on':''}" data-k="${k}" type="button">${l}</button>`).join('')}</div>
  <p class="mu">${H.s.length?`Moves since the first price today (${first>=0?tm(H.s[first]):'–'} ET) through the latest check (${tm(lastT)} ET). Prices are checked every 2 hours, 10 AM to 10 PM. Big moves usually mean injury news or sharp money.`:'No price history yet: it builds up with each odds check during the day.'}</p>`+
  (rows.slice(0,40).map(r=>`<article class="pc mvr"><div class="mvh">${r.h}<span class="pbad ${MV.kind==='props'?(r.dir==='Over'?'g':'r'):'y'}">${MV.kind==='props'?'toward '+r.dir:'moved'}</span></div><div class="mvl"><span class="mu">Open</span> ${esc(r.from)}</div><div class="mvl"><span class="mu">Now</span> <b>${esc(r.to)}</b>${r.bk?' <small class="mu">'+esc(r.bk)+'</small>':''} <small class="mu">· ${tm(r.at)} ET</small></div></article>`).join('')||'<div class="empty">No big moves yet today.</div>');
  box.querySelectorAll('#mvk .seg').forEach(b=>b.onclick=()=>{MV.kind=b.dataset.k;render()})}
addEventListener('hashchange',()=>{if(location.hash==='#moves')render()});const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>{if(location.hash==='#moves')setTimeout(render,40)});
if(location.hash==='#moves')setTimeout(render,60);
})();
