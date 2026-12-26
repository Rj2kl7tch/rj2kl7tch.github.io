// One swipe = one card (Dec 26). Chromium: real touch input. WebKit: made-up touch events (Playwright has no real touch there).
const cp=require('child_process'),fs=require('fs');const {chromium,webkit}=require('playwright');const sp=process.env.GP||'nba',REF=process.env.SITEREF||'main',root='/tmp/site-s1-'+sp,OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const [hash,list,det]={nba:['props','plist','pdetail'],nfl:['nprops','nlist','ndetail'],nhl:['nhprops','nhlist','nhdetail']}[sp];
(async()=>{const run=async(eng,w)=>{const wk=eng==='webkit',T=[sp,eng,w].join(' '),errs=[],b=await(wk?webkit:chromium).launch();try{
  const ctx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(6000);
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));const cdp=wk?null:await ctx.newCDPSession(p);
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash,{timeout:30000});await p.waitForTimeout(3500);
  if(sp==='nhl'){await p.tap('#nhmseg .mk:nth-child(2)');await p.waitForTimeout(600)}
  await p.evaluate(l=>document.querySelector('#'+l+' article.pc .ph').click(),list);await p.waitForTimeout(700);
  if(sp==='nhl'&&!(await p.$('.rst'))){await p.evaluate(()=>{const o=document.querySelector('#nhlist .nhopen');o&&o.click()});await p.waitForTimeout(600)}
  if(sp==='nfl'&&!(await p.$('.rst'))){await p.evaluate(()=>{const o=document.querySelector('#nlist .nopen');o&&o.click()});await p.waitForTimeout(600)}
  await p.waitForTimeout(900);
  const st=()=>p.evaluate(()=>{const t=document.querySelector('.rst'),R=t.getBoundingClientRect(),C=[...document.querySelectorAll('.rsc')].filter(c=>!c.hidden),i=[...document.querySelectorAll('.rsd button')].findIndex(b=>b.classList.contains('on')),r=C[i].getBoundingClientRect();return{on:i,off:+(r.left-R.left).toFixed(2),cut:+(r.right-R.right).toFixed(2),h:Math.round(R.height),card:Math.round(r.height),y:Math.round(scrollY),x:Math.round(scrollX),below:Math.round(document.querySelector('.rsd').getBoundingClientRect().top)}});
  const n=await p.evaluate(()=>document.querySelectorAll('.rsd button').length);
  await p.evaluate(()=>{const r=document.querySelector('.rst').getBoundingClientRect();scrollTo(0,scrollY+r.top-300)});await p.waitForTimeout(300);
  const touch=async(type,x,y)=>wk?p.evaluate(([type,x,y])=>{const k={touchStart:'touchstart',touchMove:'touchmove',touchEnd:'touchend'}[type];if(k==='touchstart')window.__t=document.elementFromPoint(x,y);const e=new Event(k,{bubbles:true,cancelable:true});const pt=[{identifier:1,target:window.__t,clientX:x,clientY:y}];Object.defineProperty(e,'touches',{value:k==='touchend'?[]:pt});Object.defineProperty(e,'changedTouches',{value:pt});window.__t.dispatchEvent(e)},[type,x,y]):cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const swipe=async(dx,dy,ms,steps=6,wait=700)=>{const x0=dx<0?w-60:60,y0=340,H=[];const a=await st();await touch('touchStart',x0,y0);for(let i=1;i<=steps;i++){await touch('touchMove',x0+dx*i/steps,y0+dy*i/steps);if(ms)await p.waitForTimeout(ms/steps);H.push(await st())}
    await touch('touchEnd',x0+dx,y0+dy);if(!wait)return;
    const G=[];for(let i=0;i<10;i++){G.push((await st()).h);await p.waitForTimeout(40)}await p.waitForTimeout(wait);const z=await st();
    const still=H.every(q=>q.h===a.h&&q.below===a.below&&q.y===a.y);const mono=G.every((v,i)=>!i||(z.h>=a.h?v>=G[i-1]-1:v<=G[i-1]+1));
    return{from:a.on,to:z.on,off:z.off,cut:z.cut,fits:Math.abs(z.h-z.card)<=1,still,mono,pageY:z.y-a.y}};
  const ok=(tag,r,want)=>L(T,(r.to===want&&Math.abs(r.off)<.6&&Math.abs(r.cut)<.6&&r.fits&&r.still&&r.mono)?'OK  ':'BAD ',tag,JSON.stringify(r));
  const last=n-1;L(T,'cards',n,JSON.stringify(await st()));
  for(let k=0;k<4;k++){ok('hard flick left',await swipe(-250,10,30,3),Math.min(last,k+1))}
  for(let k=0;k<4;k++){ok('hard flick right',await swipe(250,-10,30,3),Math.max(0,last-1-k))}
  ok('slow long left',await swipe(-w+100,5,600,12),Math.min(last,1));ok('short slow left (goes back)',await swipe(-40,3,700,10),Math.min(last,1));ok('slow right',await swipe(200,3,500,10),0);
  await swipe(-200,4,30,3,0);await p.waitForTimeout(110);{const r=await swipe(-200,4,30,3);L(T,(r.to===Math.min(last,2)&&Math.abs(r.off)<.6)?'OK  ':'BAD ','two quick flicks',JSON.stringify(r))}
  await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/s1-${sp}-${eng}-${w}-last.png`});ok('one back',await swipe(200,4,60,4),Math.min(last,2)-1);await p.screenshot({path:`${OUT}/s1-${sp}-${eng}-${w}-mid.png`});
  if(!wk){const a=await st(),x=w/2;await touch('touchStart',x,340);for(let i=1;i<=8;i++){await touch('touchMove',x-3,340-i*20);await p.waitForTimeout(16)}await touch('touchEnd');await p.waitForTimeout(800);const z=await st();L(T,z.y>a.y&&z.on===a.on&&Math.abs(z.off)<.6?'OK  ':'BAD ','up swipe scrolls the page, card kept',a.y,z.y)}
  await p.evaluate(()=>document.querySelector('.rsd button').click());await p.waitForTimeout(600);let q=await st();L(T,q.on===0&&!q.off?'OK  ':'BAD ','dot',JSON.stringify(q));
  await p.setViewportSize({width:w+40,height:844});await p.waitForTimeout(600);await p.evaluate(()=>document.querySelectorAll('.rsd button')[1].click());await p.waitForTimeout(600);await p.setViewportSize({width:w,height:844});await p.waitForTimeout(600);q=await st();L(T,q.on===1&&Math.abs(q.off)<.6&&Math.abs(q.cut)<.6?'OK  ':'BAD ','resize keeps card',JSON.stringify(q));
  await p.evaluate(()=>document.querySelector('.granges button').click());await p.waitForTimeout(500);q=await st();L(T,q.on===1&&Math.abs(q.off)<.6?'OK  ':'BAD ','after L5 redraw',JSON.stringify(q));
  await p.focus('.rst');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(500);q=await st();L(T,q.on===0?'OK  ':'BAD ','arrow key',q.on);
  }catch(e){L(T,'CRASH',e.message.slice(0,300))}L(T,'page errors',errs.length?[...new Set(errs)].join(' | '):'none');await b.close()};
 await Promise.all([run('webkit',390),run('chromium',390),run('chromium',360)]);fs.writeFileSync(OUT+'/s1-log-'+sp+'.txt',log.join('\n'))})();
