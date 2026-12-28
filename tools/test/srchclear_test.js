// Picking a new game clears a leftover player search (Dec 28): iPhone WebKit 390 + laptop Chromium 1366, NBA/NFL/NHL. Live main is run too, to show the old problem.
const cp=require('child_process');const {chromium,webkit}=require('playwright');const fs=require('fs');const REF=process.env.SITEREF||'main',OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
const roots={};for(const r of [...new Set([REF,'main'])]){roots[r]='/tmp/site-sc'+(process.env.SCTAG||'')+'-'+r;cp.execFileSync('git',['clone','-q','--depth','1','-b',r,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',roots[r]])}
const C=[['nba','props','plist','pgame','psort','psearch','pcount'],['nfl','nprops','nlist','ngame','nsort','nsearch','ncount'],['nhl','nhprops','nhlist','nhgame','nhsort','nhsearch','nhcount']];
(async()=>{const br={w:await webkit.launch(),c:await chromium.launch()};const jobs=[];
 for(const ref of Object.keys(roots))for(const [sp,hash,list,sid,sort,srch,cnt] of C)for(const w of ref===REF?[390,1366]:[390])if(!process.env.SCSP||sp===process.env.SCSP)jobs.push((async()=>{const T=[ref,sp,w].join(' '),ph=w<1000,errs=[],root=roots[ref];const ok=(n,c,...x)=>L(T,c?'OK  ':'FAIL',n,...x);
  try{const ctx=await br[ph?'w':'c'].newContext({viewport:{width:w,height:ph?844:900},deviceScaleFactor:ph?2:1,isMobile:ph,hasTouch:ph,serviceWorkers:'block'});ctx.setDefaultTimeout(8000);
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash,{timeout:30000});await p.waitForTimeout(4000);if(sp==='nhl'){await p.click('#nhmseg .mk:nth-child(2)');await p.waitForTimeout(500)}
  const g=`#${sid} + .gpk`,tap=s=>ph?p.tap(s):p.click(s),N=async()=>parseInt(await p.innerText('#'+cnt)),row=i=>`${g} .gpk-o:nth-child(${i+2})`,Q=()=>p.inputValue('#'+srch);
  const menu=async(...is)=>{await tap(g+' .gpk-b');for(const i of is)await tap(i<0?`${g} .gpk-o:nth-child(1)`:row(i));if(ph)await tap(g+' .gpk-d');else await p.keyboard.press('Escape');await p.waitForTimeout(200)};
  const type=async t=>{await p.fill('#'+srch,'');await p.type('#'+srch,t);await p.waitForTimeout(300)};
  const first=()=>p.evaluate(l=>document.querySelector('#'+l+' article.pc').dataset.id.split('|').sort((a,b)=>b.length-a.length)[0],list);
  const ng=await p.evaluate(i=>document.getElementById(i).options.length-1,sid),all=await N(),solo=[];
  for(let i=0;i<ng;i++){await menu(i);solo.push([await N(),i,await N()?await p.evaluate(l=>document.querySelector('#'+l+' article.pc .nm').textContent.trim(),list):'']);await menu(i)}
  if(ng===1){L(T,'one game only, all',all);await type('Paul');ok('leftover name hides everyone',(await N())===0,await N());await menu(0);ok('picking the game clears it',(await Q())===''&&(await N())===solo[0][0],`box="${await Q()}" count=${await N()}`);if(ph)await p.screenshot({path:`${OUT}/sc-${ref}-${sp}.png`});await ctx.close();L(T,errs.length?'FAIL':'OK  ','page errors',errs.join(' | ')||'none');return}
  const [A,B]=solo.slice().sort((a,b)=>b[0]-a[0]);
  await p.evaluate(()=>scrollTo(0,0));
  // a real name from game B's list, found through the card itself
  await menu(B[1]);const nameB=await first();await menu(B[1]);await menu(A[1]);const nameA=await first();await menu(A[1]);
  L(T,'games',ng,'all',all,'A',A.join('/'),'B',B.join('/'),'names',nameA,'|',nameB);
  await type(nameA);const s1=await N();ok('name typed with all games',s1>=1&&s1<all,s1);
  await tap(g+' .gpk-b');await tap(row(B[1]));await p.waitForTimeout(200);if(ph)await p.screenshot({path:`${OUT}/sc-${ref}-${sp}-open.png`});await tap(g+' .gpk-d');await p.waitForTimeout(300);
  ok('new game clears it, game shows',(await Q())===''&&(await N())===B[0],`box="${await Q()}" count=${await N()} want ${B[0]}`);
  await p.evaluate(()=>scrollTo(0,0));if(ph)await p.screenshot({path:`${OUT}/sc-${ref}-${sp}.png`});
  if(ref===REF){
  await type(nameB);let n=await N();ok('typing after picking searches inside the game',n>=1&&n<B[0]&&(await Q())===nameB,n);
  await type(nameA);ok('name from the other game finds nobody here',(await N())===0,await N());
  await type(nameB);await p.evaluate(()=>dispatchEvent(new Event('rjodds')));await p.waitForTimeout(900);
  ok('odds refresh keeps the typing',(await Q())===nameB&&(await N())===n&&await p.evaluate(i=>document.activeElement&&document.activeElement.id===i,srch),`box="${await Q()}"`);
  await p.selectOption('#'+sort,{index:1});ok('sort keeps it',(await Q())===nameB&&(await N())===n);
  await menu(A[1]);ok('adding a 2nd game clears it',(await Q())===''&&(await N())===A[0]+B[0],await N(),'want',A[0]+B[0]);
  await type(nameB);n=await N();await menu(A[1]);ok('unticking a game keeps it',(await Q())===nameB&&(await N())>=1,await N());
  await menu(-1);ok('All games keeps it',(await Q())===nameB&&(await N())>=1,await N());
  await p.fill('#'+srch,'');await p.waitForTimeout(200);ok('back to everyone',(await N())===all,await N());
  const side=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);ok('no sideways scroll',!side)}
  await ctx.close()}catch(e){L(T,'FAIL CRASH',e.message.slice(0,400))}
  L(T,errs.length?'FAIL':'OK  ','page errors',errs.length?[...new Set(errs)].join(' | '):'none')})());await Promise.all(jobs);
 fs.writeFileSync(OUT+'/sc-log'+(process.env.SCTAG||'')+'.txt',log.join('\n'));await br.w.close();await br.c.close()})();
