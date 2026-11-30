/* Zone charts: NFL passing / receiving, NBA shot chart / assist chart */
(function(){
const $=id=>document.getElementById(id);
let Z=null;try{Z=JSON.parse($('zonedata').textContent)}catch(e){}
if(!Z)return;
const GC='#2f9e66',AC='#7a5f1c',RC='#b8391f',GT='#5fe3a0',AT='#f4b73e',RT='#ff7352';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* rank: high = soft. returns 0 tough, 1 neutral, 2 soft */
const band=(rk,n)=>rk>2*n/3?2:rk<=n/3?0:1;
const FILL=[RC,AC,GC],TXT=[RT,AT,GT],BN=['tough','neutral','weak'];
const pct=v=>Math.round(v*100);
const num=v=>v===0?'0':v>=10?String(Math.round(v)):(Math.round(v*10)/10).toString();
const defs='<defs><pattern id="zh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(0,0,0,.55)"/><rect width="2.6" height="6" fill="rgba(255,255,255,.22)"/></pattern><linearGradient id="ztop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>';
function bubble(cx,cy,r,label,b,o){ /* o: {low,ring,empty} */
  if(o.empty)return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(0,0,0,.35)" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-dasharray="2 3"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">n/a</text>`;
  const fill=o.low?'url(#zh)':'rgba(8,8,8,.74)';
  return ''+
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${o.low?'#fff':'rgba(255,255,255,.12)'}" stroke-width="${o.low?1.5:1}"${o.low?' stroke-dasharray="2 3"':''}/>`+
  `<text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="${r>=17?15:12.5}" font-weight="800" fill="${o.low?'#fff':TXT[b]}" paint-order="stroke" stroke="rgba(0,0,0,.45)" stroke-width="${o.low?3:0}">${label}</text>`;
}
function head(big,txt,col){return `<div class="zhd"><b style="color:${col}">${big}</b><span>${txt}</span></div>`}
function legend(sizeTxt){return `<div class="zleg"><span><i style="background:${GC}"></i>Weak defense</span><span><i style="background:${AC}"></i>Neutral</span><span><i style="background:${RC}"></i>Tough</span><em>${sizeTxt}</em></div>`}
function favCol(f){return f>=.5?GT:f>=.3?AT:RT}

/* ------------------------------ NFL ------------------------------ */
const DEP=['20+ yds','10-19 yds','0-9 yds','Behind the line'],LOC=['Left','Middle','Right'];
const NS={kind:'',z:-1},WIN={w:'a'};
const WL=[['a','Season'],['l10','L10'],['l5','L5']];
const wchips=()=>`<div class="segs" data-zg="w">${WL.map(([v,t])=>`<button class="seg${v===WIN.w?' on':''}" type="button" data-v="${v}" aria-pressed="${v===WIN.w}">${t}</button>`).join('')}</div>`;
function nflHTML(P,opp,kind){
  const srcA=kind==='pass'?Z.nfl.pass[P.n]:Z.nfl.rec[P.n],df=Z.nfl.def[opp],src=srcA&&srcA[WIN.w];
  if(!srcA||!df)return '';
  const a=src[0],c=src[1],y=src[2],tot=a.reduce((s,v)=>s+v,0);
  if(tot<5)return `<div class="zc" data-zk="nfl"><div class="zt">${kind==='pass'?'Passing':'Receiving'} Chart</div><div class="zctl">${wchips()}</div><p class="mu">Not enough ${kind==='pass'?'attempts':'targets'} in this window.</p></div>`;
  const n=Z.nfl.n,unit=kind==='pass'?'attempts':'targets',mx=Math.max(...a)/tot;
  const bd=a.map((_,i)=>band(df.rk[i],n));
  const fav=a.reduce((s,v,i)=>s+(bd[i]===2?v:0),0)/tot;
  const big=a.indexOf(Math.max(...a));
  if(NS.kind!==kind+P.n){NS.kind=kind+P.n;NS.z=big}
  const W=360,RH=74;let g='';
  for(let r=0;r<4;r++)for(let k=0;k<3;k++){const i=r*3+k,x=k*120,yy=r*RH;
    const share=a[i]/tot,rad=10+19*Math.sqrt(share/mx);
    g+=`<g class="zz" data-z="${i}" tabindex="0" role="button" aria-label="${LOC[k]} ${DEP[r]}"><rect x="${x}" y="${yy}" width="120" height="${RH}" fill="${FILL[bd[i]]}" stroke="#0e0e0e" stroke-width="1"/>${r===0?`<rect x="${x}" y="${yy}" width="120" height="${RH}" fill="url(#ztop)"/>`:''}${i===NS.z?`<rect x="${x+2}" y="${yy+2}" width="116" height="${RH-4}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" rx="3"/>`:''}${bubble(x+60,yy+RH/2,rad,a[i]?pct(share)+'%':'',bd[i],{low:a[i]>0&&a[i]<4,empty:!a[i],ring:i===big})}</g>`;
  }
  const pill=(x,yy,t,anchor)=>`<rect x="${anchor==='s'?x:x-30}" y="${yy-11}" width="30" height="22" rx="11" fill="#0e0e0e" fill-opacity=".92"/><text x="${anchor==='s'?x+15:x-15}" y="${yy+5}" text-anchor="middle" font-size="12" font-weight="800" fill="#cfcfcf">${t}</text>`;
  let ln='';[[RH,'20+'],[2*RH,'10'],[3*RH,'0']].forEach(([yy,t])=>{ln+=`<rect x="0" y="${yy-1.5}" width="${W}" height="3" fill="#eee"/>`+pill(0,yy,t,'s')+pill(W,yy,t,'e')});
  ln+=`<rect x="120" y="${3*RH-11}" width="120" height="22" rx="8" fill="#101010" fill-opacity=".92"/><text x="180" y="${3*RH+5}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#bdbdbd">Line of scrimmage</text><text x="8" y="${3*RH+26}" font-size="11" font-weight="800" fill="#fff" fill-opacity=".28">BEHIND</text><text x="${W-8}" y="${3*RH+26}" text-anchor="end" font-size="11" font-weight="800" fill="#fff" fill-opacity=".28">BEHIND</text>`;
  const i=NS.z,r=Math.floor(i/3),k=i%3;
  const det=`<b>${LOC[k]} · ${DEP[r]}</b> — ${a[i]} ${unit} (${pct(a[i]/tot)}%) · ${c[i]} caught${a[i]?` · ${(y[i]/a[i]).toFixed(1)} yds/att`:''}<br><span class="mu">${opp} defense is <b style="color:${TXT[bd[i]]}">${BN[bd[i]]}</b> here: #${df.rk[i]} of ${n} (${df.v[i].toFixed(1)} yds/att allowed)</span>`;
  return `<div class="zc" data-zk="nfl"><div class="zt">${kind==='pass'?'Passing':'Receiving'} Chart <span class="mu">2026 · vs ${opp}</span></div><div class="zctl">${wchips()}</div>${head(pct(fav)+'%',`of his ${unit} are in zones where this defense is favorable`,favCol(fav))}<svg class="zsvg" viewBox="0 0 ${W} ${RH*4}" role="img" aria-label="${kind==='pass'?'Passing':'Receiving'} chart">${defs}${g}${ln}</svg><div class="zdet">${det}</div>${legend('Bubble size = share of '+unit+' · tap a zone')}</div>`;
}


function sitHTML(P,opp,kind){
  const S=kind==='pass'?Z.nfl.psit[P.n]:Z.nfl.rsit[P.n],D=Z.nfl.dsit&&Z.nfl.dsit[opp];
  if(!S||!D)return '';
  const u=kind==='pass'?'att':'tgt',n=Z.nfl.n;
  const all=[S[0][0]+S[1][0],S[0][2]+S[1][2],S[0][1]+S[1][1]];if(all[0]<8)return '';
  const ypu=r=>r[0]?r[2]/r[0]:0,base=all[1]/all[0];
  const row=(lab,r,rk,desc)=>{const v=ypu(r),dl=r[0]?(v-base)/base:0,w=Math.min(100,Math.round(v/Math.max(base*1.8,1)*100));
    return `<div class="zsr"><div class="zsl"><b>${lab}</b><span class="mu">${r[0]} ${u} · ${r[0]?pct(r[1]/r[0]):0}% caught</span></div><div class="zsb"><i style="width:${w}%;background:${dl>=0.05?GC:dl<=-0.05?RC:AC}"></i></div><div class="zsv"><b>${v.toFixed(1)}</b><span style="color:${dl>=0.05?GT:dl<=-0.05?RT:AT}">${r[0]?(dl>=0?'+':'')+pct(dl)+'%':''}</span></div></div>`};
  const dr=(j,lab)=>{const d=D.s[j];return `<span>${lab}: <b>${d[0]?(d[1]/d[0]).toFixed(1):'–'}</b> yds/att allowed · <b style="color:${TXT[band(d[2],n)]}">#${d[2]}</b></span>`};
  return `<div class="zc"><div class="zt">Pass situations <span class="mu">2026 · yds per ${u}</span></div>
  ${row('Blitzed',S[0])}${row('Not blitzed',S[1])}${row('Play action',S[2])}${row('No play action',S[3])}
  <div class="zdet"><b>${opp} defense</b><br><span class="mu">Blitzes on ${pct(D.br)}% of dropbacks (#${D.brk} most of ${n}) · faces play action ${pct(D.pr)}% (#${D.prk})</span><br>${dr(0,'Vs blitz')} ${dr(2,'Vs play action')}</div>
  <div class="zleg"><em style="margin:0">% = vs his own average per ${u}. #rank: ${n} = softest. Coverage (man/zone) isn't published for 2026.</em></div></div>`;
}

/* ------------------------------ NBA ------------------------------ */
const ZN=['Restricted area','Paint','Mid-range left','Mid-range center','Mid-range right','Left corner 3','Right corner 3','Left wing 3','Top of arc 3','Right wing 3'];
const IS3=[0,0,0,0,0,1,1,1,1,1];
const S=7.2,sx=X=>+(180+X*S).toFixed(1),sy=Y=>+((Y+5.25)*S).toFixed(1),R3=23.75*S,YMAX=31.5;
const BP=[[0,1.6],[0,9],[-15.5,8],[0,18.4],[15.5,8],[-23.3,1.5],[23.3,1.5],[-19.5,17.5],[0,27.5],[19.5,17.5]];
const A=(x,y)=>sx(x)+' '+sy(y);
const yC=Math.sqrt(23.75*23.75-22*22),y8=Math.sqrt(23.75*23.75-64);
const PATH=[
 `M${A(-4,0)}A${4*S} ${4*S} 0 1 0 ${A(4,0)}A${4*S} ${4*S} 0 1 0 ${A(-4,0)}Z`,
 `M${A(-8,-5.25)}L${A(8,-5.25)}L${A(8,13.75)}L${A(-8,13.75)}Z`,
 `M${A(-8,-5.25)}L${A(-22,-5.25)}L${A(-22,yC)}A${R3} ${R3} 0 0 0 ${A(-8,y8)}Z`,
 `M${A(-8,13.75)}L${A(8,13.75)}L${A(8,y8)}A${R3} ${R3} 0 0 1 ${A(-8,y8)}Z`,
 `M${A(8,-5.25)}L${A(22,-5.25)}L${A(22,yC)}A${R3} ${R3} 0 0 1 ${A(8,y8)}Z`,
 `M${A(-25,-5.25)}L${A(-22,-5.25)}L${A(-22,yC)}L${A(-25,yC)}Z`,
 `M${A(22,-5.25)}L${A(25,-5.25)}L${A(25,yC)}L${A(22,yC)}Z`,
 `M${A(-25,yC)}L${A(-22,yC)}A${R3} ${R3} 0 0 0 ${A(-8,y8)}L${A(-8,YMAX)}L${A(-25,YMAX)}Z`,
 `M${A(-8,y8)}A${R3} ${R3} 0 0 0 ${A(8,y8)}L${A(8,YMAX)}L${A(-8,YMAX)}Z`,
 `M${A(22,yC)}L${A(25,yC)}L${A(25,YMAX)}L${A(8,YMAX)}L${A(8,y8)}A${R3} ${R3} 0 0 0 ${A(22,yC)}Z`];
const LINES=`<g fill="none" stroke="#0b0b0b" stroke-width="2.4" stroke-linejoin="round"><path d="M${A(-22,-5.25)}L${A(-22,yC)}A${R3} ${R3} 0 0 0 ${A(22,yC)}L${A(22,-5.25)}"/><rect x="${sx(-8)}" y="${sy(-5.25)}" width="${16*S}" height="${19*S}"/><path d="M${A(-6,13.75)}A${6*S} ${6*S} 0 0 0 ${A(6,13.75)}"/><path d="M${A(-4,0)}A${4*S} ${4*S} 0 0 0 ${A(4,0)}"/></g><g stroke="#0b0b0b" stroke-width="1.2" fill="none" opacity=".7"><circle cx="${sx(0)}" cy="${sy(0)}" r="${4*S}"/></g><g stroke="#f0f0f0" stroke-width="1.4" fill="none" opacity=".9"><path d="M${A(-3,-1.25)}L${A(3,-1.25)}"/><circle cx="${sx(0)}" cy="${sy(0)}" r="${.75*S}"/></g>`;
const NSX={mode:'',lastM:'',met:'pts',f:'all',z:-1};
function nbaHTML(P,opp,m){
  const shA=Z.nba.shots[P.n],asA=Z.nba.ast[P.n],sh=shA&&shA[WIN.w],as=asA&&asA[WIN.w],df=Z.nba.def[opp];
  if(!df||(!shA&&!asA))return '';
  if(!sh&&!as)return `<div class="zc" data-zk="nba"><div class="zt">Shot Chart</div><div class="zctl">${wchips()}</div><p class="mu">No shots in this window.</p></div>`;
  if(NSX.lastM!==m+P.n){NSX.lastM=m+P.n;NSX.mode=(m==='ast'&&as)?'ast':'shot';NSX.z=-1}
  if(NSX.mode==='ast'&&!as)NSX.mode='shot';if(NSX.mode==='shot'&&!sh)NSX.mode='ast';
  const n=Z.nba.n,ast=NSX.mode==='ast',met=NSX.met,f=NSX.f;
  let val,fa,fm,gp,unitTxt,bigTxt;
  if(ast){gp=as[0]||1;val=as[1].slice();fa=val;fm=val;}
  else{gp=sh[0]||1;fa=sh[1];fm=sh[2];val=fa.map((v,i)=>met==='pts'?fm[i]*(IS3[i]?3:2)/gp:met==='fga'?v/gp:v?fm[i]/v:0)}
  const vis=val.map((_,i)=>f==='all'||(f==='3'?IS3[i]:!IS3[i]));
  const wts=ast?val:fa.map((v,i)=>met==='pts'?fm[i]*(IS3[i]?3:2):v);   /* share basis */
  const tot=wts.reduce((s,v,i)=>s+(vis[i]?v:0),0);
  if(tot<=0)return '';
  const bd=val.map((_,i)=>band(df.rk[i],n));
  const fav=wts.reduce((s,v,i)=>s+(vis[i]&&bd[i]===2?v:0),0)/tot;
  const size=ast?val.map(v=>v/tot):met==='pct'?fa.map(v=>v):val;
  const mx=Math.max(...size.map((v,i)=>vis[i]?v:0))||1;
  const lab=i=>ast?pct(val[i]/tot)+'%':met==='pct'?(fa[i]?pct(val[i])+'%':'–'):num(val[i]);
  let big=-1,bv=-1;size.forEach((v,i)=>{if(vis[i]&&v>bv){bv=v;big=i}});
  if(NSX.z<0||!vis[NSX.z])NSX.z=big;
  let zs='';
  for(let i=0;i<10;i++){const on=vis[i];
    zs+=`<g class="zz${on?'':' off'}" data-z="${i}"${on?' tabindex="0" role="button"':''} aria-label="${ZN[i]}"><path d="${PATH[i]}" fill="${FILL[bd[i]]}"${on?'':' opacity=".28"'}/></g>`}
  let bs='';
  for(let i=0;i<10;i++){if(!vis[i])continue;const r=Math.max(11,11+13*Math.sqrt(Math.max(size[i],0)/mx));
    const low=ast?val[i]<3:fa[i]<8,emp=ast?val[i]===0:fa[i]===0;
    bs+=`<g class="zb" data-z="${i}">${bubble(sx(BP[i][0]),sy(BP[i][1]),Math.min(r,24),emp?'':lab(i),bd[i],{low:low&&!emp,empty:emp,ring:i===big})}</g>`}
  const sel=NSX.z,selBox=`<path d="${PATH[sel]}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.2" stroke-dasharray="5 3"/>`;
  const per=ast?`${val[sel]} of ${tot} assisted baskets (${pct(val[sel]/tot)}%)`:`${(fa[sel]/gp).toFixed(1)} FGA/g · ${fa[sel]?pct(fm[sel]/fa[sel]):0}% FG · ${(fm[sel]*(IS3[sel]?3:2)/gp).toFixed(1)} pts/g`;
  const det=`<b>${ZN[sel]}</b> — ${per}<br><span class="mu">${opp} defense is <b style="color:${TXT[bd[sel]]}">${BN[bd[sel]]}</b> here: #${df.rk[sel]} of ${n} (${df.v[sel].toFixed(2)} pts per shot allowed)</span>`;
  const seg=(grp,opts,cur)=>`<div class="segs" data-zg="${grp}">${opts.map(([v,t])=>`<button class="seg${v===cur?' on':''}" type="button" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
  const top=`<div class="zt">${ast?'Assist':'Shot'} Chart <span class="mu">2026 · vs ${opp}</span></div><div class="zctl">${wchips()}${as&&sh?seg('mode',[['shot','Shots'],['ast','Assists']],NSX.mode):''}${ast?'':seg('f',[['all','All'],['3','3PT'],['2','2PT']],f)}${ast?'':seg('met',[['pts','Pts/g'],['fga','FGA/g'],['pct','FG%']],met)}</div>`;
  const big2=head(pct(fav)+'%',ast?'of his assists set up shots in zones where this defense is favorable':met==='pts'?'of his points from the field are in zones where this defense is favorable':'of his shots are in zones where this defense is favorable',favCol(fav));
  return `<div class="zc" data-zk="nba">${top}${big2}<svg class="zsvg" viewBox="-14 -2 388 ${Math.round(sy(YMAX))+4}" role="img" aria-label="${ast?'Assist':'Shot'} chart">${defs}${zs}${LINES}${selBox}${bs}</svg><div class="zdet">${det}</div>${legend(ast?'Bubble = share of his assists':met==='pct'?'Bubble size = shots taken':met==='fga'?'Bubble size = shots per game':'Bubble size = points per game')}</div>`;
}

/* ------------------------------ wiring ------------------------------ */
let cur=null,cid='zones';
function paint(){const box=$(cid);if(!box||!cur)return;box.innerHTML=cur();}
function mount(fn,id){cur=fn;cid=id;paint()}
document.addEventListener('click',e=>{
  const box=$(cid);if(!box||!box.contains(e.target))return;
  const b=e.target.closest('[data-zg] .seg');
  if(b){const g=b.parentNode.dataset.zg;if(g==='w'){WIN.w=b.dataset.v;paint();return}NSX[g]=b.dataset.v;if(g!=='mode')NSX.z=-1;if(g==='mode')NSX.z=-1;paint();return}
  const z=e.target.closest('.zz,.zb');if(!z||z.classList.contains('off'))return;
  const i=+z.dataset.z,k=box.querySelector('.zc').dataset.zk;
  if(k==='nfl')NS.z=i;else NSX.z=i;paint();
});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const z=e.target.closest&&e.target.closest('.zz');if(z){e.preventDefault();z.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
window.ZN={
  nba(P,opp,m){mount(()=>nbaHTML(P,opp,m),'zones')},
  nfl(P,opp){const k=P.pos==='QB'?'pass':'rec';mount(()=>sitHTML(P,opp,k),'zonesn')}
};
})();
