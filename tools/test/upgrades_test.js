// Test for the Dec 22 upgrades (props table, matchup labels). Compares index.html (with upgrades) to base.html (live copy without).
const {chromium}=require('playwright');const fs=require('fs');
const root=process.cwd();const OUT=root+'/shots';fs.mkdirSync(OUT,{recursive:true});
const VW=+(process.env.VW||390),VH=+(process.env.VH||844),TAG=process.env.TAG||'';
(async()=>{const b=await chromium.launch();const errs=[];const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
 const ctxOf=async()=>{const ctx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:+(process.env.DSF||2),isMobile:VW<700,hasTouch:VW<700});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html';
   return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});return ctx};
 const SP=[['nba','props','plist'],['nfl','nprops','nlist'],['nhl','nhprops','nhlist']];
 const go=async(p,tgt,sp,pg)=>{await p.goto('https://rjbetzhq.com/'+tgt+'#home');await p.waitForTimeout(3500);
   await p.evaluate(s=>{const e=document.getElementById('sportsel');if(e&&e.value!==s){e.value=s;e.dispatchEvent(new Event('change'))}},sp);await p.waitForTimeout(1500);
   await p.evaluate(h=>{location.hash=h},pg);await p.waitForTimeout(2500)};
 const cardData=(id)=>{const box=document.getElementById(id);return[...box.querySelectorAll('article.pc')].slice(0,30).map(c=>[c.dataset.id,(c.querySelector('.lnrow')||{}).innerText,(c.querySelector('.bkx summary')||{}).innerText,(c.querySelector('.hit')||{}).innerText].join(' | '))};
 // 1) before/after numbers on cards must match
 for(const [sp,pg,id] of SP){const base={},up={};
  for(const [tgt,store] of [['base.html',base],['index.html',up]]){const ctx=await ctxOf();const p=await ctx.newPage();p.on('pageerror',e=>errs.push(tgt+' '+sp+': '+e.message));
   if(tgt==='index.html')await p.addInitScript(()=>{try{if(!sessionStorage.getItem('t0')){sessionStorage.setItem('t0','1');localStorage.setItem('rjb_props_view','cards')}}catch(e){}});
   await go(p,tgt,sp,pg);store.d=await p.evaluate(cardData,id);
   if(tgt==='base.html')await p.screenshot({path:`${OUT}/${TAG}up-${sp}-0before.png`});
   else{await p.screenshot({path:`${OUT}/${TAG}up-${sp}-1cards.png`});
    const lab=await p.evaluate(id=>[...document.querySelectorAll('#'+id+' .rbmu')].slice(0,5).map(x=>x.className+':'+x.textContent),id);L(sp,'labels',JSON.stringify(lab));
    // switch to table
    await p.click(`.rbview[data-sp="${sp}"] button[data-v="table"]`);await p.waitForTimeout(2500);
    const info=await p.evaluate(([sp,id])=>{const t=document.querySelector('.rbtab[data-sp="'+sp+'"]');const rows=t?t.querySelectorAll('tbody tr').length:0;const cards=document.querySelectorAll('#'+id+' article.pc').length;
      const cnt=(document.getElementById(sp==='nba'?'pcount':sp==='nfl'?'ncount':'nhcount')||{}).textContent;const vis=[...document.querySelectorAll('#'+id+' article.pc')].filter(c=>c.offsetParent).length;
      const first=t?[...t.querySelectorAll('tbody tr')].slice(0,3).map(r=>r.innerText.replace(/\s+/g,' ')):[];return{rows,cards,cnt,vis,first}},[sp,id]);L(sp,'table',JSON.stringify(info));
    await p.screenshot({path:`${OUT}/${TAG}up-${sp}-2table.png`});
    await p.click(`.rbtab[data-sp="${sp}"] th[data-c="l10"] button`);await p.waitForTimeout(600);
    const s1=await p.evaluate(sp=>[...document.querySelectorAll('.rbtab[data-sp="'+sp+'"] tbody tr td:nth-child(6) b')].slice(0,8).map(x=>x.textContent),sp);L(sp,'sort L10',JSON.stringify(s1));
    await p.click(`.rbtab[data-sp="${sp}"] th[data-c="l10"] button`);await p.waitForTimeout(600);
    const s2=await p.evaluate(sp=>[...document.querySelectorAll('.rbtab[data-sp="'+sp+'"] tbody tr td:nth-child(6) b')].slice(0,8).map(x=>x.textContent),sp);L(sp,'sort L10 asc',JSON.stringify(s2));
    await p.click(`.rbtab[data-sp="${sp}"] th[data-c="mu"] button`);await p.waitForTimeout(600);
    await p.screenshot({path:`${OUT}/${TAG}up-${sp}-3sorted.png`});
    // open a player from the table
    const nm=await p.evaluate(sp=>{const r=document.querySelector('.rbtab[data-sp="'+sp+'"] tbody tr');return r?r.querySelector('td.rbp b').textContent:''},sp);
    await p.click(`.rbtab[data-sp="${sp}"] tbody tr`);await p.waitForTimeout(2000);
    const opened=await p.evaluate(()=>{const d=['pdetail','ndetail','nhdetail'].map(i=>document.getElementById(i)).find(x=>x&&x.offsetParent);const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);return(d?d.id+':'+d.innerText.slice(0,60).replace(/\s+/g,' '):'no-detail')+' page='+(m&&m.id)+' tables visible='+[...document.querySelectorAll('.rbtab')].filter(x=>x.offsetParent).length});
    L(sp,'open row',nm,'->',opened);await p.screenshot({path:`${OUT}/${TAG}up-${sp}-4open.png`});
    // back to cards
    await p.goto('about:blank');await go(p,'index.html',sp,pg);const stillTable=await p.evaluate(sp=>{const t=document.querySelector('.rbtab[data-sp="'+sp+'"]');return!!(t&&t.offsetParent)},sp);L(sp,'table remembered after reload',stillTable);
    const bt=await p.$(`.rbview[data-sp="${sp}"] button[data-v="cards"]`);if(bt){await bt.click();await p.waitForTimeout(1500)}
    const back=await p.evaluate(id=>[...document.querySelectorAll('#'+id+' article.pc')].filter(c=>c.offsetParent).length,id);L(sp,'cards visible after switching back',back)}
   await ctx.close()}
  const nz=x=>x.replace(/(Good|Average|Tough) matchup vs [A-Z]+/g,'').replace(/\b(DK|Fanatics|FD|MGM|Kalshi|One book) only/g,'').replace(/\s+/g,' ').trim();const same=base.d.length===up.d.length&&base.d.every((x,i)=>nz(x)===nz(up.d[i]));
  L(sp,'cards compared',base.d.length,'same numbers:',same);if(!same){let k=0;for(let i=0;i<base.d.length&&k<3;i++){if(nz(base.d[i])!==nz(up.d[i])){k++;L(' base',JSON.stringify(base.d[i]));L(' up  ',JSON.stringify(up.d[i]))}}}}
 // 4) season boxes
 {const ctx=await ctxOf();const p=await ctx.newPage();p.on('pageerror',e=>errs.push('season: '+e.message));for(const [sp,pg,id] of [['nba','props','plist'],['nhl','nhprops','nhlist']]){await p.goto('about:blank');await go(p,'index.html',sp,pg);await p.waitForTimeout(1500);
  L(sp,'season tiles',JSON.stringify(await p.evaluate(id=>[...document.querySelectorAll('#'+id+' article.pc')].slice(0,5).map(c=>{const t=c.querySelectorAll('.mxt>div');return c.querySelector('.nm').textContent+' szn '+(t[1]?t[1].innerText.replace(/\s+/g,' ')+' ('+(t[1].title||'page logs')+')':'?')+' L20 '+(t[5]?t[5].innerText.replace(/\s+/g,' '):'')}),id)))}
  await ctx.close()}
 // 3) player page breakdown
 {const ctx=await ctxOf();const p=await ctx.newPage();p.on('pageerror',e=>errs.push('player: '+e.message));
  for(const sp of ['nba','nfl','nhl']){await p.goto('about:blank');await go(p,'index.html',sp,'player');await p.waitForTimeout(1500);
   const a=await p.evaluate(()=>{const b=document.getElementById('rbbd');return b?b.innerText.replace(/\s+/g,' ').slice(0,420):'NO BREAKDOWN'});L(sp,'breakdown',a);
   const el=await p.$('#rbbd');if(el){await el.scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,-120))}await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/${TAG}up-${sp}-5breakdown.png`});
   const t2=await p.$('#nxbig .nt button:nth-child(2)');if(t2){await t2.click();await p.waitForTimeout(500)}const st=await p.$('#nxbig .ns button[data-step="0.5"]');if(st){await st.click();await p.waitForTimeout(500)}
   const b2=await p.evaluate(()=>{const b=document.getElementById('rbbd');return b?b.querySelector('h3').innerText+' | '+b.querySelector('tbody tr').innerText.replace(/\s+/g,' '):'NO BREAKDOWN'});L(sp,'after tab 2 and +0.5',b2)}
  await ctx.close()}
 // 2) book box with several books: TEST ONLY mock of the PropLine feed built from the DK lines in data/sgoprops.json (FD priced 5 cents apart on every other player).
 if(process.env.MOCKPL){const S=JSON.parse(fs.readFileSync(root+'/data/sgoprops.json','utf8'));const now=new Date().toISOString();
  const mk={points:'player_points',rebounds:'player_rebounds',assists:'player_assists'};
  const g=(S.g.nba||[]).map(G=>({id:G.id,t:G.t,al:G.al,hl:G.hl,gl:{},p:G.p.filter(r=>mk[r.s]&&r.dk).map((r,i)=>{const u0=r.dk[2]==null?-110:r.dk[2],o0=r.dk[1]||-110;const bk={dk:[r.dk[0],o0,u0,now],kal:[r.dk[0],o0+20,u0+20,now]};if(i%2===0)bk.fd=[r.dk[0],o0+5,u0-5,now];if(i%3===0)bk.fd=[r.dk[0]+1,o0+30,u0-30,now];if(i%4===0)bk.betrivers=[r.dk[0],o0-5,u0+8,now];return{n:r.n,m:mk[r.s],bk}})}));
  const body=JSON.stringify({ok:true,fetched_at:now,ttl:300,markets:Object.values(mk),g});
  const ctx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:+(process.env.DSF||2),isMobile:VW<700,hasTouch:VW<700});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname==='/api/odds')return r.fulfill({status:200,contentType:'application/json',body:u.searchParams.get('sport')==='nba'?body:'{"ok":false}'});
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push('mock: '+e.message));await p.addInitScript(()=>{try{localStorage.setItem('rjb_props_view','cards')}catch(e){}});
  await go(p,'index.html','nba','props');await p.waitForTimeout(1500);
  L('mock state',JSON.stringify(await p.evaluate(()=>({pl:!!(window.XT.PL&&window.XT.PL.nba),ok:window.XT.PL&&window.XT.PL.nba&&window.XT.PL.nba.ok,fresh:window.XT.plFresh&&window.XT.plFresh('nba'),n:window.XT.PL&&window.XT.PL.nba&&window.XT.PL.nba.g&&window.XT.PL.nba.g.length,bk:(()=>{const c=document.querySelector('#plist article.pc .nm');return c?window.XT.bk('nba',c.textContent,'pts',null,null).slice(0,300):''})()}))));
  await p.click('#mkts .mk:nth-child(2)');await p.waitForTimeout(800);await p.click('#mkts .mk:nth-child(1)');await p.waitForTimeout(1500);
  const info=await p.evaluate(()=>{const c=[...document.querySelectorAll('#plist article.pc')];return{cards:c.length,strips:document.querySelectorAll('#plist .rbbooks').length,only:document.querySelectorAll('#plist .rbonly').length,
    bestInStrips:document.querySelectorAll('#plist .rbbooks b.best').length,bestInOnly:[...document.querySelectorAll('#plist details.bkx')].filter(d=>d.querySelector('.rbonly')&&d.querySelector('.plbest')).length,lineMoveBtnsVisible:[...document.querySelectorAll('.plmove')].filter(x=>x.offsetParent).length,
    sample:[...document.querySelectorAll('#plist .rbbooks')].slice(0,4).map(x=>x.innerText.replace(/\s+/g,' ')),kalshiShown:document.body.innerText.includes('Kalshi'),summ:[...document.querySelectorAll('#plist details.bkx summary')].slice(0,4).map(x=>x.innerText.replace(/\s+/g,' '))}});L('mock books',JSON.stringify(info));
  const el=await p.$('#plist .rbbooks');if(el){await el.scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,-260))}await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${TAG}up-books-mock.png`});
  await p.click('.rbview[data-sp="nba"] button[data-v="table"]');await p.waitForTimeout(2500);await p.screenshot({path:`${OUT}/${TAG}up-books-mock-table.png`});L('mock table odds',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.rbtab[data-sp="nba"] tbody tr')].slice(0,6).map(r=>r.querySelector('td.rbp b').textContent+' | '+r.querySelector('td.rbo').innerText.replace(/\s+/g,' ')))));
  await p.goto('about:blank');await go(p,'index.html','nba','player');await p.waitForTimeout(1500);L('mock player books',JSON.stringify(await p.evaluate(()=>{const b=document.querySelector('#rbbd .rbbdbk');return b?b.innerText.replace(/\s+/g,' '):'none'})));const bb=await p.$('#rbbd');if(bb){await bb.scrollIntoViewIfNeeded()}await p.screenshot({path:`${OUT}/${TAG}up-books-mock-player.png`});
  await ctx.close()}
 fs.writeFileSync(OUT+'/'+TAG+'up-log.txt',log.join('\n')+'\nERRORS '+(errs.join(' || ')||'none'));console.log('ERRORS',errs.length?errs.join(' || '):'none');await b.close()})();
