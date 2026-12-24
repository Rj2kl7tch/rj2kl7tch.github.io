// NBA Live tab: list, player view, empty state, feed down, 3 widths. Data: tools/test/live_data.json when there, else sample data.
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process');
const REF=process.env.SITEREF||'live-tab',root='/tmp/site-live'+Date.now(),OUT=process.cwd()+'/shots',log=[],L=(...a)=>log.push(a.join(' '));
cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
const iso=s=>new Date(Date.now()-s*1e3).toISOString();
const lv=(l,o,u,n=2)=>[{l,n,o:[o,'fd'],u:[u,'fn']},{l:l-1,n:1,o:[-130,'mgm'],u:[104,'mgm']}];
const pl=(n,pid,tm,pts,reb,ast,tpm,min,pf,pre,l)=>({n,pid,tm,s:{pts,reb,ast,tpm,pra:pts+reb+ast,min,pf,fgm:8,fga:15,ftm:2,fta:2},pre:{pts:[pre,'dk'],reb:[4.5,'dk'],ast:[5.5,'dk'],tpm:[2.5,'dk'],pra:[pre+9,'dk']},lv:{pts:lv(l,-108,-111),reb:lv(5.5,-120,-104)}});
const SG=[{id:'1',a:'CLE',h:'WSH',t:iso(5400),as:78,hs:71,q:'Q3',c:'5:12'},{id:'2',a:'DET',h:'ATL',t:iso(5400),as:64,hs:69,q:'Q3',c:'7:40'},{id:'3',a:'CHA',h:'ORL',t:iso(5400),as:58,hs:55,q:'Halftime',c:null},{id:'4',a:'POR',h:'BOS',t:iso(60),as:null,hs:null,q:null,c:null}];
let M={live:{ok:true,at:iso(5),g:SG,next:[]},game:{ok:true,g:SG[0],p:[pl('Donovan Mitchell','a','CLE',21,3,4,3,23.2,2,25.5,30.5),pl('James Harden','b','CLE',12,4,7,2,22,3,18.5,18.5),pl('Anthony Davis','c','WAS',13,8,2,0,24,4,24.5,19.5),{...pl('Kyshawn George','d','WAS',3,1,1,1,4,1,14.5,13.5),lv:{}},{...pl('Dean Wade','e','CLE',6,2,0,2,14,1,0,7.5),pre:{}}],pre:true,odds_at:iso(24)},q:{ok:true,q:'Q3',P:{a:{1:{pts:8,reb:1,ast:2,tpm:1},2:{pts:7,reb:1,ast:1,tpm:1}}}}};
const R='tools/test/live_data.json';const real=fs.existsSync(R)?JSON.parse(fs.readFileSync(R)):null;
if(real){const sh=Date.now()-Date.parse(real.taken);real.game.odds_at=new Date(Date.parse(real.game.odds_at)+sh).toISOString()}
(async()=>{const b=await chromium.launch();
 for(const [tag,D,w] of [['s',M,390],['s',M,360],['s',M,1366],...(real?[['real',real,390]]:[]),['empty',{live:{ok:true,g:[],next:[{a:'POR',h:'BOS',t:new Date(Date.now()+36e5*20).toISOString()}]}},390],['down',null,390]]){
  const errs=[],hits=[];const ctx=await b.newContext({viewport:{width:w,height:w<1000?844:900},deviceScaleFactor:w===390?3:1,isMobile:w<1000,hasTouch:w<1000,timezoneId:'America/New_York'});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
   if(u.pathname.startsWith('/api/live')){hits.push(u.pathname);if(!D)return J({ok:false},502);if(u.pathname==='/api/live')return J(D.live);if(/game/.test(u.pathname))return J({...D.game,g:D.live.g.find(g=>g.id===u.searchParams.get('id'))});return J(D.q)}
   if(u.pathname.startsWith('/api/'))return J({ok:false},503);
   const f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));if(w===390)await p.setViewportSize({width:390,height:tag==='real'||tag==='s'?1010:844});await p.addInitScript(()=>localStorage.setItem('sport','nba'));
  await p.goto('https://rjbetzhq.com/#props');await p.waitForTimeout(3000);await p.click('.subnav:visible .snb:has-text("Live")');await p.waitForTimeout(1800);
  const T=()=>p.evaluate(()=>document.getElementById('lqout').innerText.replace(/\s+/g,' ').slice(0,900));
  const ov=()=>p.evaluate(()=>{const o=[];document.querySelectorAll('#lqout .lqc').forEach(c=>{const b=c.getBoundingClientRect();c.querySelectorAll('*').forEach(x=>{const r=x.getBoundingClientRect();if(r.width&&(r.right>b.right+1||r.left<b.left-1))o.push(x.className.baseVal||x.className||x.tagName)})});return JSON.stringify({cut:[...new Set(o)],side:document.documentElement.scrollWidth>document.documentElement.clientWidth,tab:document.querySelector('#rjbar .on span')?.innerText})});
  L('==',tag,w,await T());L('fit',await ov());await p.screenshot({path:`${OUT}/live-${tag}-${w}-list.png`});
  if(tag==='s'||tag==='real'){await p.locator('[data-lqp]').nth(tag==='real'?(D.pick||0):0).click();await p.waitForTimeout(900);L('player',await T());L('fit',await ov(),'stat boxes in one row',await p.evaluate(()=>new Set([...document.querySelectorAll('.lqst>span')].map(e=>Math.round(e.getBoundingClientRect().top))).size===1));await p.screenshot({path:`${OUT}/live-${tag}-${w}-player.png`,fullPage:w===390});
   for(const m of ['reb','ast','tpm','pra']){await p.locator(`.lqs [data-lqm=${m}]`).click();L(m,(await T()).slice(60,260),await ov())}
   await p.click('[data-lqback]');await p.locator('.lqs [data-lqm=reb]').click();L('reb list',(await T()).slice(0,500));
   if(tag==='s'&&w===390){await p.evaluate(()=>{location.hash='#props'});await p.waitForTimeout(500);L('props cards',await p.evaluate(()=>document.querySelectorAll('#plist article.pc').length),'live hidden',await p.evaluate(()=>document.getElementById('pg-livenow').hidden))}}
  L('api',hits.join(' '),'errors',JSON.stringify(errs));await ctx.close()}
 await b.close();fs.writeFileSync(OUT+'/live-log.txt',log.join('\n'))})().catch(e=>{fs.writeFileSync(OUT+'/live-log.txt',log.join('\n')+'\nFAIL '+e.stack)});
