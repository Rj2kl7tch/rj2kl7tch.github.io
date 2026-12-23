// New graph section (Dec 23): layout, filter math by hand, teammate filter, overflow at 360 and 390, page errors, pictures.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-gc-'+Date.now();const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
(async()=>{const b=await chromium.launch();
 for(const [sp,hash,list,det] of [['nba','props','plist','pdetail'],['nfl','nprops','nlist','ndetail'],['nhl','nhprops','nhlist','nhdetail']])for(const w of (process.env.GCW||'390,360,1366').split(',').map(Number)){
  const errs=[];const ctx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:w===390?3:1,isMobile:w<1000,hasTouch:w<1000});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/503|404|Failed to load/.test(m.text()))errs.push('console '+m.text())});
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(3500);
  const nm=await p.evaluate(l=>{const cs=[...document.querySelectorAll('#'+l+' article.pc')].filter(c=>c.offsetParent);const c=cs.find(x=>x.querySelector('.bkx .bkn'))||cs[0];if(!c){const P=window.NHLH.HD.players.find(p=>/Celebrini|Kucherov|McDavid|Draisaitl/.test(p.n))||window.NHLH.HD.players[0];window.NHLH.open(P.t+'|'+P.n,'sog');return P.n+' (no cards listed today)'}c.querySelector('.ph').click();return c.querySelector('.nm').innerText},list);
  await p.waitForTimeout(2000);
  const st=async tag=>{const r=await p.evaluate(d=>{const e=document.getElementById(d),s=e.querySelector('.prochart');if(!s)return{empty:(e.querySelector('.gcard .empty')||{}).innerText};const l=+s.dataset.line,G=[...s.querySelectorAll('.pcg')].filter(g=>g.dataset.on!=='0').map(g=>+g.dataset.v);
    return{line:l,bars:G.join(','),hand:G.filter(v=>v>l).length+'/'+G.length,handAvg:(G.reduce((a,b)=>a+b,0)/G.length).toFixed(1),stats:e.querySelector('.ghero').innerText.replace(/\s+/g,' '),ranges:e.querySelector('.granges').innerText.replace(/\s+/g,' '),bar:e.querySelector('.vlbar').innerText.replace(/\s+/g,' '),pills:document.getElementById('gact').innerText.replace(/\s+/g,' '),chips:[...e.querySelectorAll('.gfcard .fchip')].map(x=>x.innerText).join(' | '),splits:document.getElementById('dsp').innerText.replace(/\s+/g,' '),filled:s.querySelectorAll('.pcb.hit').length,hollow:s.querySelectorAll('.pcb.miss').length,row:s.querySelectorAll('.pcln').length,proj:(s.querySelector('.pcpj')||{}).textContent}},det);L(sp,w,tag,JSON.stringify(r));return r};
  const ov=async tag=>{const o=await p.evaluate(d=>{const W=document.documentElement.clientWidth,bad=[];document.querySelectorAll('#'+d+' .gcard, #'+d+' .gcard *, #dflt *, #gact *, #gtm *').forEach(x=>{const r=x.getBoundingClientRect();if(r.width&&(r.right>W+1||r.left<-1))bad.push(x.className&&x.className.baseVal!==undefined?x.className.baseVal:x.className||x.tagName)});
     const a=document.querySelector('#'+d+' .gcard .stepper .mu').getBoundingClientRect(),c=document.querySelector('#'+d+' .sidetog').getBoundingClientRect();return{bad:[...new Set(bad)].slice(0,6),projHitsToggle:a.right>c.left,pageScrollsSideways:document.documentElement.scrollWidth>W}},det);L(sp,w,'overflow',tag,JSON.stringify(o))};
  const pic=async name=>{await p.evaluate(()=>{[...document.querySelectorAll('.rjbar,.aifab'),...[...document.querySelectorAll('.snb')].map(x=>x.parentElement)].forEach(e=>e.style.visibility='hidden')});const r=await p.evaluate(d=>{const e=document.getElementById(d),g=document.getElementById('gtm').getBoundingClientRect(),t=e.getBoundingClientRect();return{y:t.top+scrollY-4,h:g.bottom-t.top+10}},det);
    await p.screenshot({path:`${OUT}/gc-${sp}-${w}-${name}.png`,fullPage:true,clip:{x:0,y:Math.max(0,r.y),width:w,height:r.h}})};
  L('=====',sp,w,nm);await st('start');await ov('start');await pic('1');
  // matchup filter: open, Good, check each game against the page's own ranks
  await p.click('#dflt .fchip[data-f]');await p.waitForTimeout(400);await st('matchup chip open');
  await p.click('#dflt .gquick button:last-child');await p.waitForTimeout(400);await st('Good matchups');await ov('filter');await pic('2');
  // slider move by keyboard on the low handle
  await p.focus('#dflt .gsl .lo');for(let i=0;i<4;i++)await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);await st('low handle -4');L(sp,w,'focus still on slider',await p.evaluate(()=>document.activeElement.className));
  // second filter stacks, then remove by pill
  await p.click('#dflt .fchip[data-f]:nth-of-type(2)');await p.waitForTimeout(300);await st('second chip');
  while(await p.$('#gact [data-rm]')){await p.click('#gact [data-rm]');await p.waitForTimeout(250)}await st('pills removed');
  await p.click('#dflt .fchip.view');await p.waitForTimeout(200);
  await p.click('#dsp [data-sp="home"]');await p.waitForTimeout(300);await st('Home');await p.click('#dsp [data-sp="all"]');await p.waitForTimeout(300);
  const last=await p.$('.granges button:last-child');await last.click();await p.waitForTimeout(300);await st('last range');await ov('last range');await pic('3');
  await p.click('.granges button:first-child');await p.waitForTimeout(300);await st('L5');
  await p.click('.granges button:nth-child(2)');await p.waitForTimeout(300);
  // teammate
  const has=await p.$('#gtm #nxtm .tmtop');L(sp,w,'teammate box in its slot',!!has);if(has){await has.click();await p.waitForTimeout(300);const t=await p.$('#nxtm .tmr[data-w="wo"]');if(t){await t.click();await p.waitForTimeout(600);await st('without teammate');L(sp,w,(await p.evaluate(()=>document.querySelector('#nxtm').innerText)).replace(/\s+/g,' ').slice(0,260));await p.click('#nxtm [data-clr]');await p.waitForTimeout(400);await st('cleared')}}
  // Under, stepper
  await p.click('.gcard [data-sidetog="Under"]');await p.waitForTimeout(500);await st('Under (hand count is overs)');await p.click('.gcard [data-sidetog="Over"]');await p.waitForTimeout(500);
  await p.click('.gcard .stepper button:nth-of-type(2)');await p.waitForTimeout(600);await st('stepper +');
  if(w===390){await p.evaluate(([s,n])=>{const P=(s==='nba'?window.NBAD:s==='nfl'?window.NFLH.ND:window.NHLH.HD).players.find(x=>n.startsWith(x.n));window.PROFILE.open(s,P.t+'|'+P.n)},[sp,nm]);await p.waitForTimeout(2500);/* test only: one stand-in prop card, since the odds feed is off here */await p.evaluate(([s])=>{const l={nba:'Points',nfl:'Pass Yds',nhl:'Shots on Goal'}[s],o=document.getElementById('profout');if(!o.querySelector('.prc'))o.insertAdjacentHTML('beforeend','<article class="prc"><div class="prh"><b>'+l+'</b><span class="prl">'+{nba:18.5,nfl:224.5,nhl:3.5}[s]+'</span></div></article>')},[sp]);await p.waitForTimeout(800);L(sp,w,'profile',await p.evaluate(()=>document.getElementById('profout').innerText.replace(/\s+/g,' ').slice(0,120)));const e=await p.$('#nxbig');L(sp,w,'search page chart',!!e);if(e)await e.screenshot({path:`${OUT}/gc-${sp}-profile.png`});await p.goBack();await p.waitForTimeout(1200);if(!(await p.$('.gcard'))){L(sp,w,'errors',errs.length?errs.join(' | '):'none');await ctx.close();continue}}
  // every other stat opens
  const n=await p.evaluate(d=>document.querySelectorAll('#'+d+' .scroll .mk').length,det);let bad=0;for(let i=0;i<n;i++){await p.evaluate(([d,i])=>document.querySelectorAll('#'+d+' .scroll .mk')[i].click(),[det,i]);await p.waitForTimeout(150);if(!(await p.$('.gcard .prochart')))bad++;await p.click('#dflt .fchip[data-f]');await p.waitForTimeout(60);const more=await p.$('#dflt .gmore');if(more&&/More/.test(await more.innerText()))await more.click();
    const c=await p.$$eval('#dflt .fchip[data-f]',a=>a.length);for(let j=0;j<c;j++){await p.evaluate(j=>document.querySelectorAll('#dflt .fchip[data-f]')[j].click(),j);await p.waitForTimeout(30)}}
  L(sp,w,'stats opened',n,'without a graph',bad);
  L(sp,w,'errors',errs.length?errs.join(' | '):'none');await ctx.close()}
 fs.writeFileSync(OUT+'/gc-log'+(process.env.GCW||'')+'.txt',log.join('\n'));await b.close()})().catch(e=>{fs.writeFileSync(OUT+'/gc-log'+(process.env.GCW||'')+'.txt',log.join('\n')+'\nCRASH '+e.stack);process.exit(0)});
