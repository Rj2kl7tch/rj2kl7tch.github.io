// NFL Live tab from real feed data (tools/test/live_nfl.json), plus empty, feed down, half data, and the NBA tab when no game is on.
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process');
const REF=process.env.SITEREF,root='/tmp/site-nfl'+Date.now(),OUT=process.cwd()+'/shots',log=[],L=(...a)=>log.push(a.join(' '));
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const real=JSON.parse(fs.readFileSync('tools/test/live_nfl.json')),nba=JSON.parse(fs.readFileSync('tools/test/live_data.json'));
real.game.odds_at=new Date(Date.now()-2e4).toISOString();
const cl=o=>JSON.parse(JSON.stringify(o));const v=(f)=>{const c=cl(real);f(c);c.game.g=c.live.g[0];return c};
const next=h=>({ok:true,g:[],next:[{a:'A',h:'B',t:new Date(Date.now()+36e5*h).toISOString()}]});
const C=[['real',real,'nfl',390],['real',real,'nfl',360],['real',real,'nfl',1366],['half',v(c=>{c.live.g[0].q='Halftime';c.live.g[0].c=null}),'nfl',390],['q1',v(c=>{c.live.g[0].q='Q1';c.live.g[0].c='3:10';for(const p of c.game.p)p.q=null}),'nfl',390],['noline',v(c=>{for(const p of c.game.p){p.lv={}}c.game.odds_at=null}),'nfl',390],['empty',{live:next(15)},'nfl',390],['down',null,'nfl',390],['nbaempty',{live:next(15)},'nba',390],['nbareal',nba,'nba',390]];
(async()=>{const b=await chromium.launch();
 await Promise.all(C.map(async([tag,D,sp,w])=>{const lg=[],l=(...a)=>lg.push(a.join(' ')),errs=[],hits=[];const ctx=await b.newContext({viewport:{width:w,height:w<1000?1010:900},deviceScaleFactor:w===390?3:1,isMobile:w<1000,hasTouch:w<1000,timezoneId:'America/New_York'});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
   if(u.pathname.startsWith('/api/live')){hits.push(u.pathname+u.search);if(!D||u.searchParams.get('sport')!==sp)return J({ok:false},502);if(u.pathname==='/api/live')return J(D.live);if(/game/.test(u.pathname))return J({...D.game,g:D.live.g.find(g=>g.id===u.searchParams.get('id'))});return J(D.q||{ok:false})}
   if(u.pathname.startsWith('/api/'))return J({ok:false},503);
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(s=>localStorage.setItem('sport',s),sp);
  await p.goto('https://rjbetzhq.com/#'+(sp==='nfl'?'nprops':'props'));await p.waitForTimeout(3500);await p.click('.subnav:visible .snb:has-text("Live")');await p.waitForTimeout(2000);
  const T=()=>p.evaluate(()=>document.getElementById('lqout').innerText.replace(/\s+/g,' ').slice(0,1500));
  const ov=()=>p.evaluate(()=>{const o=[];document.querySelectorAll('#lqout .lqc').forEach(c=>{const b=c.getBoundingClientRect();c.querySelectorAll('*').forEach(x=>{const r=x.getBoundingClientRect();if(r.width&&(r.right>b.right+1||r.left<b.left-1))o.push(x.className.baseVal||x.className||x.tagName)})});return JSON.stringify({cut:[...new Set(o)],side:document.documentElement.scrollWidth>document.documentElement.clientWidth,tab:document.querySelector('#rjbar .on span')?.innerText})});
  l('==',tag,w,await T());l('fit',await ov());await p.screenshot({path:`${OUT}/nfl-${tag}-${w}-list.png`});
  if(D&&D.game){const ms=await p.evaluate(()=>[...document.querySelectorAll('.lqs [data-lqm]')].map(e=>e.dataset.lqm));
   for(const m of ms){await p.locator(`.lqs [data-lqm=${m}]`).click();l(m,(await T()).slice(0,tag==='real'&&w===390?1200:260),await ov());const n=await p.locator('[data-lqp]').count();if(['ry','td','rcy'].includes(m)&&w===390&&tag==='real')await p.screenshot({path:`${OUT}/nfl-list-${m}.png`});if(!n)continue;
    await p.locator('[data-lqp]').first().click();await p.waitForTimeout(250);l('  player',(await T()).replace(/^.*?Carries |^.*?PRA /,'').slice(0,420),await ov(),'one row',await p.evaluate(()=>new Set([...document.querySelectorAll('.lqst>span')].map(e=>Math.round(e.getBoundingClientRect().top))).size===1));
    if(['py','rcy','ry','td','pts'].includes(m))await p.screenshot({path:`${OUT}/nfl-${tag}-${w}-${m}.png`});await p.click('[data-lqback]')}}
  if(tag==='real'&&w===390){await p.evaluate(()=>{const s=document.getElementById('sportsel');s.value='nba';s.dispatchEvent(new Event('change'))});await p.waitForTimeout(600);await p.evaluate(()=>{location.hash='#livenow'});await p.waitForTimeout(1200);l('switched to nba',(await T()).slice(0,200))}
  l('api',hits.join(' '),'errors',JSON.stringify(errs));await ctx.close();log.push(lg.join('\n'))}));
 await b.close();fs.writeFileSync(OUT+'/nfl-log.txt',log.join('\n'))})().catch(e=>{fs.writeFileSync(OUT+'/nfl-log.txt',log.join('\n')+'\nFAIL '+e.stack);process.exit(0)});
