// NHL Points prices: card, graph page, Tonight's 3, DK lines page. Mocks nothing but the PropLine API (503), so only the DraftKings feed shows.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site-np-'+Date.now();
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{try{localStorage.setItem('sport','nhl');localStorage.setItem('rjb_props_view','cards');localStorage.setItem('rjb_mu_filter','all')}catch(e){}});
  await p.goto('https://rjbetzhq.com/#nhprops');await p.waitForTimeout(3500);
  const api=await p.evaluate(()=>['Ivar Stenberg','Macklin Celebrini','Mitch Marner','Alexander Wennberg'].map(n=>{const r=XT.sgoRow('nhl',n,'pts'),bl=XT.bookLine('nhl',n,'pts');return n+': row '+(r?r.s+' '+JSON.stringify(r.dk):'none')+' · bookLine '+JSON.stringify(bl)}));api.forEach(x=>L('sgoRow',x));
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#nhmseg .mk')].find(x=>/^points$/i.test(x.textContent.trim()));if(b)b.click()});await p.waitForTimeout(1500);
  const cards=await p.evaluate(()=>[...document.querySelectorAll('#nhlist article.pc')].filter(c=>c.offsetParent).slice(0,40).map(c=>{const n=c.querySelector('.nm').innerText,bk=c.querySelector('.bkx summary');return n+' | '+(bk?bk.innerText.replace(/\s+/g,' '):(c.querySelector('.bkx')||{}).innerText||'no box')}).filter(t=>/Stenberg|Celebrini|Marner|Wennberg|Hutson|Cooley|Barkov/.test(t)));
  cards.forEach(x=>L('card',x));
  const pos=await p.evaluate(()=>{const c=[...document.querySelectorAll('#nhlist article.pc')].find(c=>/Stenberg/.test(c.innerText));if(!c)return false;c.scrollIntoView({block:'center'});return true});await p.waitForTimeout(300);await p.screenshot({path:OUT+'/np-card.png'});
  if(pos){await p.evaluate(()=>{const c=[...document.querySelectorAll('#nhlist article.pc')].find(c=>/Stenberg/.test(c.innerText));c.querySelector('.ph').click()});await p.waitForTimeout(2500);
    L('graph page',await p.evaluate(()=>{const e=document.getElementById('nhdetail');return [...e.querySelectorAll('.bkx summary,.pill,.prohd')].map(x=>x.innerText.replace(/\s+/g,' ')).join(' || ')}));
    await p.screenshot({path:OUT+'/np-graph.png'});await p.evaluate(()=>document.getElementById('nhback').click());await p.waitForTimeout(800)}
  await p.evaluate(()=>{location.hash='three'});await p.waitForTimeout(3000);
  L('tonights3',await p.evaluate(()=>{const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);return m?m.innerText.replace(/\s+/g,' ').slice(0,1500):'?'}));
  await p.screenshot({path:OUT+'/np-three.png'});
  await p.evaluate(()=>{location.hash='dklines'});await p.waitForTimeout(2000);
  L('dklines markets',await p.evaluate(()=>{const s=document.getElementById('dklm');return s?[...s.options].map(o=>o.text).join(', '):'no select'}));
  L('dklines Stenberg',await p.evaluate(()=>[...document.querySelectorAll('#dklout tr')].filter(r=>/Stenberg/.test(r.innerText)).map(r=>r.innerText.replace(/\s+/g,' ')).join(' || ')));
  L('page errors',errs.length?errs.join(' | '):'none');fs.writeFileSync(OUT+'/np-log.txt',log.join('\n'));await b.close()})();
