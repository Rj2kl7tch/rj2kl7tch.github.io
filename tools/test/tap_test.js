// Tap-the-name test, phone size: scroll a props list, pick a matchup filter, tap a player's name, check the graph page
// (same stat and line, card stats / alerts / backtest block), go Back and check the spot, filter and stat tab held. Then Table view row tap.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-tap-'+Date.now();
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();
 const run=async(sp,hash,list,det,stat,want)=>{const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter',s==='nba'?'g':'all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
  // pick a stat tab
  if(stat){await p.evaluate(s=>{const b=[...document.querySelectorAll('.mk')].find(x=>x.offsetParent&&x.textContent.trim()===s);if(b)b.click()},stat);await p.waitForTimeout(1200)}
  const st0=await p.evaluate(l=>({chev:document.querySelectorAll('#'+l+' .chev').length,mu:(document.querySelector('.rbmf button.on')||{}).textContent,tab:(([...document.querySelectorAll('.mk.on')].find(x=>x.offsetParent)||{}).textContent),n:[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent).length}),list);
  L(sp,'list',JSON.stringify(st0));
  const idx=await p.evaluate(([l,w])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);let i=w?cs.findIndex(c=>c.innerText.includes(w)):-1;if(i<0)i=Math.min(4,cs.length-1);const c=cs[i];c.scrollIntoView({block:'center'});c.dataset.tt='1';return i},[list,want]);
  await p.waitForTimeout(500);
  // stepper on the card must NOT open the page
  const lnBefore=await p.$eval('#'+list+' article.pc[data-tt] .lnbox span',e=>e.innerText.replace(/\s+/g,' '));
  await p.click('#'+list+' article.pc[data-tt] .lnbox .st[data-d^="-"]');await p.waitForTimeout(700);
  const after=await p.evaluate(([l,d])=>({det:!document.getElementById(d).hidden,ln:(document.querySelector('#'+l+' article.pc[data-tt] .lnbox span')||{}).innerText}),[list,det]);
  L(sp,'stepper tap: page opened?',after.det,'line',lnBefore,'->',(after.ln||'').replace(/\s+/g,' '));
  if(!(await p.$('#'+list+' article.pc[data-tt]'))){await p.evaluate(([l,i])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);cs[i].dataset.tt='1';cs[i].scrollIntoView({block:'center'})},[list,idx]);await p.waitForTimeout(300)}
  const card=await p.evaluate(l=>{const c=document.querySelector('#'+l+' article.pc[data-tt]');return{name:c.querySelector('.nm').innerText,line:c.querySelector('.lnbox span').innerText.replace(/\s+/g,' ')}},list);
  await p.evaluate(l=>{const c=document.querySelector('#'+l+' article.pc[data-tt]');window.__tn=c.querySelector('.nm').innerText;window.__tt=Math.round(c.getBoundingClientRect().top);try{sessionStorage.setItem('tn',window.__tn);sessionStorage.setItem('tt',window.__tt)}catch(e){}},list);
  const y0=await p.evaluate(()=>scrollY);await p.screenshot({path:`${OUT}/tap-${sp}-list.png`});
  await p.tap('#'+list+' article.pc[data-tt] .nm');await p.waitForTimeout(2500);
  const d=await p.evaluate(dd=>{const e=document.getElementById(dd);const q=e.querySelector('.rbql');const li=e.querySelector('input[type=number]');const ln=e.querySelector('.lnbox span');
    return{open:!e.hidden,y:scrollY,nm:(e.querySelector('.nm,h2')||{}).innerText,tab:((e.querySelector('.mk.on')||{}).textContent),line:li?li.value:ln?ln.innerText.replace(/\s+/g,' '):null,
     ql:q?{bt:(q.querySelector('.btb')||{}).innerText,alert:(q.querySelector('.alrt')||{}).innerText,cells:[...q.querySelectorAll('.grid4 > div,.evgrid > div')].map(x=>x.innerText.replace(/\s+/g,' '))}:null}},det);
  L(sp,'tapped',JSON.stringify(card),'=>',JSON.stringify(d));
  await p.evaluate(dd=>{const q=document.querySelector('#'+dd+' .rbql');if(q)q.scrollIntoView({block:'start'})},det);await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/tap-${sp}-page.png`});
  // Back
  await p.evaluate(()=>{window.__ys=[];const t0=performance.now();addEventListener('scroll',()=>window.__ys.push(Math.round(performance.now()-t0)+':'+Math.round(scrollY)+(new Error().stack.split('\n').slice(2,4).join('|').replace(/https:\/\/rjbetzhq.com\//g,'').slice(0,160))))});
  L(sp,'before back y',await p.evaluate(()=>scrollY),'saved',await p.evaluate(()=>{try{return JSON.stringify({nba:window.NBAH&&0})}catch(e){return''}}));
  await p.evaluate(dd=>{const e=document.getElementById(dd);const bk=e.querySelector('#dback,#ndback,#nhback');window.__oy=scrollY;const o=window.scrollTo;window.scrollTo=function(a,b){window.__ys.push('scrollTo('+a+','+b+')');return o.apply(window,arguments)};bk.click()},det);await p.waitForTimeout(1200);
  L(sp,'scroll trace',await p.evaluate(()=>window.__ys.slice(0,14).join(' ;; ')));
  const back=await p.evaluate(([l,dd])=>({list:!document.getElementById(dd).hidden?'detail still open':'list',y:scrollY,mu:(document.querySelector('.rbmf button.on')||{}).textContent,tab:(([...document.querySelectorAll('.mk.on')].find(x=>x.offsetParent)||{}).textContent),cardInView:(()=>{const c0=[...document.querySelectorAll('#'+l+' article.pc')].find(x=>x.offsetParent&&x.querySelector('.nm').innerText===window.__tn);if(c0){const r=c0.getBoundingClientRect();return window.__tn+' top '+Math.round(r.top)+' (was '+window.__tt+')'}const c=document.querySelector('#'+l+' article.pc[data-tt]')||[...document.querySelectorAll('#'+l+' article.pc')].find(x=>x.querySelector('.nm')&&x.querySelector('.nm').innerText===window.__nm);if(!c)return'card gone';const r=c.getBoundingClientRect();return Math.round(r.top)+'..'+Math.round(r.bottom)})()}),[list,det]);
  L(sp,'back: y before',y0,JSON.stringify(back));await p.screenshot({path:`${OUT}/tap-${sp}-back.png`});
  // Table view row
  await p.evaluate(()=>{const b=[...document.querySelectorAll('.rbview button')].find(x=>x.offsetParent&&x.dataset.v==='table');if(b)b.click()});await p.waitForTimeout(1200);
  const tr=await p.$('.rbtab:not([hidden]) tbody tr, .rbt tbody tr');if(tr){const nm=await tr.$eval('.rbp b',e=>e.innerText);await tr.evaluate(e=>e.scrollIntoView({block:'center'}));await (await tr.$('.rbp b')).tap();await p.waitForTimeout(2000);
    const t=await p.evaluate(dd=>{const e=document.getElementById(dd);return{open:!e.hidden,nm:(e.querySelector('.nm,h2')||{}).innerText}},det);L(sp,'table row',nm,'=>',JSON.stringify(t))}else L(sp,'no table rows');
  await p.evaluate(()=>{try{localStorage.setItem('rjb_props_view','cards')}catch(e){}});
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()};
 await run('nba','props','plist','pdetail','Pts','TOR');await run('nhl','nhprops','nhlist','nhdetail','','');await run('nfl','nprops','nlist','ndetail','','');
 fs.writeFileSync(OUT+'/tap-log.txt',log.join('\n'));await b.close()})();
