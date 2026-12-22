// Player detail pages: dual slider and with/without teammate filter (test only, runs in the shots Action).
const {chromium}=require('playwright');const fs=require('fs');
const root=process.cwd(),OUT=root+'/shots';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const b=await chromium.launch();const errs=[];const log=(...a)=>console.log('DETAIL',...a);
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{}'});
  let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
  const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
 const shot=async(name,sel)=>{if(sel)await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'start'});window.scrollBy(0,-70)},sel);await p.waitForTimeout(500);await p.screenshot({path:`${OUT}/detail-${name}.png`})};
 const sport=async s=>{await p.evaluate(s=>{const e=document.getElementById('sportsel');if(e.value!==s){e.value=s;e.dispatchEvent(new Event('change'))}},s);await p.waitForTimeout(1500)};
 async function check(sp){
  const info=await p.evaluate(()=>{const d=document.querySelector('.dual input');const cs=d?getComputedStyle(d):null;return{dual:!!d,bg:cs?cs.backgroundColor:null,trk:(()=>{const t=document.querySelector('.dual .trk');return t?getComputedStyle(t).backgroundColor:null})(),fill:(()=>{const t=document.querySelector('.dual .fill');return t?t.style.left+' / '+t.style.width:null})()}});log(sp,'slider',JSON.stringify(info));
  if(info.dual){const bb=await p.locator('.dual').first().boundingBox();await p.locator('.dual').first().scrollIntoViewIfNeeded();await p.evaluate(()=>{const d=document.querySelector('.dual');d.scrollIntoView({block:'center'})});await p.waitForTimeout(300);const bx=await p.locator('.dual').first().boundingBox();
    const cdp=await ctx.newCDPSession(p);const yy=bx.y+bx.height/2,x0=bx.x+12,x1=bx.x+bx.width*.35;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:yy}]});
    for(let k=1;k<=10;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*k/10,y:yy}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500);
    const v0=await p.evaluate(()=>{const d=document.querySelector('.sl');return d?d.querySelector('.lo').value+'-'+d.querySelector('.hi').value:null});log(sp,'after touch drag (lo-hi)',v0);
    const xr=bx.x+bx.width-12,x2=bx.x+bx.width*.7;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xr,y:yy}]});
    for(let k=1;k<=10;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xr+(x2-xr)*k/10,y:yy}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500);
    const v=await p.evaluate(()=>{const d=document.querySelector('.sl');return d?{lo:d.querySelector('.lo').value,hi:d.querySelector('.hi').value,lab:d.querySelector('.slh .mu').textContent,fit:[...document.querySelectorAll('.legend span')].map(x=>x.textContent).join(' | ')}:null});log(sp,'after drag',JSON.stringify(v));
    await shot(sp+'-slider','#dflt')}
  const has=await p.$('#nxtm select');log(sp,'teammate control',!!has);if(!has)return;
  const opts=await p.evaluate(()=>[...document.querySelectorAll('#nxtm option')].map(o=>o.textContent));log(sp,'teammates',JSON.stringify(opts.slice(0,8)));
  const bars=()=>p.evaluate(sp=>{const root=document.getElementById(sp==='nba'?'pdetail':sp==='nfl'?'ndetail':'nhdetail');const c=root&&root.querySelector('svg');return c?c.querySelectorAll('rect.bg,rect.br').length+' bars; '+((root.querySelector('.legend')||{}).textContent||'').slice(0,80):'no svg'},sp);
  log(sp,'bars before',await bars());
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#dn .seg, #dtn .seg')].find(x=>/all/i.test(x.textContent));if(b)b.click()});await p.waitForTimeout(600);log(sp,'bars all games',await bars());
  for(let i=1;i<opts.length;i++){await p.selectOption('#nxtm select',{index:i});await p.waitForTimeout(500);const t=await p.textContent('#nxtm p');const m=t.match(/without him (\d+)/);if(m&&+m[1]>0)break}log(sp,'with',await bars(),await p.textContent('#nxtm p'));
  await shot(sp+'-with','#nxtm');
  await p.click('#nxtm [data-w="wo"]');await p.waitForTimeout(700);log(sp,'without',await bars(),await p.textContent('#nxtm p'));
  await shot(sp+'-without','#nxtm');
 }
 await p.goto('https://rjbetzhq.com/index.html#props');await p.waitForTimeout(5000);
 const id=await p.evaluate(()=>{const c=document.querySelector('#plist article.pc[data-id]');return c?c.dataset.id:null});log('nba card',id);
 if(id){await p.evaluate(id=>window.NBAH.openDetail(id,'pts'),id);await p.waitForTimeout(2000);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#dflt .fchip')].find(x=>/rk|rank/i.test(x.textContent));if(b)b.click()});await p.waitForTimeout(800);await check('nba')}
 await sport('nfl');await p.evaluate(()=>{location.hash='nprops'});await p.waitForTimeout(2500);
 await p.evaluate(()=>{const c=document.querySelector('#nlist article.pc .ph');if(c)c.click()});await p.waitForTimeout(800);
 await p.evaluate(()=>{const o=document.querySelector('#nlist .nopen');if(o)o.click()});await p.waitForTimeout(2000);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#dflt .fchip')].find(x=>/rank/i.test(x.textContent));if(b)b.click()});await p.waitForTimeout(800);await check('nfl');
 await sport('nhl');await p.evaluate(()=>{location.hash='nhprops'});await p.waitForTimeout(2500);
 await p.evaluate(()=>{const c=document.querySelector('#nhlist article.pc .ph');if(c)c.click()});await p.waitForTimeout(800);
 await p.evaluate(()=>{const o=document.querySelector('#nhlist .nhopen');if(o)o.click()});await p.waitForTimeout(2000);await check('nhl');
 fs.writeFileSync(OUT+'/detail-errors.txt',errs.join('\n')||'none');log('ERRORS',errs.length?errs.join(' || '):'none');await b.close();
})();
