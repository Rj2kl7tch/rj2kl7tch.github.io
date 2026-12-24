// Home > Injury boost > See all: real click/tap on NBA, NFL, NHL at laptop and phone size, Back to Home, and every other visible data-go button on Home.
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
  await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(7000);
  const st=()=>p.evaluate(()=>{const v=[...document.querySelectorAll('main.page')].filter(x=>!x.hidden);const o=document.getElementById('injout');return{hash:location.hash,page:v.map(x=>x.id).join(),sport:document.getElementById('sportsel').value,cards:o&&o.offsetParent?o.querySelectorAll('.ibx').length:0,first:o&&o.offsetParent?o.innerText.replace(/\s+/g,' ').slice(0,110):'',homeSection:!!v.find(x=>{const q=x.querySelector('.ibhome');return q&&q.offsetParent})}});
  const go=async l=>{if(ph)await l.tap({timeout:8000});else await l.click({timeout:8000});await p.waitForTimeout(1500)};
  const btn=p.locator('main.page:not([hidden]) .ibmore');
  if(!await btn.count()){L(T,'NO INJURY BOOST SECTION',JSON.stringify(await st()));await ctx.close();continue}
  try{await go(btn);const a=await st();L(T,a.hash==='#injimp'&&a.page==='pg-injimp'?'OPENS':'DOES NOTHING',JSON.stringify(a));
   await p.screenshot({path:`${OUT}/seeall-${REF==='main'?'old':'fix'}-${w}-${sp}.png`});
   if(a.hash==='#injimp'){await p.goBack();await p.waitForTimeout(1500);const k=await st();L(T,'BACK',k.page==='pg-'+home&&k.homeSection?'ok':'BAD',JSON.stringify(k));
    await go(btn);L(T,'AGAIN',(await st()).page);await p.goBack();await p.waitForTimeout(1000);
    // sport switched from Home without reloading, then See all
    const o=sp==='nba'?'nhl':'nba';await p.evaluate(s=>{const e=document.getElementById('sportsel');e.value=s;e.dispatchEvent(new Event('change',{bubbles:true}))},o);await p.waitForTimeout(1500);
    if(await btn.count()){await go(btn);const q=await st();L(T,'SWITCH to '+o,q.page==='pg-injimp'&&q.sport===o?'ok':'BAD',JSON.stringify(q))}else L(T,'SWITCH to '+o,'no section')}
  }catch(e){L(T,'ERR',e.message.split('\n')[0])}
  // other buttons on Home that lead somewhere
  if(REF!=='main'){await p.evaluate(s=>{const e=document.getElementById('sportsel');e.value=s;e.dispatchEvent(new Event('change',{bubbles:true}))},sp);await p.waitForTimeout(1200);
   const gos=await p.evaluate(()=>[...document.querySelectorAll('main.page:not([hidden]) [data-go],main.page:not([hidden]) [data-go2]')].filter(x=>x.offsetParent&&!x.classList.contains('ibmore')).map(x=>[x.dataset.go||x.dataset.go2,x.innerText.replace(/\s+/g,' ').slice(0,40)]));
   L(T,'other links on Home',JSON.stringify(gos));
   for(const [g,t] of gos){await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(800);try{await go(p.locator(`main.page:not([hidden]) [data-go="${g}"]:visible,main.page:not([hidden]) [data-go2="${g}"]:visible`).first());L(T,'  ',t,'->',(await st()).hash)}catch(e){L(T,'  ',t,'ERR',e.message.split('\n')[0])}}}
  L(T,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}}
 fs.writeFileSync(OUT+'/seeall-log.txt',log.join('\n'));await b.close()})();
