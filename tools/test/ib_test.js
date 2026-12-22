// Injury boost: list per sport at phone size, hand check one NBA with/without average from data/seasonlogs.json, tap opens graph with "without" filter, Home section.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch();const root='/tmp/site-ib-'+Date.now();cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
 const SL=JSON.parse(fs.readFileSync(root+'/data/seasonlogs.json','utf8'));
 for(const sp of ['nba','nfl','nhl']){const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s)}catch(e){}},sp);
  const home=sp==='nba'?'home':sp==='nfl'?'nhome':'nhhome';
  await p.goto('https://rjbetzhq.com/#'+home);await p.waitForTimeout(5000);
  const hm=await p.evaluate(()=>{const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);const b=m&&m.querySelector('.ibhome');return{h:location.hash,shown:!!(b&&b.offsetParent),txt:b?b.innerText.slice(0,500):''}});
  L(sp,'home',JSON.stringify(hm));if(hm.shown)await (await p.$('.ibhome')).screenshot({path:`${OUT}/ib-${sp}-home.png`});
  await p.goto('https://rjbetzhq.com/#injimp');await p.waitForTimeout(3000);
  const R=await p.evaluate(sp=>{const s=document.getElementById('sportsel').value;const r=window.INJB?INJB.list(s):null;return{s,h:location.hash,n:r&&r.length,head:document.querySelector('#pg-injimp h1').innerText,
    rows:(r||[]).slice(0,6).map(x=>({out:x.O.n,t:x.t,st:x.st,streak:x.streak,isNew:x.isNew,m:x.mates.map(m=>[m.P.n,m.k,+m.w.toFixed(2),+m.wo.toFixed(2),m.nw,m.nwo,m.line,m.o,m.hit])})),foot:(document.querySelector('#injout .note')||{}).innerText}},sp);
  L(sp,'list',JSON.stringify(R));await p.screenshot({path:`${OUT}/ib-${sp}-page.png`});
  // hand check (NBA): averages straight from data/seasonlogs.json
  if(sp==='nba'&&R.rows.length){const IX={pts:[1],reb:[2],ast:[3],pra:[1,2,3]};let done=0;
    for(const x of R.rows){for(const m of x.m){if(done>=2||!IX[m[1]])continue;const ml=SL.nba[x.t+'|'+m[0]],ol=SL.nba[x.t+'|'+x.out];if(!ml||!ol){L('hand check: no season log for',m[0],'or',x.out);continue}
      const have=new Set(ol.filter(l=>+l[0]>0).map(l=>l[11]+'|'+l[9]));const first=ol.map(l=>l[11]).sort((a,b)=>{const k=d=>{const q=d.split('-');return(+q[0]<8?12+ +q[0]:+q[0])*100+ +q[1]};return k(a)-k(b)})[0];
      const w=[],wo=[];ml.filter(l=>+l[0]>0).forEach(l=>{const v=IX[m[1]].reduce((a,i)=>a+(+l[i]),0);(have.has(l[11]+'|'+l[9])?w:wo).push(v)});
      const a=v=>v.length?(v.reduce((s,y)=>s+y,0)/v.length).toFixed(2):'-';
      L('hand check',m[0],m[1],'without',x.out,'| site: with',m[2],'('+m[4]+')','without',m[3],'('+m[5]+') | season logs: with',a(w),'('+w.length+')','without',a(wo),'('+wo.length+')','wo values',wo.join(','),'out player first game',first);done++}}}
  // tap the first teammate
  const btn=await p.$('#injout .ibm');if(btn){const info=await btn.evaluate(e=>e.dataset.ib);await btn.tap();await p.waitForTimeout(2500);
    const g=await p.evaluate(()=>{const tm=document.getElementById('nxtm');const svg=document.querySelector('svg[data-sp]');const bars=svg?svg.querySelectorAll('.pcg').length:null;
      return{h:location.hash,xt:window.XT.tm,tm:tm?tm.innerText.replace(/\s+/g,' ').slice(0,260):'(no teammate box)',bars,line:svg?svg.dataset.line:null}});
    L(sp,'tap',info,'->',JSON.stringify(g));await p.screenshot({path:`${OUT}/ib-${sp}-graph.png`})}
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}
 fs.writeFileSync(OUT+'/ib-log.txt',log.join('\n'));await b.close()})();
