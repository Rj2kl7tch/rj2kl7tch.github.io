// Draggable graph line: real touch drag at iPhone size (CDP touch events), one player per sport.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-dr-'+Date.now();const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
(async()=>{const b=await chromium.launch();
 for(const [sp,hash,list,det,want] of [['nba','props','plist','pdetail','DAL'],['nfl','nprops','nlist','ndetail','MIN'],['nhl','nhprops','nhlist','nhdetail','SJS']]){
  const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));const cdp=await ctx.newCDPSession(p);
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
  const card=await p.evaluate(([l,w])=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);const c=cs.find(x=>x.innerText.includes(w))||cs[0];if(!c){const P=window.NHLH.HD.players.find(p=>/Celebrini|Kucherov|McDavid/.test(p.n));window.NHLH.open(P.t+'|'+P.n,'sog');return{n:P.n,ln:'no card today'}}const ln=c.querySelector('.lnbox span').innerText.replace(/\s+/g,' ');c.querySelector('.ph').click();return{n:c.querySelector('.nm').innerText,ln}},[list,want]);
  await p.waitForTimeout(2500);
  const st=async tag=>{const r=await p.evaluate(d=>{const s=document.querySelector('#'+d+' .prochart[data-sp]');if(!s)return{none:1};const I=s.dataset,l=+I.line,side=I.side,G=[...s.querySelectorAll('.pcg')].filter(g=>g.dataset.on!=='0').map(g=>+g.dataset.v),hit=v=>side==='Under'?v<l:v>l;
     const box=document.getElementById(d);const s3=[...box.querySelectorAll('.stat3 > div')].find(x=>/hit rate/i.test(x.innerText));const hr=box.querySelector('.hit .hr');
     const LY=s.querySelector('line.pcll:last-of-type')||s.querySelector('.pcll'),ly=LY.getBoundingClientRect(),yy=ly.top+ly.height/2,sc=s.getBoundingClientRect().height/(+I.h),cross=[...s.querySelectorAll('.pcv,.pcpj text')].filter(t=>{const b=t.getBBox(),fs=parseFloat(getComputedStyle(t).fontSize),base=+t.getAttribute('y'),l0=+LY.getAttribute('y1');return l0>base-fs*.74&&l0<base}).map(t=>t.textContent);return{crossed:cross.join('|')||'none',inside:s.querySelectorAll('.pcv.in').length,line:l,posted:+I.posted,bars:G.join(','),byHand:G.filter(hit).length+'/'+G.length,filled:s.querySelectorAll('.pcb.hit').length,shown:box.querySelector('.ghero')?box.querySelector('.ghero').innerText.replace(/\s+/g,' '):s3?s3.querySelector('b').innerText.replace(/\s+/g,' '):hr?hr.innerText:'?',rates:[...box.querySelectorAll('.prohd span')].map(x=>x.innerText.replace(/\s+/g,'')).join(' '),bar:(box.querySelector('.vlbar')||{}).innerText,y:Math.round(scrollY)}},det);L(sp,tag,JSON.stringify(r));return r};
  L(sp,'player',card.n,'card line',card.ln);
  await p.evaluate(d=>{const s=document.querySelector('#'+d+' .prochart');if(s)s.scrollIntoView({block:'center'})},det);await p.waitForTimeout(300);
  const r0=await st('before');
  const box=await p.evaluate(d=>{const r=document.querySelector('#'+d+' .prochart[data-sp] .pcpr').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},det);
  const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await touch('touchStart',box.x,box.y);for(let i=1;i<=8;i++){await touch('touchMove',box.x,box.y-i*9);await p.waitForTimeout(30);await st('step '+i)}
  const mid=await st('mid-drag (finger still down)');await p.screenshot({path:`${OUT}/dr-${sp}-drag.png`});
  await touch('touchEnd');await p.waitForTimeout(800);const r1=await st('after release');await p.screenshot({path:`${OUT}/dr-${sp}-moved.png`});
  L(sp,'page scrolled during drag?',r0.y!==mid.y?'YES '+r0.y+'->'+mid.y:'no');
  // swipe on bars (not the line): page should scroll, line should not move
  const bars=await p.evaluate(d=>{const r=document.querySelector('#'+d+' .prochart').getBoundingClientRect();return{x:r.x+r.width*.6,y:r.y+r.height*.85}},det);
  await touch('touchStart',bars.x,bars.y);for(let i=1;i<=8;i++){await touch('touchMove',bars.x,bars.y-i*20);await p.waitForTimeout(20)}await touch('touchEnd');await p.waitForTimeout(700);
  const r2=await st('after swipe on bars');L(sp,'swipe scrolled page?',r2.y!==r1.y?'yes':'NO','line kept?',r2.line===r1.line);
  // L5 / home split keep the moved line
  await p.evaluate(d=>{const box=document.getElementById(d);const b=[...box.querySelectorAll('button')].find(x=>/^L5(\D|\d+%|$)/.test((x.textContent||'').trim()));if(b)b.click()},det);await p.waitForTimeout(800);await st('after L5');
  await p.evaluate(d=>{const b=document.querySelector('#'+d+' #dsp [data-sp="home"]');if(b)b.click()},det);await p.waitForTimeout(800);await st('after Home only');
  // keyboard
  await p.focus('#'+det+' .prochart[data-sp] .pcl').catch(()=>{});await p.keyboard.press('ArrowUp');await p.waitForTimeout(500);await st('after ArrowUp');
  // reset
  const rb=await p.$('#'+det+' .vlreset');if(rb){await rb.click();await p.waitForTimeout(700)}await st('after Reset');
  // card line unchanged
  const back=await p.$('#'+det+' #dback, #'+det+' #ndback, #'+det+' #nhback');if(back){await back.click();await p.waitForTimeout(1200)}
  L(sp,'card line after',await p.evaluate(([l,n])=>{const c=[...document.querySelectorAll('#'+l+' article.pc')].find(x=>x.querySelector('.nm').innerText===n);return c?c.querySelector('.lnbox span').innerText.replace(/\s+/g,' '):'?'},[list,card.n]));
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}
 fs.writeFileSync(OUT+'/dr-log.txt',log.join('\n'));await b.close()})();
