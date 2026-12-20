// Test only (branch ui-check, never on main): renders index.html and reports what each page shows.
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2]||'shots';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch();const errs=[];
 const root=process.cwd();
 async function page(w,h){const ctx=await b.newContext({viewport:{width:w,height:h}});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"error":"no_key"}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));
   if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':f.endsWith('.jpg')?'image/jpeg':f.endsWith('.png')?'image/png':'text/html';
   return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)});});
  return {ctx,p}}
 const report=[];
 for(const [vw,vh,tag] of [[390,844,'phone'],[1280,900,'desk']]){
  const {ctx,p}=await page(vw,vh);
  await p.goto('https://rjbetzhq.com/');await p.waitForTimeout(4000);
  for(const s of ['nba','nfl','nhl']){
   await p.selectOption('#sportsel',s).catch(()=>{});await p.waitForTimeout(1500);
   const home=s==='nba'?'home':s==='nfl'?'nhome':'nhhome';
   for(const h of [home,'ai','alerts','topplays','parlay','plays','record','start','brief','three']){
    await p.evaluate(x=>{location.hash=x},h);await p.waitForTimeout(h===home?3500:1200);
    const info=await p.evaluate(()=>{const vis=e=>!!(e&&e.offsetParent!==null);
      const pg=[...document.querySelectorAll('main.page')].find(m=>!m.hidden);
      const heads=pg?[...pg.querySelectorAll('h1,h2,h3,.dh h3,b.rjh,.rjnote b,.dchh b')].filter(vis).map(e=>e.tagName+':'+e.textContent.trim().slice(0,60)):[];
      const top=pg?[...pg.children].filter(vis).map(e=>(e.tagName+'.'+(e.className||'')+'#'+(e.id||'')).slice(0,60)):[];
      const nav=[...document.querySelectorAll('#rjbar button,#rjtop button')].filter(vis).map(b=>b.textContent.trim());
      const sub=[...document.querySelectorAll('.subnav button,.subnav a')].filter(vis).map(b=>b.textContent.trim());
      const dc=[...document.querySelectorAll('a,button')].filter(vis).filter(e=>/discord/i.test(e.textContent+' '+(e.href||'')+' '+(e.className||''))).map(e=>e.textContent.trim().slice(0,40)+' ['+(e.className||'')+']');
      return {hash:location.hash,page:pg&&pg.id,nav,sub,heads,top,dc}});
    report.push({tag,s,...info});
    if(h===home||h==='parlay')await p.screenshot({path:`${out}/${tag}-${s}-${h}.png`,fullPage:true});
   }
  }
  // open drawer/more if present
  try{await p.click('#rjbar [data-g="more"]',{timeout:2000});await p.waitForTimeout(500);report.push({tag,more:await p.evaluate(()=>[...document.querySelectorAll('#rjmore .rjm-i')].map(e=>e.textContent.trim().slice(0,40)))});await p.screenshot({path:`${out}/${tag}-more.png`})}catch(e){}
  try{const mb=await p.$('#menubtn');if(mb&&await mb.isVisible()){await mb.click();await p.waitForTimeout(500);report.push({tag,drawer:await p.evaluate(()=>{const d=document.getElementById('drawer');return d?d.innerText.slice(0,1500):null})});await p.screenshot({path:`${out}/${tag}-drawer.png`})}}catch(e){}
  await ctx.close();}
 fs.writeFileSync(`${out}/report.json`,JSON.stringify({report,errs:[...new Set(errs)].slice(0,30)},null,1));
 console.log(JSON.stringify({report,errs:[...new Set(errs)].slice(0,30)}));
 await b.close();})();
