// Phone screenshots for the stat terminal preview (test only). Run by the terminal-shots Action on the terminal-preview branch.
const {chromium}=require('playwright');const fs=require('fs');
const root=process.cwd();const OUT=root+'/shots';fs.mkdirSync(OUT,{recursive:true});
const PAGES=(process.env.PAGES||'home,props,find,game,matchups,player,dvp,three,parlay').split(',');
const TARGETS=(process.env.TARGETS||'index.html').split(',');
(async()=>{
 const b=await chromium.launch();const errs=[];
 for(const tgt of TARGETS){
  const ctx=await b.newContext({viewport:{width:+(process.env.VW||390),height:+(process.env.VH||844)},deviceScaleFactor:+(process.env.DSF||2),isMobile:+(process.env.VW||390)<700,hasTouch:+(process.env.VW||390)<700,userAgent:+(process.env.VW||390)<700?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1':'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'});
  const p=await ctx.newPage();const tag=(process.env.TAG||'')+tgt.replace('.html','').replace(/\//g,'_');
  p.on('pageerror',e=>errs.push(tag+': '+e.message));
  await p.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
    if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
    let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));
    if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html';
    return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)});});
  for(const pg of PAGES){
   const [spx,pgx]=pg.includes(':')?pg.split(':'):[null,pg];
   await p.goto('https://rjbetzhq.com/'+tgt+'#'+pgx);await p.waitForTimeout(pg===PAGES[0]?4500:2500);
   if(spx){await p.evaluate(s=>{const e=document.getElementById('sportsel');if(e&&e.value!==s){e.value=s;e.dispatchEvent(new Event('change'))}},spx);await p.waitForTimeout(2000);
     await p.evaluate(h=>{location.hash=h},pgx);await p.waitForTimeout(1500)}
   await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(300);
   const h=Math.min(+(process.env.MAXH||2400),await p.evaluate(()=>document.documentElement.scrollHeight));
   if(process.env.VIEWPORT)await p.screenshot({path:`${OUT}/${tag}-${pg.replace(':','_')}.png`});else await p.screenshot({path:`${OUT}/${tag}-${pg.replace(':','_')}.png`,fullPage:true,clip:{x:0,y:0,width:+(process.env.VW||390),height:h}});
   const vis=await p.evaluate(()=>{const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);return m?m.id+' chars='+m.innerText.length:'none'});console.log(tag,pg,'ok h='+h,vis);
  }
  if(process.env.MORE){await p.goto('https://rjbetzhq.com/'+tgt+'#home');await p.waitForTimeout(2500);
   const btn=await p.$('#rjbar button:last-child');if(btn){await btn.click();await p.waitForTimeout(800);await p.screenshot({path:`${OUT}/${tag}-more.png`})}}
  await ctx.close();
 }
 fs.writeFileSync(OUT+'/'+(process.env.TAG||'')+'errors.txt',errs.join('\n')||'none');console.log('ERRORS',errs.length?errs.join(' || '):'none');
 await b.close();
})();
