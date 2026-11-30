/* Milestones: players close to round-number career and season marks */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let M=null;const ST={f:'all',big:false};
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};const curSp=()=>(document.getElementById('sportsel')||{}).value||'nba';
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
const ord=n=>{const s=['th','st','nd','rd'],v=n%100;return fmt(n)+(s[(v-20)%10]||s[v]||s[0])};
/* unit words: counting stats read "his 100th career catch", totals read "1,000 career receiving yards" */
const UNIT={'catches':['catch','catches'],'3-pointers':['3-pointer','3-pointers'],'steals':['steal','steals'],'blocks':['block','blocks'],'goals':['goal','goals'],'assists':['assist','assists'],'games':['game','games'],'passing TDs':['passing TD','passing TDs'],'receiving TDs':['receiving TD','receiving TDs'],'rushing TDs':['rushing TD','rushing TDs']};
const YARDS={'receiving yards':'yards','rushing yards':'yards','passing yards':'yards','points':'points','rebounds':'rebounds'};
function stat(e){return e.lab.replace(/^career /,'').replace(/ this season$/,'')}
function sentence(e){const s=stat(e),r=Math.ceil(e.rem);
  if(e.kind==='season'){const w=YARDS[s]||s;return `<b>${fmt(r)} ${r===1&&w==='yards'?'yard':w==='points'&&r===1?'point':(UNIT[s]?(r===1?UNIT[s][0]:UNIT[s][1]):w)}</b> away from <b>${fmt(e.target)} ${s}</b> this season`}
  if(UNIT[s]){const u=UNIT[s];return `<b>${fmt(r)} ${r===1?u[0]:u[1]}</b> from his <b>${ord(e.target)} career ${u[0]}</b>`}
  const w=YARDS[s]||s,one=w==='yards'?'yard':w.replace(/s$/,'');return `<b>${fmt(r)} ${r===1?one:w}</b> from <b>${fmt(e.target)} career ${s}</b>`}
function chance(e){if(e.lab==='career games')return e.rem<=1?'Next game':'In '+Math.ceil(e.rem)+' games';
  if(e.rem<=e.pg*0.6)return'Likely next game';if(e.rem<=e.pg)return'Could hit it next game';if(e.rem<=e.pg*2)return'1-2 games away';return'~'+Math.ceil(e.g)+' games away'}

/* ---------- next opponent's defense rank vs this player's position and stat (1 = allows the least, last = allows the most) ---------- */
const NFLK={'receiving yards':['rcy_P','rec yds'],'catches':['rec_P','catches'],'rushing yards':['ry','rush yds'],'scrimmage yards':['ry','rush yds'],'passing yards':['py','pass yds'],'passing TDs':['ptd','pass TDs'],'receiving TDs':['rcy_P','rec yds']};
const NBAK={'points':'pts','rebounds':'reb','assists':'ast','3-pointers':'tpm','steals':'stl','blocks':'blk'},NHLK={'goals':'g','assists':'a','points':'pts'};
const POSW={WR:'WRs',TE:'TEs',RB:'RBs',FB:'RBs',QB:'QBs',G:'guards',F:'forwards',C:'centers'};
function dvp(sp,e){try{const nx=e.next;if(!nx)return null;const st=e.stat?e.stat:stat(e),o=nx.opp;
  if(sp==='nfl'){const k=NFLK[st];if(!k)return null;let p=String(e.pos||'').toUpperCase();if(p==='FB')p='RB';const key=k[0].replace('P',p.toLowerCase());
    const T=window.NFLH&&window.NFLH.ND&&window.NFLH.ND.teams;const r=T&&T[o]&&T[o].rk&&T[o].rk[key];if(r==null)return null;
    return{rk:r,n:32,lab:`${o} vs ${/^r(cy|ec)_/.test(key)?POSW[p]||p:key==='py'||key==='ptd'?'QBs':'RBs'}`,sub:k[1]+' allowed'}}
  if(sp==='nba'){const k=NBAK[st];if(!k)return null;const p=/C/.test(e.pos)?'C':/G/.test(e.pos)?'G':'F',T=window.NBAD&&window.NBAD.teams,t=T&&T[o];
    const r=(M&&M.nbadvp&&M.nbadvp[o]&&M.nbadvp[o][p]&&M.nbadvp[o][p][k])??(t&&t.prk&&t.prk[p]&&t.prk[p][k]);if(r==null)return null;return{rk:r,n:30,lab:`${o} vs ${POSW[p]}`,sub:st+' allowed'}}
  if(sp==='nhl'){const k=NHLK[st];if(!k)return null;const T=window.NHLH&&window.NHLH.HD&&window.NHLH.HD.teams,t=T&&T[o];const r=t&&t.rk&&t.rk[k];if(r==null)return null;
    return{rk:r,n:Object.keys(T).length,lab:`${o} defense`,sub:st+' allowed'}}}catch(_){}return null}
const dvpCell=(sp,e)=>{const d=dvp(sp,e);if(!d)return'';const soft=d.rk>d.n-10,tough=d.rk<=10;
  return`<div class="msdvp"><span>${esc(d.lab)}</span><b class="${soft?'u':tough?'d':''}">#${d.rk} <small>of ${d.n}</small></b><small>${esc(d.sub)} · ${soft?'soft':tough?'tough':'average'}</small></div>`};
function card(e){
  const prog=e.kind==='season'?e.cur/e.target*100:Math.max(4,100-Math.min(100,e.g/6*100));
  const nx=e.next,hot=e.rem<=e.pg&&e.lab!=='career games';
  return `<article class="pc msc${hot?' mshot':''}"><div class="msh"><div><div class="nm">${esc(e.name)}</div><div class="mu">${esc(e.team)}${e.pos&&e.pos!=='nan'?' · '+esc(e.pos):''}${nx?` · next ${nx.home?'vs':'@'} ${esc(nx.opp)} · ${esc(nx.when)}`:''}</div></div><span class="mschip${hot?' on':''}">${chance(e)}</span></div>
  <p class="mss">${sentence(e)}</p>
  <div class="msbar" role="img" aria-label="${Math.round(prog)}% of the way"><i style="width:${prog.toFixed(0)}%"></i></div>
  <div class="msgrid"><div><span>${e.kind==='season'?'This season':'Career now'}</span><b>${fmt(e.cur)}</b></div><div><span>Mark</span><b>${fmt(e.target)}</b></div><div><span>${e.lab==='career games'?'Games':'Recent avg'}</span><b>${e.lab==='career games'?'1 / game':e.pg+' / g'}</b></div>${e.kind==='season'&&e.pace?`<div><span>Season pace</span><b class="${e.pace>=e.target?'u':'d'}">${fmt(e.pace)}</b></div>`:''}${dvpCell(curSp(),e)}</div></article>`}

/* ---------- share images (Discord / socials) ---------- */
const plain=e=>sentence(e).replace(/<[^>]+>/g,'');
function wrap(x,t,w){const ws=t.split(' '),L=[];let s='';ws.forEach(q=>{const n=s?s+' '+q:q;if(x.measureText(n).width>w&&s){L.push(s);s=q}else s=n});if(s)L.push(s);return L}
function drawPage(list,sp,page,pages){const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),F="'Chakra Petch','Inter',system-ui,sans-serif",MO="'Share Tech Mono',ui-monospace,monospace";
  x.fillStyle='#0b0b09';x.fillRect(0,0,1080,1350);
  x.fillStyle='#ffb21d';x.fillRect(0,0,1080,10);
  x.fillStyle='#8f8c82';x.font='600 26px '+F;x.fillText('RJ2KLTCH SPORTS RESEARCH',64,78);
  x.textAlign='right';x.fillText((M.asof||'')+(pages>1?'  ·  '+page+'/'+pages:''),1016,78);x.textAlign='left';
  x.fillStyle='#e9e6dc';x.font='700 84px '+F;x.fillText(SPN[sp]+' MILESTONE',64,180);x.fillStyle='#ffb21d';x.fillText('WATCH',64,268);
  if(list.length===1)return drawOne(c,x,list[0],sp,F,MO);
  const top=318,rh=(1240-top)/Math.max(list.length,1),H=Math.min(rh,166);
  list.forEach((e,i)=>{const y=top+i*H;x.fillStyle='#14150f';x.beginPath();x.roundRect(48,y,984,H-14,18);x.fill();
    const hot=e.rem<=e.pg&&e.lab!=='career games';if(hot){x.strokeStyle='#3fd16f';x.lineWidth=3;x.stroke()}
    x.fillStyle='#e9e6dc';x.font='700 38px '+F;let nm=e.name;while(x.measureText(nm).width>560&&nm.length>4)nm=nm.slice(0,-1);x.fillText(nm,76,y+48);
    x.fillStyle='#8f8c82';x.font='500 24px '+F;const nx=e.next;x.fillText(e.team+(nx?'  ·  next '+(nx.home?'vs ':'@ ')+nx.opp+'  ·  '+nx.when.replace(/ ET$/,''):''),76,y+82);
    const ch=chance(e);x.font='700 24px '+F;const cw=x.measureText(ch).width+32;x.fillStyle=hot?'#3fd16f':'#2c2c22';x.beginPath();x.roundRect(1008-cw,y+18,cw,42,21);x.fill();x.fillStyle=hot?'#0b0b09':'#e9e6dc';x.fillText(ch,1008-cw+16,y+47);
    x.fillStyle='#ffb21d';let fs=30;x.font='700 '+fs+'px '+F;while(x.measureText(plain(e)).width>928&&fs>22){fs--;x.font='700 '+fs+'px '+F}x.fillText(plain(e),76,y+120);
    const prog=e.kind==='season'?e.cur/e.target:Math.max(.04,1-Math.min(1,e.g/6));x.fillStyle='#2c2c22';x.fillRect(76,y+H-26,928,6);x.fillStyle='#ffb21d';x.fillRect(76,y+H-26,928*prog,6)});
  x.fillStyle='#8f8c82';x.font='500 22px '+F;x.fillText('Career = regular season, from box scores. Research only, not betting advice. 21+',64,1310);
  return c}

function drawOne(c,x,e,sp,F,MO){const hot=e.rem<=e.pg&&e.lab!=='career games',nx=e.next;
  x.fillStyle='#14150f';x.beginPath();x.roundRect(48,318,984,900,26);x.fill();if(hot){x.strokeStyle='#3fd16f';x.lineWidth=4;x.stroke()}
  x.fillStyle='#e9e6dc';let fs=96;x.font='700 '+fs+'px '+F;while(x.measureText(e.name).width>900&&fs>50){fs-=4;x.font='700 '+fs+'px '+F}x.fillText(e.name,90,450);
  x.fillStyle='#8f8c82';x.font='500 34px '+F;x.fillText(e.team+(e.pos&&e.pos!=='nan'?'  ·  '+e.pos:''),90,505);
  x.fillStyle='#ffb21d';x.font='700 54px '+F;wrap(x,plain(e),900).slice(0,3).forEach((l,k)=>x.fillText(l,90,610+k*66));
  const prog=e.kind==='season'?e.cur/e.target:Math.max(.04,1-Math.min(1,e.g/6));x.fillStyle='#2c2c22';x.fillRect(90,810,900,14);x.fillStyle='#ffb21d';x.fillRect(90,810,900*prog,14);
  const cells=[[e.kind==='season'?'THIS SEASON':'CAREER NOW',fmt(e.cur)],['MARK',fmt(e.target)],[e.lab==='career games'?'GAMES':'RECENT AVG',e.lab==='career games'?'1 / game':e.pg+' / g']];
  cells.forEach((q,i)=>{const cx=90+i*300;x.fillStyle='#8f8c82';x.font='600 26px '+F;x.fillText(q[0],cx,900);x.fillStyle='#e9e6dc';x.font='700 64px '+MO;x.fillText(q[1],cx,975)});
  const ch=chance(e);x.font='700 34px '+F;const cw=x.measureText(ch).width+48;x.fillStyle=hot?'#3fd16f':'#2c2c22';x.beginPath();x.roundRect(90,1040,cw,64,32);x.fill();x.fillStyle=hot?'#0b0b09':'#e9e6dc';x.fillText(ch,114,1084);
  if(nx){x.fillStyle='#8f8c82';x.font='500 30px '+F;x.fillText('Next: '+(nx.home?'vs ':'@ ')+nx.opp+'  ·  '+nx.when,90,1170)}
  x.fillStyle='#8f8c82';x.font='500 22px '+F;x.fillText('Career = regular season, from box scores. Research only, not betting advice. 21+',64,1310);return c}
const toBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
async function copyImg(c,btn){try{const b=await toBlob(c);await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);btn.textContent='Copied! Paste in Discord'}catch(e){btn.textContent='Copy blocked here: tap Save or press and hold'}}
async function saveImg(c,name,btn,dl){try{const b=await toBlob(c);await dl.save({filename:name,data:b});btn.textContent='Saved'}catch(e){if(!e||e.code!=='declined')btn.textContent='Press and hold the image instead'}}
function shareText(list,sp){return `📈 ${SPN[sp]} Milestone Watch (${M.asof||''})\n`+list.map(e=>`• ${e.name} (${e.team}): ${plain(e)}${e.next?` · next ${e.next.home?'vs':'@'} ${e.next.opp}`:''}`).join('\n')}
async function openShare(list,sp,title){const per=6,pages=[];for(let i=0;i<list.length;i+=per)pages.push(list.slice(i,i+per));
  const cs=pages.slice(0,10).map((p,i,a)=>drawPage(p,sp,i+1,a.length));
  const o=document.createElement('div');o.className='tpbox';o.innerHTML=`<button type="button" class="tpx" aria-label="Close">×</button><div class="shwrap msshare"><div class="mshead"><b>${esc(title)}</b><span class="mu">${cs.length} photo${cs.length>1?'s':''} · 1080x1350</span></div>
  <div class="row2"><button type="button" class="btn" data-a="saveall" hidden>Save all photos</button><button type="button" class="btn alt" data-a="text">Copy as text for Discord</button></div>
  ${cs.map((c,i)=>`<figure class="msfig"><img class="shimg" alt="Milestones photo ${i+1}" src="${c.toDataURL('image/png')}"><div class="row2"><button type="button" class="btn alt" data-a="copy" data-i="${i}">Copy photo</button><button type="button" class="btn alt" data-a="save" data-i="${i}" hidden>Save</button></div></figure>`).join('')}
  <p class="mu">Copy photo, then paste straight into Discord. If your browser blocks copying, tap Save or press and hold the photo.</p></div>`;
  document.body.appendChild(o);o.querySelector('.tpx').onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};
  let dl=null;try{dl=window.claude&&claude.use?await claude.use('downloads'):null}catch(e){}
  if(dl)o.querySelectorAll('[data-a="save"],[data-a="saveall"]').forEach(b=>b.hidden=false);
  const nm=i=>`${sp}-milestones-${M.asof||'today'}-${i+1}.png`;
  o.addEventListener('click',async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=+b.dataset.i;
    if(a==='copy')copyImg(cs[i],b);else if(a==='save')saveImg(cs[i],nm(i),b,dl);
    else if(a==='saveall'){for(let k=0;k<cs.length;k++){await saveImg(cs[k],nm(k),b,dl)}b.textContent='Saved '+cs.length}
    else if(a==='text'){const t=shareText(list.slice(0,40),sp);try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch(e){const ta=document.createElement('textarea');ta.value=t;ta.className='mstext';b.after(ta);ta.select();b.textContent='Select and copy the text'}}})}
let CUR=[];

/* ---------- contract incentives (NFL) ---------- */
function incCard(e){const nx=e.tiers.find(t=>!t.hit),done=e.tiers.filter(t=>t.hit),one={'catches':'catch','receiving yards':'yard','receiving TDs':'receiving TD','sacks':'sack','scrimmage yards':'yard','kicking points':'point'}[e.stat]||e.stat;
  const r=Math.ceil(e.rem*2)/2,nxg=e.next;
  const sen=e.s==='fgpct'?`At <b>${e.cur}%</b> on field goals (${e.fgm}/${e.fga}). Finishing at <b>90%+</b> pays <b>${esc(e.tiers[0].amt)}</b>`
    :nx?`<b>${fmt(r)} ${r===1?one:e.stat}</b> away from <b>${fmt(nx.at)} ${e.stat}</b>, worth <b>${esc(nx.amt)}</b>`:`Earned every tier: <b>${esc(done[done.length-1].amt)}</b>`;
  const prog=e.s==='fgpct'?Math.min(100,e.cur):nx?Math.min(100,e.cur/nx.at*100):100,hot=nx&&e.pg&&e.rem<=e.pg;
  const tag=!e.active?'Not playing':e.s==='fgpct'?(e.cur>=90?'On track':'Below 90%'):!nx?'All earned':hot?'Could hit it next game':e.g!=null&&e.pace>=nx.at?'On pace':e.g!=null?'~'+Math.ceil(e.g)+' games away':'Not on pace';
  return `<article class="pc msc msinc${hot?' mshot':''}"><div class="msh"><div><div class="nm">${esc(e.name)}</div><div class="mu">${esc(e.team)}${e.pos&&e.pos!=='nan'?' · '+esc(e.pos):''}${nxg?` · next ${nxg.home?'vs':'@'} ${esc(nxg.opp)} · ${esc(nxg.when)}`:''}</div></div><span class="mschip${hot?' on':''}">${tag}</span></div>
  <p class="mss">${sen}</p>
  <div class="msbar" role="img" aria-label="${Math.round(prog)}% of the way"><i style="width:${prog.toFixed(0)}%"></i></div>
  <div class="inctiers">${e.tiers.map(t=>`<span class="${t.hit?'hit':''}">${t.hit?'✓ ':''}${e.s==='fgpct'?'90%':fmt(t.at)} · ${esc(t.amt)}</span>`).join('')}</div>
  <div class="msgrid"><div><span>This season</span><b>${e.s==='fgpct'?e.cur+'%':fmt(e.cur)}</b></div>${e.pg!=null?`<div><span>Last 6 avg</span><b>${e.pg} / g</b></div><div><span>Season pace</span><b class="${nx&&e.pace>=nx.at?'u':'d'}">${fmt(e.pace)}</b></div>`:''}<div><span>Games left</span><b>${e.gl}</b></div>${dvpCell('nfl',e)}</div>
  ${e.x?`<p class="mu">${esc(e.x)}.</p>`:''}<p class="mu incsrc">Source: <a href="${esc(e.src[1])}" target="_blank" rel="noopener">${esc(e.src[0])}</a></p></article>`}
function incView(o){const L=(M.inc||[]);
  o.innerHTML+=`<p class="mu">${L.length} contract incentives from 2026 reporting (Giants, Saints and Bills so far). Progress updates from the box scores every morning. "Season pace" = this season + last-6 average × games left.</p>`+(L.map(incCard).join('')||'<div class="empty">No incentives loaded.</div>')+`<p class="note">Only incentives that have been reported publicly are here; most teams' full lists aren't public. Amounts are as reported. Snap-share, Pro Bowl and All-Pro bonuses aren't tracked.</p>`}
function view(){const o=$('msout');if(!o)return;
  if(!M){try{M=JSON.parse($('msdata').textContent)}catch(e){M={}}}
  const sp=($('sportsel')||{}).value||'nba',L0=(M[sp]||[]);
  if(!L0.length){o.innerHTML=`<div class="empty">No ${SPN[sp]||''} milestones close right now.</div>`;return}
  const stats=[...new Set(L0.map(stat))];
  let L=L0.filter(e=>ST.f==='all'||(ST.f==='season'?e.kind==='season':ST.f==='next'?e.rem<=e.pg:stat(e)===ST.f));
  if(ST.big)L=L.filter(e=>e.rk>=2||e.kind==='season');CUR=L;
  const chips=[['all','All'],['next','Could hit it next game']].concat(sp==='nfl'?[['inc','Contract incentives'],['season','Season chases']]:[]).concat(stats.filter(s=>!/games/.test(s)||s==='games').map(s=>[s,s[0].toUpperCase()+s.slice(1)]));
  if(ST.f==='inc'&&sp==='nfl'){o.innerHTML=`<div class="segs mssegs" role="group" aria-label="Filter milestones">${chips.map(([k,l])=>`<button type="button" class="seg${ST.f===k?' on':''}" data-msf="${esc(k)}" aria-pressed="${ST.f===k}">${esc(l)}</button>`).join('')}</div>`;incView(o);return}
  o.innerHTML=`<div class="segs mssegs" role="group" aria-label="Filter milestones">${chips.map(([k,l])=>`<button type="button" class="seg${ST.f===k?' on':''}" data-msf="${esc(k)}" aria-pressed="${ST.f===k}">${esc(l)}</button>`).join('')}</div>
  <label class="msbig"><input type="checkbox" id="msbig"${ST.big?' checked':''}> Big marks only (1,000s, 10,000s, 100th, 500th...)</label>
  <div class="row2" style="margin:4px 0 8px"><button type="button" class="btn" data-msshare="all">Copy / save all as photos</button></div>
  <p class="mu">${L.length} ${SPN[sp]} milestone${L.length===1?'':'s'} within reach · data through ${esc(M.asof||'')}</p>
  ${L.slice(0,60).map((e,i)=>card(e).replace('</article>',`<div class="row2"><button type="button" class="btn alt" data-msshare="${i}">Share photo</button></div></article>`)).join('')||'<div class="empty">Nothing in this filter right now.</div>'}
  <p class="note">Career totals are regular season only, added up from box scores (NFL since 1999, NBA since 2001-02, NHL since 2010-11; NHL players who started before that are left out). Totals can be off by a few from official league numbers. "Recent avg" is his last ${sp==='nfl'?6:sp==='nba'?10:15} games; games away = what's left divided by that average.</p>`}
document.addEventListener('click',e=>{const s=e.target.closest('[data-msshare]');if(s){const sp=($('sportsel')||{}).value||'nba',k=s.dataset.msshare;if(k==='all')openShare(CUR.slice(0,60),sp,SPN[sp]+' milestones · '+CUR.length);else openShare([CUR[+k]],sp,CUR[+k].name);return}const b=e.target.closest('[data-msf]');if(!b)return;ST.f=b.dataset.msf;view()});
document.addEventListener('change',e=>{if(e.target.id==='msbig'){ST.big=e.target.checked;view()}if(e.target.id==='sportsel'&&location.hash==='#milestones'){ST.f='all';setTimeout(view,0)}});
const run=()=>{if(location.hash==='#milestones')try{view()}catch(e){console.error(e)}};addEventListener('hashchange',run);run();
})();
