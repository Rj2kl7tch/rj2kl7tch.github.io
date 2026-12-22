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
   if(tgt==='index.html')await p.addInitScript(()=>{try{localStorage.setItem('rjb_props_view','cards')}catch(e){}});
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
    const nm=await p.evaluate(sp=>{const r=document.querySelector('.rbtab[data-sp="'+sp+'"] tbody tr');return r?r.querySelector('td.pl b').textContent:''},sp);
    await p.click(`.rbtab[data-sp="${sp}"] tbody tr`);await p.waitForTimeout(2000);
    const opened=await p.evaluate(()=>{const d=['pdetail','ndetail','nhdetail'].map(i=>document.getElementById(i)).find(x=>x&&x.offsetParent);const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);return(d?d.id+':'+d.innerText.slice(0,60).replace(/\s+/g,' '):'no-detail')+' page='+(m&&m.id)+' tables visible='+[...document.querySelectorAll('.rbtab')].filter(x=>x.offsetParent).length});
    L(sp,'open row',nm,'->',opened);await p.screenshot({path:`${OUT}/${TAG}up-${sp}-4open.png`});
    // back to cards
    await p.goBack().catch(()=>{});await p.waitForTimeout(1500);await p.evaluate(h=>{location.hash=h},pg);await p.waitForTimeout(1500);
    const bt=await p.$(`.rbview[data-sp="${sp}"] button[data-v="cards"]`);if(bt){await bt.click();await p.waitForTimeout(1500)}
    const back=await p.evaluate(id=>[...document.querySelectorAll('#'+id+' article.pc')].filter(c=>c.offsetParent).length,id);L(sp,'cards visible after switching back',back)}
   await ctx.close()}
  const same=base.d.length===up.d.length&&base.d.every((x,i)=>x.replace(/(Good|Average|Tough) matchup vs [A-Z]+/,'')===up.d[i].replace(/(Good|Average|Tough) matchup vs [A-Z]+/,''));
  L(sp,'cards compared',base.d.length,'same numbers:',same);if(!same){for(let i=0;i<Math.min(3,base.d.length);i++){L(' base',base.d[i]);L(' up  ',up.d[i])}}}
 fs.writeFileSync(OUT+'/'+TAG+'up-log.txt',log.join('\n')+'\nERRORS '+(errs.join(' || ')||'none'));console.log('ERRORS',errs.length?errs.join(' || '):'none');await b.close()})();
