// Deep data > Secondary: spot + "most likely on" line under each defensive back, every game this week, phone and desktop, plus the file-missing case.
const cp=require('child_process'),fs=require('fs');const {chromium,webkit}=require('playwright');const root='/tmp/site-lu',OUT=process.cwd()+'/shots',log=[];const L=(...a)=>{console.log(...a);log.push(a.join(' '))};
cp.execFileSync('git',['clone','-q','--depth','1','-b',process.env.SITEREF||'main','https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
try{fs.mkdirSync('/tmp/lu/data',{recursive:true});fs.copyFileSync(root+'/data/nflinj.json','/tmp/lu/data/nflinj.json');const t=Date.now();
 L('builder from the real downloads:',cp.execFileSync('python3',[root+'/tools/nfl_lineup.py'],{cwd:'/tmp/lu'}).toString().trim(),Math.round((Date.now()-t)/1000)+'s');
 const a=JSON.parse(fs.readFileSync('/tmp/lu/data/nfllineup.json')),b=JSON.parse(fs.readFileSync(root+'/data/nfllineup.json'));
 L('same matchups as the committed file:',JSON.stringify(a.g)===JSON.stringify(b.g),'same spots:',JSON.stringify(a.sp)===JSON.stringify(b.sp))}catch(e){L('BUILDER FAILED',e.message.slice(0,400))}
const type=f=>f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';
(async()=>{const br={w:await webkit.launch(),c:await chromium.launch()};
 const one=async(b,w,miss)=>{const T=b+w+(miss?' file missing':''),ph=w<1000,errs=[];try{
  const ctx=await br[b].newContext({viewport:{width:w,height:844},deviceScaleFactor:ph?3:1,isMobile:ph,hasTouch:ph});ctx.setDefaultTimeout(15000);
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));
   if(!fs.existsSync(f)||(miss&&/nfllineup/.test(f)))return r.fulfill({status:404,body:''});
   return r.fulfill({status:200,contentType:type(f),body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>localStorage.setItem('sport','nfl'));
  await p.goto('https://rjbetzhq.com/#ndeep',{timeout:30000});await p.waitForSelector('#dptabs [data-k=sec]');await p.click('#dptabs [data-k=sec]');await p.waitForTimeout(1500);
  const games=await p.evaluate(()=>[...document.getElementById('dpgame').options].map(o=>o.textContent));
  let rows=0,lu=0,wide=0,on=0;const bad=[],none=[];
  for(let i=0;i<games.length;i++){await p.selectOption('#dpgame',{index:i});await p.waitForTimeout(60);
   const r=await p.evaluate(()=>{const o={n:0,lu:0,none:[],bad:[],on:0,wide:0};
    document.querySelectorAll('#ndeepout .pc').forEach(c=>{const w=c.querySelector('.tw');if(w&&w.scrollWidth>w.clientWidth+1)o.wide++;
     c.querySelectorAll('tbody tr:not(.lu)').forEach(t=>{const pos=t.querySelector('.pl span').textContent,nx=t.nextElementSibling,x=nx&&nx.classList.contains('lu')?nx.innerText:'';o.n++;
      if(x){o.lu++;if(/Most likely/.test(x))o.on++;if(/undefined|null|NaN/.test(x))o.bad.push(x)}else if(pos!=='LB')o.none.push(t.querySelector('b').textContent)})});return o});
   rows+=r.n;lu+=r.lu;on+=r.on;wide+=r.wide;none.push(...r.none);bad.push(...r.bad);
   if(!miss&&/TB @ ATL|SF @ KC|JAX @ DAL/.test(games[i])){const n=games[i].slice(0,9).replace(/\W+/g,'');await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);
    await p.screenshot({path:`${OUT}/lu-${b}${w}-${n}.png`});await(await p.$$('#ndeepout .pc'))[0].screenshot({path:`${OUT}/lu-${b}${w}-${n}-card.png`})}}
  L(T,'games',games.length,'rows',rows,'with a line',lu,'with a matchup',on,'| DBs without a line:',none.join(', ')||'none','| bad text',bad.join('/')||'none','| tables that scroll sideways',wide,'| page scrolls sideways',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  for(const k of['game','snaps','qb','rec','ref']){await p.click(`#dptabs [data-k=${k}]`);const n=(await p.innerText('#ndeepout')).length,x=await p.$$eval('#ndeepout tr.lu',e=>e.length);if(n<80||x)L(T,'tab',k,'CHECK',n,x)}
  await ctx.close()}catch(e){L(T,'CRASH',e.message.slice(0,300))}L(T,'page errors',errs.length?errs.join(' / '):'none')};
 await Promise.all([one('w',390),one('c',390),one('w',360),one('c',1366),one('w',390,true)]);
 fs.writeFileSync(OUT+'/lu-log.txt',log.join('\n'));await br.w.close();await br.c.close()})();
