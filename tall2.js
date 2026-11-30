const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});let errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/beta/#home');await p.waitForFunction(()=>!document.getElementById('bootmsg'),{timeout:30000});await p.waitForTimeout(800);
const G=await p.evaluate(()=>NAV2.G);let bad=0,tot=0;
for(const sp of ['nba','nfl','nhl']){await p.evaluate(s=>NBAH.setSport(s),sp);await p.waitForTimeout(300);
 for(const g of Object.keys(G))for(const [pg,l] of G[g][sp]){errs=[];await p.evaluate(h=>location.hash=h,pg);await p.waitForTimeout(pg==='roi'||pg==='nhroi'||pg==='check'||pg==='ev'?2500:500);tot++;
  const r=await p.evaluate(h=>{const e=document.getElementById('pg-'+h);return{shown:!!e&&!e.hidden,hash:location.hash,len:e?e.innerText.length:0,wide:document.documentElement.scrollWidth>window.innerWidth+2}},pg);
  if(!r.shown||errs.length||r.len<80||r.wide){bad++;console.log('PROBLEM',sp,g,pg,JSON.stringify(r),errs.slice(0,2).join(' | '))}}}
console.log('checked',tot,'problems',bad);await b.close()})();
