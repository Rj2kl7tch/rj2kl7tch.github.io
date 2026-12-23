// Pictures only (RJ, Dec 23): 3 ideas for one swipe section. Nothing here ships to the site.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const root='/tmp/site-id-'+Date.now();const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>log.push(a.join(' '));
cp.execFileSync('git',['clone','-q','--depth','1','-b','main','https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const CSS=`
.sw{margin:10px 0;overflow:hidden}.swt{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.swt::-webkit-scrollbar{display:none}
.swc{flex:0 0 100%;min-width:0;max-width:100%;box-sizing:border-box;scroll-snap-align:start;background:#0b0b0d;border:1px solid #1f1f25;border-radius:12px;padding:12px;font-family:Inter,sans-serif}
.pk .swc{flex-basis:calc(100% - 44px)}
.swh{display:flex;align-items:center;gap:8px;font:700 14px/20px Inter,sans-serif;color:#fff;margin:0 0 10px}.swh small{margin-left:auto;font:500 11.5px/16px Inter,sans-serif;color:#9da1aa}
.swh i{font:800 13px/20px Inter,sans-serif;font-style:normal;background:#39ff88;color:#04130a;padding:0 9px;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.mxg{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 8px}.mxg div{min-width:0}.mxg span{display:block;font:500 11px/15px Inter,sans-serif;color:#9da1aa;white-space:nowrap}.mxg b{display:block;font:700 17px/22px Inter,sans-serif;color:#fff;font-variant-numeric:tabular-nums}
.mxg b.g{color:#39ff88}.mxg b.y{color:#ffd23f}.mxg b.r{color:#ff5c78}
.sm{display:flex;gap:14px;align-items:center}.smb b{display:block;font:800 38px/40px Inter,sans-serif;letter-spacing:-.02em}.smb span{font:500 12.5px/17px Inter,sans-serif;color:#b9bcc4;white-space:nowrap}
.smr{flex:1;min-width:0}.spl{display:flex;gap:3px;height:16px}.spl i{display:block;background:#39ff88;clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%)}.spl i+i{background:#3a3c45}
.sml{display:flex;justify-content:space-between;font:600 11.5px/18px Inter,sans-serif;color:#b9bcc4;margin-top:3px;white-space:nowrap}
.smf{display:flex;align-items:center;justify-content:space-between;margin-top:12px;font:500 12.5px/18px Inter,sans-serif;color:#9da1aa}.smf b{color:#fff;font-weight:700;margin:0 10px 0 3px}
.smf button{border:1px solid #39ff88;background:none;color:#39ff88;border-radius:8px;height:32px;padding:0 12px;font:700 12.5px Inter,sans-serif}
.sc{display:flex;gap:12px;align-items:center}.sc svg{display:block;flex:0 0 auto;background:#101014;border-radius:8px}.sc p{margin:0;font:500 12.5px/17px Inter,sans-serif;color:#b9bcc4}.sc p b,.scb p b{display:block;font:800 28px/32px Inter,sans-serif}
.scb{display:block}.scb svg{width:100%;height:auto}.scb p{margin:0 0 10px;font:500 12.5px/17px Inter,sans-serif;color:#b9bcc4;display:flex;align-items:center;gap:10px}.scb p b{display:inline;margin-right:8px}
.dots{display:flex;gap:6px;justify-content:center;margin:9px 0 0}.dots i{width:14px;height:5px;background:#33353d;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}.dots i.on{background:#39ff88;width:22px}
.tabs{display:grid;grid-template-columns:repeat(3,1fr);background:#0b0b0d;border:1px solid #1f1f25;border-radius:12px;margin:10px 0 0;overflow:hidden}.tabs button{border:0;border-left:1px solid #1f1f25;background:none;padding:8px 4px 9px;text-align:center;font:500 11.5px/16px Inter,sans-serif;color:#9da1aa}.tabs button:first-child{border:0}
.tabs b{display:block;font:800 18px/23px Inter,sans-serif;color:#fff}.tabs .g{color:#39ff88}.tabs .y{color:#ffd23f}.tabs button.on{box-shadow:inset 0 2px #39ff88;background:linear-gradient(#39ff8822,transparent)}
.rjbar,.aifab{visibility:hidden!important}`;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:900},deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];
 await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
  let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
 const shots={};
 const one=async idea=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{let q=7;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};try{localStorage.setItem('sport','nba');localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}});
  await p.goto('https://rjbetzhq.com/#props');await p.waitForTimeout(3500);
  await p.evaluate(()=>{const cs=[...document.querySelectorAll('#plist article.pc')].filter(c=>c.offsetParent);const c=cs.find(x=>/Dosunmu/.test(x.innerText))||cs.find(x=>x.querySelector('.bkx .bkn'))||cs[0];c.querySelector('.ph').click()});await p.waitForTimeout(2000);await p.click('#drun');await p.waitForTimeout(600);
  await p.addStyleTag({content:CSS});
  const r=await p.evaluate(idea=>{const d=document.getElementById('pdetail'),q=s=>d.querySelector(s);const v={};
   d.querySelectorAll('.grid4.simbox>div').forEach(x=>v[x.querySelector('span').innerText.trim().toLowerCase()]=x.querySelector('b').innerText.trim());
   const gr=q('h5 .gr').innerText,opp=q('h5').innerText.match(/vs (\w+)/)[1];
   const res=document.getElementById('dres').innerText,ov=+res.match(/OVER [\d.]+\s*([\d.]+)%/)[1],un=+res.match(/UNDER [\d.]+\s*([\d.]+)%/)[1],ln=res.match(/OVER ([\d.]+)/)[1],med=res.match(/Median\s*([\d.]+)/i)[1],proj=q('.gcard .stepper .mu b').innerText;
   const k=re=>v[Object.keys(v).find(x=>re.test(x))],rc=s=>{const n=+s.replace('#','');return n>20?'g':n<=10?'r':'y'};
   const vp=Object.keys(v).find(x=>/^vs . rk|^vs .+ rk$/.test(x)),pos=vp.match(/^vs (.+) rk/)[1].toUpperCase();
   const cell=(l,x,c)=>`<div><span>${l}</span><b class="${c||''}">${x}</b></div>`;
   const A=k(/^pts allowed rk/),mcard=`<div class="swc"><div class="swh">Matchup vs ${opp} <i>${gr}</i><small>#30 = easiest defense</small></div><div class="mxg">${cell('Pts allowed',A,rc(A))}${cell('vs '+pos,v[vp],rc(v[vp]))}${cell('Def rating',k(/^def rating/),rc(k(/^def rating/)))}${cell('Off rating',k(/^off rating/))}${cell('Pace',k(/^pace rank/))}${cell('Usage',k(/^usage/))}${cell('Min L5',k(/^minutes l5/))}</div></div>`;
   const sv=q('#zones svg').cloneNode(true),fav=q('#zones .zhd b').innerText;
   const favC=parseInt(fav)>=50?'g':parseInt(fav)>=30?'y':'r';sv.querySelectorAll('.zz path').forEach(x=>x.setAttribute('fill-opacity','.3'));
   const small=idea===3?0:1,F=small?27:21;sv.querySelectorAll('.zb').forEach(g=>{const T=g.querySelector('text'),R=g.querySelector('rect');const cx=Math.min(Math.max(+T.getAttribute('x'),small?28:20),small?332:340),cy=+R.getAttribute('y')+21;const c=T.getAttribute('fill');g.setAttribute('opacity','1');g.innerHTML=`<text x="${cx}" y="${cy+8}" text-anchor="middle" font-size="${/^2|^3/.test('')?0:F}" font-weight="800" fill="${c.toLowerCase()==='#16e77a'?'#39ff88':c}" style="paint-order:stroke;stroke:#0b0b0d;stroke-width:5px">${T.textContent}</text>`});
   sv.removeAttribute('class');[...sv.children].forEach(c=>{if(c.tagName==='path')c.remove()});sv.querySelectorAll('g[transform] > path[stroke-dasharray]').forEach(x=>x.remove());sv.setAttribute('viewBox','-10 -2 380 270');if(small){sv.setAttribute('width','186');sv.setAttribute('height','132')}
   const say=`of his points come from spots where ${opp} is weak`;
   const shot=small?`<div class="swc"><div class="swh">Shot chart<small>Points per game by spot</small></div><div class="sc">${sv.outerHTML}<p><b class="gt-${favC}">${fav}</b>${say}</p></div></div>`:`<div class="swc"><div class="swh">Shot chart<small>Points per game by spot</small></div><div class="scb"><p><b class="gt-${favC}">${fav}</b>${say}</p>${sv.outerHTML}</div></div>`;
   const t=ov>=50?'g':ov>=40?'y':'r',sim=`<div class="swc"><div class="swh">Sim<small>10,000 runs</small></div><div class="sm"><div class="smb"><b class="gt-${t}">${Math.round(ov)}%</b><span>over ${ln}</span></div><div class="smr"><div class="spl"><i style="width:${ov}%"></i><i style="flex:1"></i></div><div class="sml"><span>Over ${ov.toFixed(1)}%</span><span>Under ${un.toFixed(1)}%</span></div></div></div><div class="smf"><span>Projection<b>${proj}</b> Median<b>${med}</b></span><button type="button">Full sim</button></div></div>`;
   const dots=n=>`<div class="dots">${[0,1,2].map(i=>`<i class="${i===n?'on':''}"></i>`).join('')}</div>`;
   const w=document.createElement('div');w.id='swx';const G=q('.gcard');
   if(idea===1){w.className='sw pk';w.innerHTML=`<div class="swt">${mcard}${shot}${sim}</div>${dots(0)}`;G.before(w)}
   if(idea===2){w.innerHTML=`<div class="tabs"><button><b class="g">${gr}</b>vs ${opp}</button><button><b class="gt-${favC}">${fav}</b>easy spots</button><button><b class="${t}">${Math.round(ov)}%</b>sim over</button></div><div class="sw" hidden><div class="swt">${mcard}${shot}${sim}</div>${dots(0)}</div>`;q('.dh').after(w)}
   if(idea===3){w.className='sw';w.innerHTML=`<div class="swt" style="align-items:flex-start">${sim}${mcard}${shot}</div>${dots(0)}`;G.after(w)}
   ['.snb'].forEach(s=>document.querySelectorAll(s).forEach(x=>x.parentElement.style.visibility='hidden'));
   d.querySelectorAll('#zones').forEach(x=>x.style.display='none');
   return{v,gr,opp,ov,un,ln,med,proj,fav,h:w.offsetHeight}},idea);L('idea',idea,JSON.stringify(r));
  const go=async(n,scrollTo)=>{await p.evaluate(([n,s,idea])=>{const w=document.getElementById('swx'),t=w.querySelector('.swt');if(n!=null){const c=t.children[n];t.style.scrollSnapType='none';t.scrollLeft=c.offsetLeft-t.children[0].offsetLeft;w.querySelectorAll('.dots i').forEach((x,i)=>x.classList.toggle('on',i===n));w.querySelectorAll('.tabs button').forEach((x,i)=>x.classList.toggle('on',i===n));if(idea===3)t.style.height=c.offsetHeight+'px'}
    const top=document.querySelector('#pdetail .dh').getBoundingClientRect().top+scrollY-10;scrollTo(0,top+(s||0))},[n,scrollTo,idea]);await p.waitForTimeout(350);return(await p.screenshot({type:'png'})).toString('base64')};
  let a=[];
  if(idea===1)a=[await go(0),await go(1),await go(2)];
  if(idea===2){a=[await go(null)];await p.evaluate(()=>{document.querySelector('#swx .sw').hidden=false});a.push(await go(1),await go(2))}
  if(idea===3)a=[await go(0,130),await go(1,130),await go(2,230)];
  shots[idea]=a;L('idea',idea,'section height',await p.evaluate(()=>document.getElementById('swx').offsetHeight),'overflow',await p.evaluate(()=>[...document.querySelectorAll('#swx .swc')].map(c=>[...c.querySelectorAll('*')].filter(x=>{const a=x.getBoundingClientRect(),b=c.getBoundingClientRect();return a.width&&a.right>b.right+1}).length).join()));await p.close()};
 await Promise.all([1,2,3].map(one));
 const T={1:'Swipe strip on top',2:'Slim bar, tap to open',3:'Swipe cards under the graph'},C={1:['Matchup first','Swipe: shot chart','Swipe: sim'],2:['Closed','Tap the middle: shot chart','Tap the right: sim'],3:['Sim first','Swipe: matchup','Swipe: shot chart']};
 for(const i of [1,2,3]){const p=await b.newPage({viewport:{width:1290,height:1060}});await p.setContent(`<body style="margin:0;background:#000;color:#fff;font-family:Inter,Arial,sans-serif;padding:28px 30px"><div style="font-size:38px;font-weight:800;margin-bottom:18px"><span style="color:#39ff88">${i}</span>&nbsp; ${T[i]}</div><div style="display:flex;gap:30px">${shots[i].map((s,j)=>`<div><div style="font-size:21px;color:#b9bcc4;margin-bottom:10px">${C[i][j]}</div><img src="data:image/png;base64,${s}" style="width:388px;display:block;border:1px solid #33353d;border-radius:18px"></div>`).join('')}</div></body>`);await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/idea-${i}.png`});await p.close()}
 L('errors',errs.join(' | ')||'none');fs.writeFileSync(OUT+'/ideas-log.txt',log.join('\n'));await b.close()})().catch(e=>{fs.writeFileSync(OUT+'/ideas-log.txt',log.join('\n')+'\nCRASH '+e.stack);process.exit(0)});
