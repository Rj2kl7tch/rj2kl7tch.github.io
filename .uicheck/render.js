// Test only (branch ui-check-rjhq, never on main): renders index.html and reports what each page shows.
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2]||'shots';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch();const errs=[];const root=process.cwd();
 async function page(w,h){const ctx=await b.newContext({viewport:{width:w,height:h}});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"error":"no_key"}'});
   let f=root+(u.pathname==='/'?'/'+(process.env.HTML||'index.html'):decodeURIComponent(u.pathname));
   if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':f.endsWith('.jpg')?'image/jpeg':f.endsWith('.png')?'image/png':'text/html';
   return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)});});
  return {ctx,p}}
 const R={pages:[],home:[],redirects:[],nav:[]};
 const snap=()=>{const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
   const pg=[...document.querySelectorAll('main.page')].find(m=>!m.hidden);
   const txt=document.body.innerText;
   const bad=[];for(const w of ['Discord','Ask AI','Alerts','Top Plays','Game Center','Research Feed','More from today','Ladder plays','Play of the day','A note from RJ','My Bets','My Record','Leaderboard','Pick tracker','Watchlist','Stake helper','Watch'])if(new RegExp('\\b'+w+'\\b','i').test(txt))bad.push(w);
   const links=[...document.querySelectorAll('a[href*="dubclub"],a[href*="discord"]')].filter(vis).map(a=>a.textContent.trim());
   return {hash:location.hash,page:pg&&pg.id,
     nav:[...document.querySelectorAll('#rjbar button,#rjtop button')].filter(vis).map(b=>b.textContent.trim()),
     sub:[...document.querySelectorAll('.subnav')].filter(vis).flatMap(s=>[...s.querySelectorAll('button')].map(b=>b.textContent.trim())),
     top:pg?[...pg.children].filter(vis).map(e=>(e.tagName+'.'+(e.className||'')+'#'+(e.id||'')).slice(0,50)):[],
     heads:pg?[...pg.querySelectorAll('h1,h2,h3,.dchh b')].filter(vis).map(e=>e.textContent.trim().slice(0,50)):[],
     words:bad,links,hdr:[...document.querySelectorAll('#rjhd a,#rjhd button')].filter(vis).map(e=>(e.getAttribute('aria-label')||e.textContent.trim()).slice(0,30)),
     fab:!!document.querySelector('.aifab')&&vis(document.querySelector('.aifab'))}};
 for(const [vw,vh,tag] of [[390,844,'phone'],[1280,900,'desk']]){
  const {ctx,p}=await page(vw,vh);
  await p.goto('https://rjbetzhq.com/');await p.waitForTimeout(4000);
  for(const s of ['nba','nfl','nhl']){
   await p.evaluate(x=>window.NBAH.setSport(x),s);await p.waitForTimeout(1200);
   const home=s==='nba'?'home':s==='nfl'?'nhome':'nhhome';
   await p.evaluate(x=>{location.hash=x},home);await p.waitForTimeout(4500);
   R.home.push({tag,s,...await p.evaluate(snap)});
   if(tag==='phone'){try{await p.click('#rjbar [data-g="more"]',{timeout:2000});await p.waitForTimeout(500);R.home.push({tag,s,moreSheet:await p.evaluate(()=>[...document.querySelectorAll('#rjmore .rjm-i')].filter(e=>!e.hidden).map(e=>e.textContent.trim().slice(0,20)))});await p.click('#rjmore [data-close].rjm-x');await p.waitForTimeout(300)}catch(e){R.home.push({tag,s,moreErr:String(e).slice(0,100)})}}
   await p.screenshot({path:`${out}/${tag}-${s}-today.png`,fullPage:true});
   if(tag==='phone'){
    const G=await p.evaluate(x=>{const G=window.NAV2.G;return Object.keys(G).flatMap(g=>(G[g][x]||[]).map(i=>[g,i[0],i[1]]))},s);
    R.nav.push({s,groups:G});
    for(const [g,h,l] of G){if(h===home)continue;await p.evaluate(x=>{location.hash=x},h);await p.waitForTimeout(900);const i=await p.evaluate(snap);R.pages.push({s,g,h,l,page:i.page,hash:i.hash,words:i.words,links:i.links,fab:i.fab,top:i.top.slice(0,6)})}
    for(const h of ['ai','alerts','topplays','plays','record','ladder','stake','watch','board','backtest','pod','ptable','odds','dklines','lines','f3','qh','fb']){await p.evaluate(x=>{location.hash=x},h);await p.waitForTimeout(700);R.redirects.push({s,h,to:await p.evaluate(()=>location.hash),page:await p.evaluate(()=>{const pg=[...document.querySelectorAll('main.page')].find(m=>!m.hidden);return pg&&pg.id})})}
    await p.evaluate(()=>{location.hash='parlay'});await p.waitForTimeout(900);await p.screenshot({path:`${out}/${tag}-${s}-parlay.png`,fullPage:true});
   }
  }
  try{await p.evaluate(()=>{location.hash='home'});await p.waitForTimeout(800);await p.click('#rjbar [data-g="more"]',{timeout:2000});await p.waitForTimeout(500);R.more=await p.evaluate(()=>[...document.querySelectorAll('#rjmore .rjm-i')].map(e=>e.textContent.trim().slice(0,30)))}catch(e){}
  try{await p.evaluate(()=>{const b=document.querySelector('#rjbar [data-g="parlay"]');b&&b.click()});await p.waitForTimeout(900);R.parlayTap=await p.evaluate(()=>location.hash)}catch(e){}
  await ctx.close();}
 const res={R,errs:[...new Set(errs)].slice(0,30)};
 fs.writeFileSync(`${out}/report.json`,JSON.stringify(res,null,1));
 console.log((process.env.HTML||'index.html')+'REPORT'+JSON.stringify(res));
 await b.close();})();
