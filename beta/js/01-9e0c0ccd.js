(function(){
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const XT=window.XT={};
/* ---- themes ---- */
const THEMES=[["RJ2KLTCH Terminal", "#050B14", "#101C2C", "#0B1422", "#FFFFFF", "#8D9BAD", "#1C2B40", "#FF8A00", "#16E77A", "#08A9FF"], ["Midnight Red", "#0e0e12", "#17171e", "#1e1e27", "#f3f3f6", "#9a9aa8", "#2a2a35", "#ee3a4e", "#2fd57f", "#3b6cf0"], ["Deep Navy", "#0a1226", "#111c36", "#18264a", "#eef3ff", "#8fa3c9", "#223259", "#3b82f6", "#34d399", "#60a5fa"], ["Carbon Orange", "#121212", "#1c1c1c", "#262626", "#f5f5f5", "#a0a0a0", "#333", "#ff7a1a", "#35d07f", "#ffa94d"], ["Emerald Night", "#08140f", "#0f2018", "#153021", "#eafff3", "#85b59d", "#1d3d2c", "#10d97c", "#4ade80", "#2dd4bf"], ["Royal Purple", "#120c1f", "#1c1330", "#271b44", "#f4efff", "#a898cf", "#35265a", "#a855f7", "#34d399", "#c084fc"], ["Graphite Cyan", "#0f1316", "#171e23", "#1f2830", "#eaf6fb", "#8aa4b2", "#2a3640", "#22d3ee", "#2fd57f", "#38bdf8"], ["Crimson Black", "#0b0b0b", "#151515", "#1f1f1f", "#fafafa", "#9d9d9d", "#2b2b2b", "#e11d2e", "#2fd57f", "#ff4d5e"], ["Ocean Teal", "#071a1f", "#0d2830", "#14363f", "#e8fbff", "#7fb3bf", "#1c4650", "#14b8a6", "#4ade80", "#2dd4bf"], ["Gold Luxe", "#100e08", "#1b180e", "#262214", "#fff8e6", "#b5a77c", "#3a331c", "#f5b82e", "#4ade80", "#fbbf24"], ["Slate Blue", "#14171f", "#1c212c", "#262d3b", "#eef1f8", "#94a0b8", "#323b4d", "#6366f1", "#34d399", "#818cf8"], ["Neon Pink", "#100a14", "#1a1022", "#25172f", "#fff0fa", "#b997c7", "#38224a", "#ff2d95", "#2fe38a", "#ff6bb5"], ["Forest Lime", "#0c120a", "#141d10", "#1c2a17", "#f2ffe9", "#92b07f", "#273a1f", "#9be21f", "#a3e635", "#84cc16"], ["Burgundy Wine", "#150a10", "#21111a", "#2e1824", "#fff0f5", "#c29aae", "#442033", "#e0245e", "#34d399", "#fb7185"], ["Steel Gray", "#16181b", "#1f2226", "#2a2e33", "#f0f2f5", "#9aa1ab", "#353a41", "#94a3b8", "#4ade80", "#cbd5e1"], ["Sunset Amber", "#150d08", "#22140c", "#2f1c10", "#fff3ea", "#c4a08a", "#46281a", "#ff6a2b", "#4ade80", "#ffa05c"], ["Arctic Ice", "#0b1318", "#12202a", "#1a2e3b", "#ecf8ff", "#88aabd", "#233d4e", "#7dd3fc", "#6ee7b7", "#38bdf8"], ["Violet Ink", "#0d0a18", "#150f26", "#1e1637", "#f1edff", "#9f93c9", "#2c2250", "#7c5cff", "#34d399", "#a78bfa"], ["Mocha", "#15110e", "#201a15", "#2c241d", "#f7efe8", "#b3a396", "#3d332a", "#d97b4a", "#4ade80", "#e8a07a"], ["Matrix Green", "#050a06", "#0b140d", "#112018", "#e6ffe9", "#6fae7c", "#17301c", "#00e060", "#00e060", "#3bff8a"], ["Blueprint", "#0b1630", "#12234a", "#1a3163", "#eaf1ff", "#8aa3d6", "#274082", "#ffcc33", "#4ade80", "#5aa0ff"], ["Stadium Board", "#0b0b09", "#12130e", "#1a1b14", "#e9e6dc", "#8f8c82", "#2c2c22", "#ffb21d", "#3fd16f", "#6aa8ff"]];
const LIGHT=['Light','#f4f4f7','#ffffff','#f0f0f4','#14141a','#62626e','#dcdce2','#d92338','#12a35f','#2f58d6'];
const ALL=THEMES.concat([LIGHT]);
const TK=['--bg','--card','--card2','--fg','--muted','--line','--red','--g','--blue'];
XT.theme=i=>{const t=ALL[i]||ALL[0],r=document.documentElement;r.setAttribute('data-theme',t===LIGHT?'light':'dark');TK.forEach((k,j)=>r.style.setProperty(k,t[j+1]));r.style.colorScheme=t===LIGHT?'light':'dark';
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t[1]};
const SB=THEMES.findIndex(t=>t[0]==='RJ2KLTCH Terminal');
XT.themeIdx=()=>{try{if(SB>=0&&!localStorage.getItem('skin_v3')){localStorage.setItem('skin_v3','1');localStorage.setItem('theme_idx',String(SB));return SB}const v=parseInt(localStorage.getItem('theme_idx'));return v>=0&&v<ALL.length?v:(SB>=0?SB:0)}catch(e){return SB>=0?SB:0}};
XT.theme(XT.themeIdx());
XT.renderSet=()=>{const cur=XT.themeIdx();$('setout').innerHTML=`<div class="thgrid">${ALL.map((t,i)=>`<button type="button" class="thb${i===cur?' on':''}" data-th="${i}" aria-pressed="${i===cur}" style="background:${t[1]};border-color:${i===cur?t[7]:t[6]};color:${t[4]}"><span class="thp"><i style="background:${t[2]};border:1px solid ${t[6]}"></i><i style="background:${t[7]}"></i><i style="background:${t[8]}"></i><i style="background:${t[9]}"></i></span><b>${i+1}. ${t[0]}</b>${i===cur?'<em style="color:'+t[7]+'">Selected</em>':''}</button>`).join('')}</div>`;
  $('setout').querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{const i=+b.dataset.th;try{localStorage.setItem('theme_idx',i)}catch(e){}XT.theme(i);XT.renderSet()})};
/* ---- backtest badge ---- */
XT.bt=(v,line,lean)=>{const n=v.length;if(n<4)return'';const hits=v.filter(x=>lean==='Over'?x>line:x<line).length,p=Math.round(hits/n*100),c=p>=60?'g':p>=40?'y':'r';
  return`<div class="btb ${c}"><b>Backtest</b> ${lean} ${line} hit <b>${hits} of ${n}</b> games (${p}%)</div>`};
/* ---- alerts ---- */
const mm=s=>{const[a,b]=s.split('-');return (+a<8?12+ +a:+a)*100+ +b};
const _miss={};
function missNBA(t){if(_miss['n'+t])return _miss['n'+t];const D=window.NBAD,ps=D.players.filter(p=>p.t===t&&p.logs.length);if(!ps.length)return _miss['n'+t]={last:null,out:[]};
  const last=ps.map(p=>p.logs[p.logs.length-1][11]).reduce((a,b)=>mm(a)>=mm(b)?a:b);
  const out=ps.filter(p=>p.mp>=20&&mm(p.logs[p.logs.length-1][11])<mm(last)).sort((a,b)=>b.mp-a.mp);return _miss['n'+t]={last,out}}
function missNFL(t){if(_miss['f'+t])return _miss['f'+t];const ND=window.NFLH.ND,ps=ND.players.filter(p=>p.t===t&&p.logs.length);if(!ps.length)return _miss['f'+t]={last:null,out:[]};
  const last=Math.max(...ps.map(p=>p.logs[p.logs.length-1][0]));
  const rel=p=>{const L=p.logs,a=k=>avg(L.map(l=>l[k]));return a(13)>=4||a(9)>=8||a(6)>=15};
  const out=ps.filter(p=>p.logs[p.logs.length-1][0]<last&&rel(p)).sort((a,b)=>avg(b.logs.map(l=>l[13]+l[9]+l[6]/3))-avg(a.logs.map(l=>l[13]+l[9]+l[6]/3)));return _miss['f'+t]={last,out}}
const _mh={};
function missNHL(t){if(_mh[t])return _mh[t];const H=window.NHLH.HD,ps=H.players.filter(p=>p.t===t&&p.logs.length);if(!ps.length)return _mh[t]={last:null,out:[]};const last=ps.map(p=>p.logs[p.logs.length-1][0]).reduce((a,b)=>mm(a)>=mm(b)?a:b);
  return _mh[t]={last,out:ps.filter(p=>p.toi>=15&&mm(p.logs[p.logs.length-1][0])<mm(last)).sort((a,b)=>b.toi-a.toi)}}

/* ---- injury report block (official for NFL, inferred from box scores for NBA/NHL) ---- */
let _INJ=null;const injD=()=>{if(_INJ)return _INJ;try{_INJ=JSON.parse(document.getElementById('injdata').textContent)}catch(x){_INJ={wk:0,teams:{}}}return _INJ};
const SEV={Out:0,Doubtful:1,Questionable:2,'':3};
XT.injStatus=(t,name)=>{const r=(injD().teams[t]||[]).find(x=>x[0]===name);return r?r[2]||(r[4]==='DNP'?'DNP':''):''};
let NEWS=null;XT.news=()=>{if(NEWS)return NEWS;try{NEWS=JSON.parse(document.getElementById('newsdata').textContent)||{}}catch(_){NEWS={}}return NEWS};
const nmK=n=>String(n||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z ]/g,' ').trim().split(/\s+/);
const sameP=(a,b)=>{const x=nmK(a),y=nmK(b);return x.length&&y.length&&x[x.length-1]===y[y.length-1]&&x[0][0]===y[0][0]};
/* ESPN injury report rows for a team ([name,pos,status,comment,date]) and one player's status */
XT.injList=(sp,t)=>((XT.news().inj||{})[sp]||{})[t]||[];
XT.injOf=(sp,t,name)=>XT.injList(sp,t).find(r=>sameP(r[0],name))||null;
const espnBlock=(sp,P,opp)=>{const N=XT.news(),cl=s=>/out|suspen/i.test(s)?'r':/doubt/i.test(s)?'o':'y',row=(r,me)=>`<div class="inj"><span class="oc ${cl(r[2])}">${esc(r[2])}</span><b>${esc(r[0])}${me?' (this player)':''}</b> <small>${esc(r[1])}${r[3]?' · '+esc(r[3]):''}${r[4]?' · '+esc(r[4].slice(5).replace('-','/')):''}</small></div>`,
  ord=L=>L.slice().sort((a,b)=>(/out/i.test(a[2])?0:/doubt/i.test(a[2])?1:2)-(/out/i.test(b[2])?0:/doubt/i.test(b[2])?1:2)||String(b[4]).localeCompare(String(a[4]))),
  me=XT.injOf(sp,P.t,P.n),A=ord(XT.injList(sp,P.t)),B=opp?ord(XT.injList(sp,opp)):[];
  return`${me?`<div class="alrt"><b>${esc(P.n)} is on the injury report: ${esc(me[2])}</b><p>${esc(me[3])}</p></div>`:''}<h5>Injury report <small class="mu">ESPN · updated with each odds check</small></h5><div class="pc"><div class="mu" style="margin-bottom:4px"><b>${esc(P.t)}</b></div>${A.slice(0,10).map(r=>row(r,sameP(r[0],P.n))).join('')||'<div class="mu">Nobody listed.</div>'}
   ${opp?`<div class="mu" style="margin:10px 0 4px"><b>${esc(opp)}</b></div>${B.slice(0,10).map(r=>row(r,false)).join('')||'<div class="mu">Nobody listed.</div>'}`:''}<div class="mu" style="margin-top:8px">Statuses change up to game time.</div></div>`};
XT.injBlock=(sp,P,opp)=>{if(sp!=='nfl'&&(XT.news().inj||{})[sp])return espnBlock(sp,P,opp);if(sp!=='nfl')return '';const t=P.t;let rows='',sub='',note='';
  if(sp==='nfl'){const I=injD(),L=(I.teams[t]||[]).slice(),ND=window.NFLH.ND,vol=n=>{const p=ND.players.find(q=>q.t===t&&q.n===n);return p?1:0};
    L.sort((a,b)=>(SEV[a[2]]??3)-(SEV[b[2]]??3)||vol(b[0])-vol(a[0]));sub=`Official report · Week ${I.wk}`;
    rows=L.slice(0,12).map(r=>{const c=r[2]==='Out'?'r':r[2]==='Doubtful'?'o':r[2]==='Questionable'?'y':'y';return`<div class="inj"><span class="oc ${c}">${esc(r[2]||('Practice: '+r[4]))}</span><b>${esc(r[0])}${r[0]===P.n?' (this player)':''}</b> <small>${esc(r[1])}${r[3]?' · '+esc(r[3]):''}${r[2]&&r[4]?' · '+esc(r[4]):''}</small></div>`}).join('');
    note='From the NFL injury report (nflverse). Status can change before kickoff.'}
  else{const m=sp==='nba'?missNBA(t):missNHL(t),out=m.out.slice(0,8);sub=`Missed ${t}'s last game${m.last?' ('+m.last+')':''}`;
    rows=out.map(x=>`<div class="inj"><span class="oc r">Missed last game</span><b>${esc(x.n)}${x.n===P.n?' (this player)':''}</b> <small>${x.pos||''}${sp==='nba'?' · '+x.mp+' min/g':' · '+Math.round(x.toi)+' min TOI'}</small></div>`).join('');
    note='Inferred from box scores (who played last game), not an official injury report. Check the team report before betting.'}
  return`<h5>Injury report · ${esc(t)} <small class="mu">${sub}</small></h5><div class="pc">${rows||'<div class="mu">No one reported out for '+esc(t)+'.</div>'}<div class="mu" style="margin-top:8px">${note}</div></div>`};
XT.miniBars=(vals,line,side)=>{const v=vals.slice(-10);if(!v.length)return '';const W=360,H=150,pl=8,pr=8,pt=20,pb=18,cw=W-pl-pr,n=v.length+1,slot=cw/n,bw=Math.min(slot*.7,30),mx=Math.max(line*1.2,...v.map(x=>x*1.15),1),y=t=>pt+(H-pt-pb)*(1-t/mx),yl=y(line),base=H-pb,hit=x=>side==='Under'?x<line:x>line;
  let g=`<line x1="${pl}" x2="${W-pr}" y1="${base}" y2="${base}" stroke="var(--line)"/>`;
  v.forEach((x,i)=>{const cx=pl+slot*i+slot/2,h=Math.max(base-y(x),x>0?3:0),c=hit(x)?'#22dd91':'#f05a45';g+=`<rect x="${(cx-bw/2).toFixed(1)}" y="${(base-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${c}"/><text x="${cx.toFixed(1)}" y="${(base-h-4).toFixed(1)}" text-anchor="middle" style="fill:${c};font-size:10px;font-weight:800">${Number.isInteger(x)?x:x.toFixed(1)}</text>`});
  const tx=pl+slot*v.length+slot/2;g+=`<rect x="${(tx-bw/2).toFixed(1)}" y="${(y(line*.9)).toFixed(1)}" width="${bw.toFixed(1)}" height="${(base-y(line*.9)).toFixed(1)}" rx="4" fill="none" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${tx.toFixed(1)}" y="${(y(line*.9)+14).toFixed(1)}" text-anchor="middle" style="fill:var(--muted);font-size:11px;font-weight:800">?</text>`;
  g+=`<line x1="${pl}" x2="${W-pr}" y1="${yl}" y2="${yl}" stroke="#d9d9e0" stroke-opacity=".85" stroke-width="1.6" stroke-dasharray="7 5"/><text x="${W-pr}" y="${yl-4}" text-anchor="end" style="fill:var(--fg);font-size:11px;font-weight:800">${side} ${line}</text><text x="${pl}" y="${H-3}" style="fill:var(--muted);font-size:9px;font-weight:700">oldest</text><text x="${tx.toFixed(1)}" y="${H-3}" text-anchor="middle" style="fill:var(--muted);font-size:9px;font-weight:700">next</text>`;
  return `<div class="mbars"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Last games against the line">${g}</svg></div>`};
XT.alerts=(sp,P)=>{const a=[];
  if(sp==='nhl'){const m=missNHL(P.t);const o=m.out.filter(x=>x.n!==P.n).slice(0,3);if(o.length)a.push(`Missing from ${P.t}'s last game (${m.last}): <b>${o.map(x=>esc(x.n)).join(', ')}</b>. Check the lineup, since ice time and power-play chances can shift.`);return a.length?`<div class="alrt"><b>Alerts</b>${a.map(x=>`<p>${x}</p>`).join('')}<small>Inferred from box scores, not an official injury report.</small></div>`:''}
  if(sp==='nba'){const m=missNBA(P.t);const o=m.out.filter(x=>x.n!==P.n).slice(0,3);if(o.length)a.push(`Missing from ${P.t}'s last game (${m.last}): <b>${o.map(x=>esc(x.n)).join(', ')}</b>. Check if they are out again, since usage and minutes can shift.`);
    if(P.mp5!=null&&Math.abs(P.mp5-P.mp)>=3)a.push(`Minutes ${P.mp5>P.mp?'up':'down'}: ${P.mp5} over the last 5 vs ${P.mp} on the season.`)}
  else{const m=missNFL(P.t);const o=m.out.filter(x=>x.n!==P.n).slice(0,3);if(o.length)a.push(`Missing from ${P.t}'s last game (Wk ${m.last}): <b>${o.map(x=>esc(x.n)+' ('+x.pos+')').join(', ')}</b>. Check the injury report, since targets and carries can shift.`);
    const L=P.logs;if(L.length&&L[L.length-1][0]<m.last)a.push(`${esc(P.n)} did not play ${P.t}'s last game (Wk ${m.last}). Confirm he is healthy.`)}
  return a.length?`<div class="alrt"><b>Alerts</b>${a.map(x=>`<p>${x}</p>`).join('')}<small>Inferred from box scores, not an official injury report.</small></div>`:''};
XT.spl='all';
XT.splitOf=(L,opp,io,ih)=>XT.spl==='home'?L.filter(l=>l[ih]):XT.spl==='away'?L.filter(l=>!l[ih]):XT.spl==='h2h'?L.filter(l=>l[io]===opp):L;
XT.splitBar=(L,opp,io,ih,id)=>{const c={all:L.length,home:L.filter(l=>l[ih]).length,away:L.filter(l=>!l[ih]).length,h2h:L.filter(l=>l[io]===opp).length};
  return`<div class="segs" id="${id}" style="margin:6px 4px 4px" role="group" aria-label="Player splits">${[['all','All games'],['home','Home only'],['away','Away only'],['h2h','H2H vs '+opp]].map(([k,l])=>`<button class="seg${XT.spl===k?' on':''}" type="button" data-sp="${k}" aria-pressed="${XT.spl===k}">${l} <small>${c[k]}</small></button>`).join('')}</div>`};
/* ---- prop of the day ---- */
const gcl=g=>g[0]==='A'?'g':g[0]==='B'?'l':g[0]==='C'?'y':g[0]==='D'?'o':'r';
XT.scan=sp=>{const F=window.NFLH,NH=window.NBAH,cands=[];
  if(sp==='nba'){const D=window.NBAD;['pts','reb','ast','tpm','pra'].forEach(m=>D.players.filter(P=>P.mp>=22).forEach(P=>{const line=NH.lineOf(P,m),v=NH.logsOf(P,m,40).map(x=>x.v);if(v.length<6||avg(v)<({tpm:1.5,reb:2.5,ast:2.5,pts:8,pra:12}[m]||2.5)||line<1.5)return;const pr=NH.projOf(P,m),sd=Math.max(1,Math.sqrt(avg(v.map(x=>(x-avg(v))**2))));cands.push({sp,P,m,id:P.t+'|'+P.n,line,pr,z:Math.abs(pr-line)/sd,v,lean:pr>=line?'Over':'Under',sc:NH.mscore(P,m),lab:NH.SHORT[m]||m})}))}
  else if(sp==='nhl'){const H=window.NHLH;H.MK.forEach(k=>{const m=H.M[k];H.HD.players.filter(P=>H.avg(H.vals(P,m))>=H.PMIN[k]).forEach(P=>{const v=H.vals(P,m);if(v.length<8)return;const line=H.lineOf(P,m),pr=H.proj(P,m),sd=Math.max(.6,Math.sqrt(avg(v.map(x=>(x-avg(v))**2))));cands.push({sp,P,m:k,id:P.t+'|'+P.n,line,pr,z:Math.abs(pr-line)/sd,v,lean:pr>=line?'Over':'Under',sc:H.oppRank(P,m),lab:m.l})})})}
  else{F.MK.filter(k=>!F.M[k].td).forEach(k=>{const m=F.M[k];F.ND.players.filter(P=>m.pos.includes(P.pos)&&avg(F.vals(P,m))>=(m.st>=2?5:.9)).forEach(P=>{const v=F.vals(P,m);if(v.length<5)return;const line=F.lineOf(P,m),pr=F.proj(P,m),sd=Math.max(1,Math.sqrt(avg(v.map(x=>(x-avg(v))**2))));cands.push({sp,P,m:k,id:P.t+'|'+P.n,line,pr,z:Math.abs(pr-line)/sd,v,lean:pr>=line?'Over':'Under',sc:F.oppRank(P,m),lab:m.l})})})}
  return cands.sort((a,b)=>b.z-a.z)};
XT.pod=sp=>{const F=window.NFLH,top=XT.scan(sp).slice(0,16);
  top.forEach(c=>{const leg={k:'x',sp:c.sp,id:c.id,m:c.m,line:c.line,side:c.lean,odds:-110},info=F.legInfo(leg);c.p=F.legProb(leg,info,1500);const l10=c.v.slice(-10),h=l10.filter(x=>c.lean==='Over'?x>c.line:x<c.line).length;c.h=h;c.n=l10.length;
    const fit=c.lean==='Over'?c.sc/32:1-c.sc/32;c.fit=fit;c.score=Math.round(100*(.6*clamp((c.p-.4)/.4,0,1)+.25*(c.n?h/c.n:0)+.15*clamp(fit,0,1)));c.info=info});
  const live=top.sort((a,b)=>b.score-a.score).slice(0,5);
  /* locked picks: the 11:58 PM run fixes each sport's Prop of the Day and Tonight's 3 for the whole day */
  try{const H=JSON.parse(document.getElementById('pickhist').textContent),et=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}),
    ds=[...new Set(H.filter(x=>x.sp===sp&&x.d>=et).map(x=>x.d))].sort(),d=ds[0];
    if(d){const E=H.filter(x=>x.sp===sp&&x.d===d),pe=E.find(x=>x.kind==='pod'),te=E.filter(x=>x.kind==='three').sort((a,b)=>a.rank-b.rank),all=XT.scan(sp);
      const mk=e=>{let c=live.concat(top).find(c=>c.P.n===e.name&&c.m===e.m&&c.P.t===e.team)||all.find(c=>c.P.n===e.name&&c.m===e.m&&c.P.t===e.team);if(!c)return null;c=Object.assign({},c);
        c.line=e.line;c.lean=e.side;const leg={k:'x',sp:c.sp,id:c.id,m:c.m,line:c.line,side:c.lean,odds:-110};c.info=F.legInfo(leg);c.p=e.p!=null?e.p:F.legProb(leg,c.info,1500);
        const l10=c.v.slice(-10),h=l10.filter(x=>c.lean==='Over'?x>c.line:x<c.line).length;c.h=h;c.n=l10.length;c.fit=c.lean==='Over'?c.sc/32:1-c.sc/32;c.score=e.score!=null?e.score:Math.round(100*(.6*clamp((c.p-.4)/.4,0,1)+.25*(c.n?h/c.n:0)+.15*clamp(c.fit,0,1)));c.locked=d;return c};
      const ls=[];if(pe){const c=mk(pe);if(c)ls.push(c)}te.forEach(e=>{const c=mk(e);if(c&&!ls.some(z=>z.id===c.id))ls.push(c)});
      if(ls.length){const ids=new Set(ls.map(c=>c.id));return ls.concat(live.filter(c=>!ids.has(c.id))).slice(0,5)}}}catch(e){}
  return live};
function podWhy(c){const F=window.NFLH,opp=c.info.opp;
  const b=[`Model projection <b>${c.pr.toFixed(1)}</b> vs a line of <b>${c.line}</b> (${c.lean}).`,`Simulator chance: <b>${(c.p*100).toFixed(0)}%</b> over 1,500 sims.`,`Last ${c.n} games: ${c.lean} hit <b>${c.h} of ${c.n}</b>.`];
  const g=c.sp==='nba'?window.NBAH.grade(c.sc):c.sp==='nhl'?window.NHLH.grade(c.sc):F.grade(c.sc);b.push(`Matchup vs ${opp}: <span class="gr ${gcl(g)}">${g}</span>${c.lean==='Under'?' (a low grade helps the under)':''}.`);return b}
XT.podHit=sp=>{try{const H=JSON.parse(document.getElementById('pickhist').textContent),n=Date.now()-1*864e5,cut=new Date(n).toISOString().slice(0,10);
  const LL=H.filter(x=>x.kind==='pod'&&x.res==='W'&&x.d>=cut).sort((a,b)=>a.d<b.d?1:-1);if(!LL.length)return'';
  return LL.map(L=>`<article class="pod first podhit"><div class="podh"><span class="pbadge">PROP OF THE DAY · ${esc(L.d.slice(5))}</span><span class="podck"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#22c55e"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg> HIT</span></div>
  <div class="podw"><div><div class="nm">${esc(L.name)}</div><div class="mu">${L.team} ${L.home?'vs':'@'} ${L.opp}</div></div></div>
  <div class="podp"><b class="${L.side==='Over'?'ov':'un'}">${L.side} ${L.line}</b> ${esc(L.lab)} ${L.act!=null?' · Final: <b>'+L.act+'</b>':''}</div></article>`).join('')}catch(e){return''}};
function podCard(c,rank){const F=window.NFLH,NH=window.NBAH,P=c.P,i=c.info,leg=c.lean;
  return`<article class="pod ${rank===0?'first':''}"><div class="podh"><span class="pbadge">${rank===0?'PROP OF THE DAY':'#'+(rank+1)}</span><span class="podsc"><b>${c.score}</b>/100</span></div>
  <div class="podw"><span class="av" style="${XT.av(c.sp,P)}">${NH.initials(P.n)}</span><div><div class="nm">${esc(P.n)}</div><div class="mu">${P.t} ${i.home?'vs':'@'} ${i.opp} · ${P.pos}</div></div>${NH.starBtn(c.sp,c.id,c.m)}</div>
  <div class="podp"><b class="${c.lean==='Over'?'ov':'un'}">${c.lean} ${c.line}</b> ${esc(c.lab)}</div>
  ${(()=>{const n=Math.round(c.sc),N=c.sp==='nba'?30:32,k=n>=Math.round(N*.65)?'g':n<=Math.round(N*.35)?'r':'y';return isNaN(n)?'':`<div class="mu"><span class="oc ${k}">D #${n}</span> ${i.opp} defense vs this stat · ${k==='g'?'soft':k==='r'?'tough':'average'} (1 = toughest)</div>`})()}
  ${rank===0?`<ul class="why">${podWhy(c).map(x=>`<li>${x}</li>`).join('')}</ul>`:`<div class="mu">Sim ${(c.p*100).toFixed(0)}% · last ${c.n}: ${c.h} of ${c.n} · proj ${c.pr.toFixed(1)}</div>`}
  ${XT.bk(c.sp,P.n,c.m,c.line,c.lean)}${XT.miniBars(c.v,c.line,c.lean)}${XT.bt(c.v,c.line,c.lean)}${XT.alerts(c.sp,P)}${rank===0?takeHTML():''}
  <div class="row2"><button class="btn alt" type="button" data-podopen="${rank}">Graph &amp; simulate</button><button class="btn alt" type="button" data-podshare="${rank}">Share this play</button>${askBtn}</div><div class="podimg" data-pi="${rank}"></div></article>`}
let RJ={};try{RJ=JSON.parse(document.getElementById('rjdata').textContent)}catch(e){}
const takeHTML=()=>RJ.take?`<div class="rjtake"><b>RJ's take</b><p>${esc(RJ.take)}</p></div>`:'';
const askBtn=`<a class="btn alt" href="https://dubclub.win/af/afl-bgmtj/" target="_blank" rel="noopener">Ask RJ about this play</a>`;
XT.av=(sp,P)=>sp==='nba'?window.NBAH.avs(P):sp==='nhl'?window.NHLH.avs(P.t):window.NFLH.avs(P.t);
XT.poster=(title,sub,rows,notes,tiles)=>{const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),F='Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  const bg=x.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#0d0f14');bg.addColorStop(1,'#1a0d12');x.fillStyle=bg;x.fillRect(0,0,1080,1350);
  const gl=x.createRadialGradient(900,150,0,900,150,520);gl.addColorStop(0,'rgba(225,29,72,.35)');gl.addColorStop(1,'rgba(225,29,72,0)');x.fillStyle=gl;x.fillRect(0,0,1080,1350);
  x.fillStyle='#fff';x.font='800 40px '+F;x.fillText('RJ2KL7TCH',64,98);x.fillStyle='#e11d48';x.font='700 26px '+F;x.fillText('RJ2KLTCH SPORTS RESEARCH',64,138);
  x.fillStyle='#fff';let fs=92;x.font='900 '+fs+'px '+F;while(x.measureText(title).width>950&&fs>40){fs-=4;x.font='900 '+fs+'px '+F}x.fillText(title,64,262);
  x.fillStyle='#9aa0ad';x.font='600 32px '+F;x.fillText(sub,64,318);
  const rh=Math.min(170,Math.floor(760/Math.max(rows.length,1)));let y=370;
  rows.forEach(r=>{x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.roundRect(64,y,952,rh-14,24);x.fill();
    x.fillStyle=r.tile||'#444';x.beginPath();x.roundRect(88,y+(rh-14)/2-40,80,80,18);x.fill();x.fillStyle='#fff';x.font='900 30px '+F;x.textAlign='center';x.fillText(r.ini||'',128,y+(rh-14)/2+11);x.textAlign='left';
    x.fillStyle='#fff';x.font='800 40px '+F;let nm=r.name;while(x.measureText(nm).width>520&&nm.length>6)nm=nm.slice(0,-1);x.fillText(nm,190,y+(rh-14)/2-6);
    x.fillStyle=r.col||'#e11d48';x.font='800 32px '+F;x.fillText(r.play,190,y+(rh-14)/2+34);
    x.fillStyle='#9aa0ad';x.font='600 24px '+F;let sb=r.sub||'';x.fillText(sb,190,y+(rh-14)/2+66);
    x.fillStyle=r.col||'#e11d48';x.font='900 52px '+F;x.textAlign='right';x.fillText(r.big,990,y+(rh-14)/2+16);x.textAlign='left';y+=rh});
  (notes||[]).forEach((t,i)=>{x.fillStyle='#e8e8ee';x.font='600 30px '+F;x.fillText(t,64,y+40+i*46)});
  if(tiles&&tiles.length){const ty=y+(notes?notes.length*46:0)+80;tiles.slice(0,4).forEach((t,i)=>{const tx=64+(i%2)*484,tyy=ty+Math.floor(i/2)*250;x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.roundRect(tx,tyy,468,226,28);x.fill();x.fillStyle='#9aa0ad';x.font='700 28px '+F;x.fillText(t[0].toUpperCase(),tx+30,tyy+60);x.fillStyle=t[2]||'#fff';x.font='900 96px '+F;x.fillText(t[1],tx+30,tyy+166)})}
  x.fillStyle='#9aa0ad';x.font='600 26px '+F;x.fillText('Chances from a player-game simulator. Research only, not betting advice. 21+',64,1292);return c.toDataURL('image/png')};

/* image viewer with a Save button (downloads capability when the viewer has it; press and hold otherwise) */
XT.saveBar=(u,name)=>{const d=document.createElement('div');d.className='savebar';d.innerHTML='<button type="button" class="btn svb" hidden>Save image</button><span class="mu svh">Press and hold the image to save it or share it. 1080x1350, ready for Instagram.</span>';
  const btn=d.querySelector('.svb');
  try{window.claude&&claude.use&&claude.use('downloads').then(dl=>{if(!dl)return;btn.hidden=false;d.querySelector('.svh').textContent='Tap Save, or press and hold the image. 1080x1350, ready for Instagram.';
    btn.onclick=async()=>{try{const b=await (await fetch(u)).blob();await dl.save({filename:name,data:b});btn.textContent='Saved'}catch(e){if(!e||e.code!=='declined')btn.textContent='Press and hold the image instead'}}}).catch(()=>{})}catch(e){}
  return d};
XT.imgModal=(u,name)=>{const o=document.createElement('div');o.className='tpbox';o.innerHTML='<button type="button" class="tpx" aria-label="Close">×</button><div class="shwrap"><img class="shimg" alt="Share card"></div>';o.querySelector('img').src=u;o.querySelector('.shwrap').appendChild(XT.saveBar(u,name));
  o.querySelector('.tpx').onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o)};
XT.sharePod=(c,box)=>{try{const w=window.NBAH,sp=c.sp,tile=(/background:linear-gradient\(135deg,(#[0-9a-fA-F]{3,6})/.exec(XT.av(sp,c.P))||[])[1]||'#444';
  const u=XT.poster('PROP OF THE DAY',(sp==='nba'?'NBA':sp==='nfl'?'NFL':'NHL')+' · scored out of 100',[{name:c.P.n,ini:w.initials(c.P.n),tile,play:c.lean+' '+c.line+' '+c.lab,sub:c.P.t+' '+(c.info.home?'vs':'@')+' '+c.info.opp,big:c.score+'/100',col:c.lean==='Over'?'#16a34a':'#e11d48'}],
    ['Sim chance '+(c.p*100).toFixed(0)+'% · last '+c.n+': '+c.h+' of '+c.n,'Model projection '+c.pr.toFixed(1)+' vs line '+c.line]);
  box.innerHTML='<img class="shimg" alt="Share card" src="'+u+'">';box.appendChild(XT.saveBar(u,'prop-of-the-day.png'))}catch(e){box.textContent='Could not draw the card: '+e.message}};
let POD=[];
XT.renderPod=()=>{const sp=document.getElementById('sportsel').value||'nba';const box=$('podout');if((sp==='wnba'||sp==='mlb')){box.innerHTML='<div class="empty">This sport is in its off-season. Prop of the Day returns when the 2027 season starts.</div>';$('podsub').textContent='Off-season';return}box.innerHTML='<div class="empty">Scanning every prop…</div>';
  setTimeout(()=>{try{POD=XT.pod(sp);$('podsub').textContent=({nba:'NBA',nfl:'NFL',nhl:'NHL'}[sp])+' · scanned every player and market, simulated the 16 biggest edges';
    const hit=XT.podHit(sp);box.innerHTML=hit||(POD.length?POD.map((c,i)=>podCard(c,i)).join(''):'<div class="empty">No props to score yet.</div>');
    box.querySelectorAll('[data-podshare]').forEach(b=>b.onclick=()=>{const c=POD[+b.dataset.podshare];XT.sharePod(c,box.querySelector('[data-pi="'+b.dataset.podshare+'"]'))});
    box.querySelectorAll('[data-podopen]').forEach(b=>b.onclick=()=>{const c=POD[+b.dataset.podopen];window.PAR.ret=false;window.NFLH.openLeg({sp:c.sp,id:c.id,m:c.m})})}catch(e){box.innerHTML='<div class="empty">Could not score props: '+esc(e.message)+'</div>'}},30)};
XT.homePod=()=>{return; /* Prop of the Day removed from the site (RJ, Nov 23) */const sp=document.getElementById('sportsel').value;const box=$({nba:'podhome',nfl:'podhomeN',nhl:'podhomeH'}[sp]||'x');if(!box||box.dataset.done===sp)return;
  setTimeout(()=>{try{const c=XT.pod(sp)[0];if(!c)return;box.dataset.done=sp;{const h=XT.podHit(sp);box.innerHTML=`<h2>Prop of the day</h2>`+(h||podCard(c,0).replace('<div class="row2"><button class="btn alt" type="button" data-podopen="0">Graph &amp; simulate</button></div>','<div class="row2"><button class="btn" type="button" data-go="pod">See top 5</button>'+askBtn+'</div>'))}}catch(e){}},60)};
/* ---- record ---- */
XT.renderRec=()=>{let R;try{R=JSON.parse($('recdata').textContent)}catch(e){R={unit:10,plays:[]}}const U=R.unit||10,P=R.plays||[];
  let w=0,l=0,p=0,prof=0;const cum=[];P.forEach(x=>{if(x.res==='W'){w++;prof+=U*(x.odds>0?x.odds/100:100/-x.odds)}else if(x.res==='L'){l++;prof-=U}else if(x.res==='P')p++;cum.push(prof)});
  const n=w+l,rate=n?Math.round(w/n*100):0,roi=n?prof/(n*U)*100:0,u=prof/U;
  let svg='';if(cum.length>=2){const W=340,H=120,mx=Math.max(...cum,1),mn=Math.min(...cum,-1),y=v=>10+(mx-v)/(mx-mn)*(H-20),x=i=>8+i/(cum.length-1)*(W-16);svg=`<svg viewBox="0 0 ${W} ${H}" class="reccht" role="img" aria-label="Cumulative profit"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/><polyline fill="none" stroke="var(--red)" stroke-width="2.5" points="${cum.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/></svg>`}
  const fm=v=>(v>=0?'+':'-')+'$'+Math.abs(v).toFixed(2);
  $('recout').innerHTML=`<div class="stat3 rec4"><div><span>Record</span><b>${w}-${l}${p?'-'+p:''}</b></div><div><span>Win rate</span><b>${n?rate+'%':'–'}</b></div><div><span>Units</span><b class="${u>=0?'u':'d'}">${u>=0?'+':''}${u.toFixed(2)}</b></div></div>
  <div class="stat3 rec4"><div><span>Profit ($${U}/play)</span><b class="${prof>=0?'u':'d'}">${fm(prof)}</b></div><div><span>ROI</span><b>${n?roi.toFixed(0)+'%':'–'}</b></div><div><span>Plays</span><b>${P.length}</b></div></div>${svg}
  ${P.length?`<div class="tw"><table><thead><tr><th>Date</th><th>Play</th><th>Odds</th><th>Result</th></tr></thead><tbody>${P.slice().reverse().map(x=>`<tr><td>${esc(x.d||'')}</td><td class="pl"><b>${esc(x.play)}</b><span>${esc(x.sport||'')}</span></td><td>${x.odds>0?'+'+x.odds:x.odds}</td><td><span class="gr ${x.res==='W'?'g':x.res==='L'?'r':'y'}">${x.res}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">The record starts clean. Every play I post gets added here with its result, win or lose, at one unit ($'+U+') each.</div>'}`};
addEventListener('hashchange',()=>{const h=location.hash;if(h==='#pod')XT.renderPod();if(h==='#record')XT.renderRec();if(h==='#settings')XT.renderSet()});
XT.init=()=>{['rjnote','rjnoteN'].forEach(i=>{const e=$(i);if(!e)return;if(RJ.note)e.querySelector('p').textContent=RJ.note;else e.hidden=true});XT.renderRec();XT.renderSet();XT.homePod();if(location.hash==='#pod')location.hash='#home';addEventListener('hashchange',()=>{if(location.hash==='#home'||location.hash==='#nhome')XT.homePod()});
  document.getElementById('sportsel').addEventListener('change',()=>setTimeout(XT.homePod,100))};
})();
