// Teammate drop-down, phone size: closed by default, opens on tap, injured first + "Show all", pick keeps it open, closed row shows the pick.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-tmd-'+Date.now();
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();
 const run=async(sp,hash,list,want)=>{const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
  const ok=await p.evaluate(([l,w])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);let c=w?cs.find(x=>x.innerText.includes(w)):cs[0];c=c||cs[0];if(!c)return false;c.querySelector('.ph').click();return true},[list,want]);
  if(!ok){L(sp,'no cards');await ctx.close();return}await p.waitForTimeout(2500);
  const info=async tag=>{const r=await p.evaluate(()=>{const el=document.getElementById('nxtm');if(!el)return{nxtm:'MISSING'};const r=el.getBoundingClientRect();
    return{h:Math.round(r.height),shut:el.classList.contains('shut'),sum:(el.querySelector('.tmsum')||{}).innerText,clear:!!el.querySelector('[data-clr]'),rows:[...el.querySelectorAll('.tmr')].length,first:[...el.querySelectorAll('.tmr')].slice(0,4).map(x=>x.innerText.replace(/\s+/g,' ')),all:(el.querySelector('.tmall')||{}).innerText,src:(el.querySelector('.tmsrc')||{}).innerText,p:[...el.querySelectorAll('p:not(.tmsrc)')].map(x=>x.innerText).join(' | ')}});L(sp,tag,JSON.stringify(r))};
  const shot=async n=>{await p.evaluate(()=>{const el=document.getElementById('nxtm');if(el)el.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:`${OUT}/tmd-${sp}-${n}.png`})};
  await info('page opened');await shot('closed');
  await p.tap('#nxtm .tmtop');await p.waitForTimeout(500);await info('tapped open');await shot('open');
  if(await p.$('#nxtm .tmall')){await p.tap('#nxtm .tmall');await p.waitForTimeout(400);await info('show all')}
  const r1=await p.$('#nxtm .tmsec[data-sec="wo"] .tmr');if(r1){await r1.tap();await p.waitForTimeout(1500);await info('picked')}
  await p.tap('#nxtm .tmtop');await p.waitForTimeout(500);await info('closed again');await shot('picked-closed');
  const q=await p.$('#nxtm .tmq');L(sp,'search box while closed',!!q);
  await p.tap('#nxtm [data-clr]').catch(()=>{});await p.waitForTimeout(1000);await info('cleared');
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()};
 await run('nba','props','plist','DAL');await run('nhl','nhprops','nhlist','');await run('nfl','nprops','nlist','MIN');
 fs.writeFileSync(OUT+'/tmd-log.txt',log.join('\n'));await b.close()})();
