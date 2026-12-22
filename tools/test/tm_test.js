// With/without teammate sheet with injury status, phone size: open a player page, check the lists, pick a teammate from "without", check counts, search, clear.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-tm-'+Date.now();
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();
 const run=async(sp,hash,list,openSel,want)=>{const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.removeItem('rjb_mu_filter')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
  const idx=await p.evaluate(([l,w])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')];if(!w)return 0;const i=cs.findIndex(c=>c.innerText.includes(w));return i<0?0:i},[list,want]);
  const cards=await p.$$(`#${list} article.pc`);if(!cards.length){L(sp,'no cards');await ctx.close();return}
  const c=cards[idx];let ob=await c.$(openSel);if(!ob){const ph=await c.$('.ph');if(ph)await ph.click();await p.waitForTimeout(600);const c2=(await p.$$(`#${list} article.pc`))[idx];ob=c2?await c2.$(openSel):null}
  if(!ob){L(sp,'no open button');await ctx.close();return}
  await ob.evaluate(e=>e.click());await p.waitForTimeout(2500);
  const info=async tag=>{const r=await p.evaluate(()=>{const el=document.getElementById('nxtm');if(!el)return{nxtm:'MISSING'};const secs=[...el.querySelectorAll('.tmsec')].map(s=>({w:s.dataset.sec,open:s.classList.contains('open'),n:s.querySelectorAll('.tmr').length,rows:[...s.querySelectorAll('.tmr')].slice(0,6).map(r=>r.innerText.replace(/\s+/g,' '))}));
    return{secs,p:[...el.querySelectorAll('p')].map(x=>x.innerText).join(' | ')}});L(sp,tag,JSON.stringify(r))};
  await info('opened');await p.evaluate(()=>{const el=document.getElementById('nxtm');if(el)el.scrollIntoView({block:'start'})});await p.screenshot({path:`${OUT}/tm-${sp}-open.png`});
  const first=await p.$('#nxtm .tmsec[data-sec="wo"] .tmr');if(first){await first.click();await p.waitForTimeout(1500);await info('picked without');await p.evaluate(()=>{const el=document.getElementById('nxtm');if(el)el.scrollIntoView({block:'start'})});await p.screenshot({path:`${OUT}/tm-${sp}-picked.png`})}
  const q=await p.$('#nxtm .tmq');if(q){await q.type('zz');await p.waitForTimeout(500);await info('search zz')}
  const clr=await p.$('#nxtm [data-clr]');if(clr){await clr.click();await p.waitForTimeout(800);await info('cleared')}
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()};
 await run('nba','props','plist','.open','Shai');await run('nhl','nhprops','nhlist','.nhopen','');await run('nfl','nprops','nlist','.nopen','');
 fs.writeFileSync(OUT+'/tm-log.txt',log.join('\n'));await b.close()})();
