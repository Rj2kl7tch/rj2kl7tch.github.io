// Season box and whole-season filters on player pages (NBA, NFL, NHL), phone and laptop. Counts are checked against data/seasonlogs.json.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const OUT=process.cwd()+'/shots',REF=process.env.SITEREF||'main',log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch(),root='/tmp/site-se';cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
 const SL=JSON.parse(fs.readFileSync(root+'/data/seasonlogs.json'));
 for(const [w,h,ph] of [[390,844,true],[1440,900,false]])for(const [sp,who,mk] of [['nba','Ayo Dosunmu','pts'],['nba','Isaiah Hartenstein','pra'],['nba','*most','pts'],['nba','*few','pts'],['nfl','*most','rcy'],['nhl','*most','sog'],['nhl','*most','blk']]){const errs=[];
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ph?2.5:1,isMobile:ph,hasTouch:ph,timezoneId:'America/New_York'});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/503|404/.test(m.text()))errs.push('console '+m.text().slice(0,200))});
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s)}catch(e){}},sp);
  try{await p.goto('https://rjbetzhq.com/#'+(sp==='nba'?'props':sp==='nfl'?'nprops':'nhprops'));await p.waitForTimeout(6000);
  const id=await p.evaluate(([sp,who,mk])=>{const P=RBTM.players(sp),gs=sp==='nba'?NBAD.games:sp==='nfl'?NFLH.ND.games:NHLH.HD.games,on=t=>gs.some(g=>g.away===t||g.home===t);let c=P.filter(x=>on(x.t)&&(sp!=='nfl'||x.pos==='WR'));const n=x=>RBSEA(sp,x).length;
    const q=who==='*most'?c.sort((a,b)=>n(b)-n(a))[0]:who==='*few'?c.sort((a,b)=>n(a)-n(b))[0]:P.find(x=>x.n===who);XT.openPlayer(sp,q.t+'|'+q.n,mk);return[q.t+'|'+q.n,q.logs.length]},[sp,who,mk]);
  await p.waitForTimeout(2500);const T=[w,sp,id[0],mk].join(' ');
  const box=sp==='nhl'?'#dchartbox':sp==='nfl'?'#ndetail #dchart':'#pdetail #dchart';
  const st=()=>p.evaluate(()=>{const d=[...document.querySelectorAll('.ghero')].find(x=>x.offsetParent),B=d&&d.closest('.gcard');if(!B)return'no graph';const v=[...B.querySelectorAll('.pcv')];return{big:B.querySelector('.ghbig').innerText.replace(/\s+/g,' '),bars:B.querySelectorAll('.pcg').length,nums:v.filter(x=>x.style.visibility!=='hidden').length,boxes:[...B.querySelectorAll('.granges button')].map(x=>(x.classList.contains('on')?'*':'')+x.innerText.replace(/\s+/g,' ')).join(' | '),split:[...document.querySelectorAll('#dsp button')].filter(x=>x.offsetParent).map(x=>x.innerText.replace(/\s+/g,' ')).join(' | '),pills:(document.querySelector('#gact')||{}).innerText}});
  const tap=async l=>{if(ph)await l.tap({timeout:6000});else await l.click({timeout:6000});await p.waitForTimeout(500)};
  const S=x=>JSON.stringify(x);L('##',T,'page logs',id[1],'| season file',sp==='nfl'?'-':(SL[sp][id[0]]||[]).length);L('  start',S(await st()));
  const sb=()=>p.locator('.granges button:visible',{hasText:'Season'});
  await tap(sb());const a=await st();L('  Season',S(a));
  const slug=`se-${w}-${sp}-${id[0].split(/[ |]/).pop().toLowerCase()}-${mk}`;
  const card=p.locator('.gcard:visible').first();await card.scrollIntoViewIfNeeded();await card.screenshot({path:`${OUT}/${slug}.png`});
  if(who==='Ayo Dosunmu'){await p.evaluate(()=>{const c=[...document.querySelectorAll('.gcard')].find(x=>x.offsetParent);scrollTo(0,c.getBoundingClientRect().top+scrollY-70)});await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${slug}-screen.png`})}
  for(const k of ['home','away','h2h','all']){await tap(p.locator(`#dsp [data-sp="${k}"]:visible`));const q=await st();L('  ',k,q.big||q,'bars',q.bars,'|',q.split)}
  const f=await p.evaluate(()=>[...document.querySelectorAll('#dflt [data-f]')].filter(x=>x.offsetParent).length);const more=p.locator('#dflt [data-more]:visible');if(await more.count())await tap(more.first());
  const ids=await p.evaluate(()=>[...document.querySelectorAll('#dflt [data-f]')].filter(x=>x.offsetParent).map(x=>x.dataset.f));
  for(const i of ids){await tap(p.locator(`#dflt [data-f="${i}"]:visible`));const r=await p.evaluate(()=>{const s=[...document.querySelectorAll('.gsl')].find(x=>x.offsetParent);if(!s)return'no slider';const lo=s.querySelector('.lo');const a=+lo.min,b=+lo.max,g=s.querySelector('.slh').innerText;lo.value=(a+b)/2;lo.dispatchEvent(new Event('input',{bubbles:true}));return g.replace(/\s+/g,' ')+' -> half'});const q=await st();const tx=await p.evaluate(()=>[...document.querySelectorAll('.pclt')].filter(x=>/NaN|null|undefined/.test(x.textContent)).length+' bad labels');
    L('  filter',i,r,'|',q.big||q,'| bars',q.bars,'|',(q.pills||'').replace(/\s+/g,' '),'|',tx);if(i===ids[0])await card.screenshot({path:`${OUT}/${slug}-filter.png`});
    const rm=p.locator('#gact [data-rm]:visible');if(await rm.count())await tap(rm.first());await tap(p.locator(`#dflt [data-f="${i}"]:visible`))}
  // teammate filter
  const tm=await p.evaluate(sp=>{const o=XT._nxcur;if(!o)return null;const m=RBTM.mates(sp,o.P).map(T=>{const s=RBTM.state(sp,o.P,T),c={w:0,wo:0,'?':0};RBSEA(sp,o.P).forEach(l=>c[s(l)]++);return[T.n,c]}).sort((a,b)=>b[1].wo-a[1].wo);XT.tm={sp,pid:o.P.t+'|'+o.P.n,n:m[0][0],w:'wo'};XT.vlRedraw[sp]();return m[0]},sp);await p.waitForTimeout(500);const q=await st();L('  without',S(tm),'->',q.big||q,'bars',q.bars);await p.evaluate(sp=>{XT.tm=null;XT.vlRedraw[sp]()},sp);
  L('  sim',await p.evaluate(()=>(document.querySelector('#rsim')||{}).innerText).then(x=>(x||'').replace(/\s+/g,' ').slice(0,90)));
  }catch(e){L('ERR',e.message.split('\n')[0])}L('  page errors',errs.length?errs.slice(0,3).join(' | '):'none');await ctx.close()}
 // injury boost wording
 const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/New_York'});await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{}'});let f=root+(u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
 for(const sp of ['nba','nfl','nhl']){const p=await ctx.newPage();await p.addInitScript(s=>localStorage.setItem('sport',s),sp);await p.goto('https://rjbetzhq.com/#injimp');await p.waitForTimeout(5000);L('boost fresh',sp,await p.evaluate(()=>JSON.stringify({cards:document.querySelectorAll('#injout .ibx').length,lead:document.querySelector('#pg-injimp .lead').innerText,days:[...new Set([...document.querySelectorAll('#injout .ibp')].map(x=>x.innerText.split(' O ')[0]))],team:[...document.querySelectorAll('#injout .ibx')].slice(0,6).map(x=>x.querySelector('small').innerText+' '+x.querySelector('.ibp').innerText.split(' O ')[0]),tonight:/tonight/i.test(document.getElementById('injout').innerText)})));if(sp==='nfl')await p.screenshot({path:OUT+'/se-boost-nfl.png'});await p.close()}
 fs.writeFileSync(OUT+'/season-log.txt',log.join('\n'));await b.close()})();
