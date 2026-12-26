// Pick-several games menu (Dec 26): iPhone WebKit 390/360 + laptop Chromium 1366, NBA/NFL/NHL. Counts are checked against the data.
const cp=require('child_process');cp.execSync('npx playwright install --with-deps webkit >/dev/null 2>&1');
const {chromium,webkit}=require('playwright');const fs=require('fs');const REF=process.env.SITEREF||'main',root='/tmp/site-gp',OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const C=[['nba','props','plist','pgame','psort','psearch','pcount','#mkts'],['nfl','nprops','nlist','ngame','nsort','nsearch','ncount','#nmseg'],['nhl','nhprops','nhlist','nhgame','nhsort','nhsearch','nhcount','#nhmseg']];
(async()=>{const br={w:await webkit.launch(),c:await chromium.launch()};
 for(const [sp,hash,list,sid,sort,srch,cnt,tabs] of C)for(const w of [390,360,1366]){const T=sp+' '+w,ph=w<1000,errs=[];
  try{const ctx=await br[ph?'w':'c'].newContext({viewport:{width:w,height:ph?844:900},deviceScaleFactor:ph?3:1,isMobile:ph,hasTouch:ph,serviceWorkers:'block'});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(4000);
  const g=`#${sid} + .gpk`,tap=s=>ph?p.tap(s):p.click(s),N=async()=>parseInt(await p.innerText('#'+cnt)),row=i=>`${g} .gpk-o:nth-child(${i+2})`;
  const teams=()=>p.evaluate(l=>[...new Set([...document.querySelectorAll('#'+l+' article.pc')].map(c=>c.dataset.id.split('|').find(x=>/^[A-Z]{2,3}$/.test(x))))].sort().join(','),list);
  const games=await p.evaluate(i=>[...document.getElementById(i).options].slice(1).map(o=>o.textContent),sid);const all=await N();
  L(T,'games',games.length,'all count',all,'label',await p.innerText(g+' .gpk-b'));
  if(ph)await p.screenshot({path:`${OUT}/gp-${sp}-${w}-closed.png`});
  await tap(g+' .gpk-b');await p.waitForTimeout(300);
  // each game alone, then all again
  const solo=[];for(let i=0;i<games.length;i++){await tap(row(i));solo.push(await N());await tap(row(i))}
  L(T,'each game alone',solo.join('+'),'=',solo.reduce((a,b)=>a+b,0),'vs all',all,'after unticking all',await N());
  const pick=solo.map((n,i)=>[n,i]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>a-b);
  for(const i of pick)await tap(row(i));const want=pick.reduce((a,i)=>a+solo[i],0);
  L(T,'picked',pick.map(i=>games[i]).join(' / '),'count',await N(),'want',want,(await N())===want?'OK':'WRONG','label',await p.innerText(g+' .gpk-b'),'teams',await teams());
  await p.evaluate(s=>{document.querySelector(s).scrollTop=0},g+' .gpk-l');await p.waitForTimeout(200);await p.screenshot({path:`${OUT}/gp-${sp}-${w}-open.png`});
  const box=await p.evaluate(s=>{const r=document.querySelector(s+' .gpk-p').getBoundingClientRect(),d=document.querySelector(s+' .gpk-d').getBoundingClientRect(),h=document.elementFromPoint(d.x+d.width/2,d.y+d.height/2);const l=document.querySelector(s+' .gpk-l');return{x:r.x,y:Math.round(r.y),b:Math.round(r.bottom),w:Math.round(r.width),doneOnTop:h&&h.className,scroll:l.scrollHeight>l.clientHeight,side:document.documentElement.scrollWidth>innerWidth}},g);L(T,'menu',JSON.stringify(box));
  if(ph){await tap(g+' .gpk-d')}else await p.keyboard.press('Escape');L(T,'closed',await p.isHidden(g+' .gpk-p'));
  // other filters keep the picks
  await p.selectOption('#'+sort,{index:1});L(T,'sort changed',await N(),'teams',await teams());
  await tap(tabs+' .mk:nth-child(2)');await p.waitForTimeout(500);L(T,'stat tab 2',await N(),'label',await p.innerText(g+' .gpk-b'),'teams',await teams());await tap(tabs+' .mk:nth-child(1)');await p.waitForTimeout(400);L(T,'back to tab 1',await N(),(await N())===want?'OK':'WRONG');
  await p.waitForTimeout(500);await tap('.rbmf:not([hidden]) button[data-f="g"]');await p.waitForTimeout(1500);L(T,'Good filter',await p.innerText('.rbmf:not([hidden]) .rbmfn'),'teams',await teams());await tap('.rbmf:not([hidden]) button[data-f="all"]');await p.waitForTimeout(500);
  await tap('.rbview:not([hidden]) button[data-v="table"]');await p.waitForTimeout(2500);L(T,'table rows',await p.evaluate(()=>{const t=[...document.querySelectorAll('.rbtab')].find(x=>!x.hidden);return t?t.querySelectorAll('tbody tr').length:'none'}));await tap('.rbview:not([hidden]) button[data-v="cards"]');await p.waitForTimeout(600);
  await p.fill('#'+srch,'an');await p.waitForTimeout(400);L(T,'search "an"',await N(),'teams',await teams());await p.fill('#'+srch,'');await p.waitForTimeout(300);
  await p.evaluate(()=>dispatchEvent(new Event('rjodds')));await p.waitForTimeout(800);L(T,'after odds redraw',await N(),'label',await p.innerText(g+' .gpk-b'));
  await p.screenshot({path:`${OUT}/gp-${sp}-${w}-picked.png`});
  // open a player and come back
  await tap('#'+list+' article.pc .ph .nm').catch(e=>L(T,'open fail',e.message.slice(0,90)));await p.waitForTimeout(1200);L(T,'player open, list hidden',!(await p.isVisible('#'+list)));await p.goBack().catch(()=>{});await p.waitForTimeout(1200);L(T,'back: list',await p.isVisible('#'+list),'label',await p.innerText(g+' .gpk-b').catch(()=>'-'));
  if(!(await p.isVisible('#'+list))){await p.evaluate(()=>{const b=[...document.querySelectorAll('main.page:not([hidden]) button')].find(b=>/back|‹|←/i.test(b.innerText)&&b.offsetParent);b&&b.click()});await p.waitForTimeout(900);L(T,'back button: list',await p.isVisible('#'+list),await p.innerText(g+' .gpk-b').catch(()=>'-'))}
  await tap(g+' .gpk-b');await tap(g+' .gpk-o:nth-child(1)');L(T,'All games',await N(),(await N())===all?'OK':'WRONG',await p.innerText(g+' .gpk-b'));
  await p.mouse.click(w-10,ph?30:850);await p.waitForTimeout(200);L(T,'tap outside closes',await p.isHidden(g+' .gpk-p'));
  await ctx.close()}catch(e){L(T,'CRASH',e.message.slice(0,400))}
  L(T,'page errors',errs.length?[...new Set(errs)].join(' | '):'none')}
 fs.writeFileSync(OUT+'/gp-log.txt',log.join('\n'));await br.w.close();await br.c.close()})();
