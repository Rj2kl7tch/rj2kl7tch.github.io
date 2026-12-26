// TD Finder pick-several games menu, plus a quick look that the props menus still work. Phone WebKit + laptop Chromium.
const cp=require('child_process'),fs=require('fs');const {chromium,webkit}=require('playwright');const root='/tmp/site-td',OUT=process.cwd()+'/shots',log=[];const L=(...a)=>{console.log(...a);log.push(a.join(' '))};
cp.execFileSync('git',['clone','-q','--depth','1','-b',process.env.SITEREF||'main','https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
(async()=>{const br={w:await webkit.launch(),c:await chromium.launch()};
 await Promise.all([[390,'direct'],[360,'tab'],[1366,'tab']].map(async([w,how])=>{const T='td '+w,ph=w<1000,errs=[];try{
  const ctx=await br[ph?'w':'c'].newContext({viewport:{width:w,height:844},deviceScaleFactor:ph?3:1,isMobile:ph,hasTouch:ph});ctx.setDefaultTimeout(8000);
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{localStorage.setItem('sport','nfl');localStorage.setItem('rjb_props_view','cards')});
  await p.goto('https://rjbetzhq.com/#'+(how==='direct'?'td':'nprops'),{timeout:30000});await p.waitForTimeout(3500);
  if(how==='tab'){await p.getByText('TD Finder',{exact:true}).locator('visible=true').first().click();await p.waitForTimeout(1000)}
  const g='#tdg + .gpk',tap=s=>ph?p.tap(s):p.click(s),N=async()=>+(await p.innerText('#tdbody>p.mu')).match(/(\d+) players/)[1],row=i=>`${g} .gpk-o:nth-child(${i+2})`,teams=()=>p.evaluate(()=>[...new Set([...document.querySelectorAll('#tdbody .tdc .mu')].map(e=>e.textContent.split(' · ')[0]))].sort().join(','));
  const names=await p.evaluate(()=>[...document.getElementById('tdg').options].slice(1).map(o=>o.textContent)),all=await N();L(T,'games',names.length,'all',all,await p.innerText(g+' .gpk-b'),'menus',await p.evaluate(()=>document.querySelectorAll('#tdout .gpk').length));
  await tap(g+' .gpk-b');const solo=[];for(let i=0;i<names.length;i++){await tap(row(i));solo.push(await N());await tap(row(i))}
  L(T,'each alone',solo.join('+'),'=',solo.reduce((a,b)=>a+b,0),solo.reduce((a,b)=>a+b,0)===all?'OK':'WRONG');
  for(const i of [1,3,4])await tap(row(i));const want=solo[1]+solo[3]+solo[4];L(T,'picked',[1,3,4].map(i=>names[i]).join(' / '),await N(),await N()===want?'OK':'WRONG','still open',await p.isVisible(g+' .gpk-p'),'teams',await teams());
  await p.evaluate(s=>{document.querySelector(s).scrollTop=0},g+' .gpk-l');await p.screenshot({path:`${OUT}/td-${w}-open.png`});await tap(g+' .gpk-d');await p.waitForTimeout(200);await p.screenshot({path:`${OUT}/td-${w}-picked.png`});
  await tap('#tdbody [data-tdp="RB"]');const rb=await N();L(T,'RB only',rb,'label',await p.innerText(g+' .gpk-b'),'teams',await teams(),rb<want?'OK':'WRONG');await tap('#tdbody [data-tdp="all"]');
  await p.evaluate(()=>location.hash='nprops');await p.waitForTimeout(700);await tap('#ngame + .gpk .gpk-b');await tap('#ngame + .gpk .gpk-o:nth-child(3)');await tap('#ngame + .gpk .gpk-o:nth-child(5)');L(T,'props menu',await p.innerText('#ngame + .gpk .gpk-b'),await p.innerText('#ncount'));await tap('#ngame + .gpk .gpk-d');
  await p.evaluate(()=>location.hash='td');await p.waitForTimeout(700);L(T,'back on TD Finder',await N()===want?'OK':'WRONG',await p.innerText(g+' .gpk-b'));
  await tap(g+' .gpk-b');await tap(g+' .gpk-o:nth-child(1)');L(T,'All games',await N()===all?'OK':'WRONG',await p.innerText(g+' .gpk-b'));L(T,'sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await ctx.close()
  }catch(e){L(T,'CRASH',e.message.slice(0,300))}L(T,'page errors',errs.length?errs.join(' | '):'none')}));
 fs.writeFileSync(OUT+'/td-log.txt',log.join('\n'));await br.w.close();await br.c.close()})();
