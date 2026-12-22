// Player page sections before/after (REFS="main trim-detail"): headings, what's on the page, run the sim once per sport, page errors. Phone size.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REFS=(process.env.REFS||'main').split(/\s+/).filter(Boolean);const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();
 for(const REF of REFS){const root='/tmp/site-tr-'+REF+'-'+Date.now();cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
  for(const [sp,hash,list,det,want] of [['nba','props','plist','pdetail','DAL'],['nfl','nprops','nlist','ndetail','MIN'],['nhl','nhprops','nhlist','nhdetail','SJS']]){
   const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
   await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
    let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
   const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
   await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
   await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
   const nm=await p.evaluate(([l,w])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);const c=cs.find(x=>x.innerText.includes(w))||cs[0];if(!c)return null;c.querySelector('.ph').click();return c.querySelector('.nm').innerText},[list,want]);
   await p.waitForTimeout(2500);
   const info=await p.evaluate(d=>{const e=document.getElementById(d);const txt=e.innerText;return{heads:[...e.querySelectorAll('h2,h3,h5')].map(h=>h.innerText.replace(/\s+/g,' ')).filter(Boolean),
     backtest:!!e.querySelector('.btb'),alerts:!!e.querySelector('.alrt'),injury:/Injury report/.test(txt),withoutTbl:/How he plays without teammates/.test(txt),tmNames:/Teammates out/.test(txt)||!!(e.querySelector('#douts')&&e.querySelector('#douts').offsetParent),
     tmDrop:!!document.getElementById('nxtm'),graph:!!e.querySelector('svg'),odds:!!e.querySelector('.bkx')}},det);
   L(REF,sp,nm,JSON.stringify(info));
   const run=await p.$('#'+det+' #drun');if(run){await run.evaluate(x=>x.scrollIntoView({block:'center'}));await run.tap();await p.waitForTimeout(4000);L(REF,sp,'sim',await p.evaluate(()=>(document.getElementById('dres')||{}).innerText.replace(/\s+/g,' ').slice(0,260)))}
   else L(REF,sp,'sim (built in)',await p.evaluate(d=>{const e=document.getElementById(d);return[...e.querySelectorAll('#dpill,#dwhat')].map(x=>x.innerText.replace(/\s+/g,' ').slice(0,200)).join(' || ')},det));
   await p.screenshot({path:`${OUT}/tr-${REF}-${sp}-sim.png`});
   await p.evaluate(d=>window.scrollTo(0,0),det);await p.screenshot({path:`${OUT}/tr-${REF}-${sp}-full.png`,fullPage:true});
   L(REF,sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}}
 fs.writeFileSync(OUT+'/tr-log.txt',log.join('\n'));await b.close()})();
