// Referees on Game pages, Home and Deep data. Runs on the checked-out files; one game's ref is taken out to see "not named yet".
const {chromium}=require('playwright');const fs=require('fs');const root=process.cwd();fs.mkdirSync('shots',{recursive:true});
(async()=>{const b=await chromium.launch();
 await Promise.all([[390,844,'ok'],[1440,900,'ok'],[390,844,'down']].map(async([w,h,mode])=>{const ph=w<500,errs=[],T=w+' '+mode,L=(...a)=>console.log(T,...a);
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ph?2:1,isMobile:ph,hasTouch:ph,timezoneId:'America/New_York'});
  await ctx.route('https://site.api.espn.com/**',r=>r.abort());
  await ctx.route('https://rjbetzhq.com/**',r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{}'});
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f)||(mode==='down'&&/nflrefs/.test(f)))return r.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);if(/nflrefs/.test(f)){const d=JSON.parse(body);delete d.games['JAX@DAL'];body=JSON.stringify(d)}
   return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body})});
  const p=await ctx.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('sport','nfl')}catch(e){}});
  const go=async x=>{await p.evaluate(y=>{location.hash=y},x);await p.waitForTimeout(900)},shot=n=>p.screenshot({path:`shots/refs-${w}-${mode}-${n}.png`});
  await p.goto('https://rjbetzhq.com/#home');await p.waitForTimeout(3500);
  L('sport',await p.evaluate(()=>(document.getElementById('sportsel')||{}).value));
  const gc=p.locator('.gcl [data-rfg]');L('home rows',await gc.count(),'visible',await p.locator('.gcl [data-rfg]:visible').count(),JSON.stringify(await gc.allInnerTexts()));
  if(await p.locator('.gcr:visible').count()){await p.locator('.gcr:visible').first().scrollIntoViewIfNeeded();await shot('home')}
  await go('game');for(const g of ['HOU@PHI','JAX@DAL']){await p.selectOption('#gpsel',g).catch(()=>L('no select',g));await p.waitForTimeout(300);L(g,JSON.stringify(await p.locator('#gameout [data-rfg]').allInnerTexts()));await shot('game-'+g.slice(0,3))}
  if(mode==='ok'){await p.selectOption('#gpsel','BUF@DEN');await p.locator('#gameout [data-rfgo]').click();await p.waitForTimeout(900)}else await go('ndeep');
  L('after tap',await p.evaluate(()=>location.hash+' '+(document.getElementById('dpgame').selectedOptions[0]||{}).text+' '+document.querySelector('#dptabs .on').textContent));
  if(mode==='down')await p.locator('#dptabs [data-k=ref]').click();
  await shot('refs');L('refs',(await p.locator('#ndeepout').innerText()).replace(/\s+/g,' ').slice(0,700));
  if(mode==='ok'){await p.selectOption('#rfpick','Carl Cheffers');await p.locator('#rfwin [data-w=cur]').click();await p.waitForTimeout(300);await shot('cheffers');L('cheffers',(await p.locator('#ndeepout .pc').first().innerText()).replace(/\s+/g,' '));
   await p.selectOption('#dpgame',{index:0});await p.locator('#dptabs [data-k=game]').click();L('game tab',(await p.locator('#ndeepout').innerText()).replace(/\s+/g,' ').slice(0,650));await shot('gametab');
   for(const s of ['nba','nhl']){await p.evaluate(v=>{const e=document.getElementById('sportsel');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},s);await go('game');L(s,'ref shown on game page:',await p.locator('#gameout [data-rfg]').count())}}
  L('sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'errors',errs.join(' | ')||'none');await ctx.close()}));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
