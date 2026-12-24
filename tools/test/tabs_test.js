// Players tabs after Teammate out was taken off: click every tab, old links, neighbours.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();
 for(const REF of (process.env.SREFS||'main').split(',')){const root='/tmp/site-sa-'+REF;cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
 for(const [w,h,ph] of [[1440,900,false],[390,844,true]])for(const sp of ['nba','nfl','nhl']){const T=[REF,w,sp].join(' ');const errs=[];
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ph?2:1,isMobile:ph,hasTouch:ph,timezoneId:'America/New_York'});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s)}catch(e){}},sp);
  const home=sp==='nba'?'home':sp==='nfl'?'nhome':'nhhome';
  const st=()=>p.evaluate(()=>{const v=[...document.querySelectorAll('main.page')].filter(x=>!x.hidden);return location.hash+' '+v.map(x=>x.id+' "'+((x.querySelector('h1')||{}).innerText||'')+'" '+x.innerText.length+' chars, '+x.querySelectorAll('.ibx').length+' boost cards').join()});
  const go=async l=>{if(ph)await l.tap({timeout:8000});else await l.click({timeout:8000});await p.waitForTimeout(1200)};
  await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(6000);
  try{
   if(ph){await go(p.locator('#rjbar [data-g="more"]'));L(T,'More text:',(await p.locator('#rjmore [data-g="players"]').innerText()).replace(/\n/g,' | '));await go(p.locator('#rjmore [data-g="players"]'))}
   else await go(p.locator('[data-g="players"]:visible').first());
   L(T,'Players opens',await st());
   const tabs=await p.evaluate(()=>{const a=[...document.querySelectorAll('button,a')].filter(x=>x.offsetParent&&x.textContent.trim()==='Injury boost')[0];return a?[...a.parentElement.children].map(x=>x.textContent.trim()):[]});L(T,'TABS',tabs.join(' | '));
   for(const t of tabs){await go(p.locator('button:visible,a:visible').filter({hasText:new RegExp('^\\s*'+t.replace(/[&]/g,'.')+'\\s*$')}).first());L(T,'  tab',t,'->',await st());if(t==='Injury boost')await p.screenshot({path:`${OUT}/tabs-${w}-${sp}.png`})}
   await p.evaluate(()=>{location.hash='#teammate'});await p.waitForTimeout(1500);L(T,'old link while open ->',await st());
   await p.goto('about:blank');await p.goto('https://rjbetzhq.com/#teammate');await p.waitForTimeout(4000);L(T,'old link fresh ->',await st());
   await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem('navlast')||'{}');o[k]='teammate';localStorage.setItem('navlast',JSON.stringify(o))},sp+'|players');await p.goto('about:blank');await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(3000);
   if(ph){await go(p.locator('#rjbar [data-g="more"]'));await go(p.locator('#rjmore [data-g="players"]'))}else await go(p.locator('[data-g="players"]:visible').first());L(T,'Players when last tab was Teammate out ->',await st());
   for(const h of ['streaks','builder','corr','dvp','start']){await p.evaluate(x=>{location.hash='#'+x},h);await p.waitForTimeout(1200);L(T,'  neighbour',h,await st())}
   L(T,'says teammate-out anywhere:',await p.evaluate(()=>/teammate[- ]out/i.test(document.getElementById('pg-start').textContent+document.getElementById('rjmore').textContent)));
   await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(3500);await go(p.locator('main.page:not([hidden]) .ibmore'));L(T,'See all ->',await st());
  }catch(e){L(T,'ERR',e.message.split('\n')[0])}
  L(T,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}}
 fs.writeFileSync(OUT+'/tabs-log.txt',log.join('\n'));await b.close()})();
