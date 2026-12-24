// Home scores box with a made-up ESPN scoreboard in ESPN's shape (test only, never served): live, final, postponed, feed down, one sport down, new minute.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const OUT=process.cwd()+'/shots',REF=process.env.SITEREF||'main',log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
(async()=>{const b=await chromium.launch(),root='/tmp/site-sc';cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
 const D=JSON.parse(fs.readFileSync(root+'/index.html','utf8').match(/id="scoresdata"[^>]*>(.*?)<\/script>/s)[1]);
 const NOW='2026-12-24T03:40:00Z',nba=D.games.filter(g=>g.sp==='nba'&&g.d==='2026-12-23');L('morning copy NBA Dec 23:',nba.length,nba.map(g=>g.st).join());
 const ESAB={nfl:{WAS:'WSH',LA:'LAR'},nhl:{LAK:'LA',UTAH:'UTA'}};
 const ev=(sp,g,st,as,hs,i)=>({id:String(9000+i),date:new Date(g.d+'T'+g.t+':00-05:00').toISOString().replace(':00.000Z','Z'),status:{type:{state:st==='off'?'post':st,completed:st==='post'}},competitions:[{timeValid:true,competitors:[{homeAway:'home',score:String(hs),team:{abbreviation:(ESAB[sp]||{})[g.h]||g.h,displayName:g.hn==='Los Angeles Clippers'?'LA Clippers':g.hn}},{homeAway:'away',score:String(as),team:{abbreviation:(ESAB[sp]||{})[g.a]||g.a,displayName:g.an==='Los Angeles Clippers'?'LA Clippers':g.an}}]}]});
 let bump=0,down={},calls=[];
 const feed=sp=>{const days=['2026-12-22','2026-12-23'];const G=D.games.filter(g=>g.sp===sp&&days.includes(g.d));return{events:G.map((g,i)=>{if(g.st==='final')return ev(sp,g,'post',g.as,g.hs,i);const k=i%5;return k<2?ev(sp,g,'post',101+i,99,i):k===4&&i<6?ev(sp,g,'off',0,0,i):g.t>'22:35'?ev(sp,g,'pre',0,0,i):ev(sp,g,'in',60+i+bump,58,i)}).concat(sp==='nhl'?[ev('nhl',{d:'2026-12-23',t:'19:00',a:'LAK',h:'UTAH',an:'Los Angeles Kings',hn:'Utah Mammoth'},'in',2,1,77)]:[])}};
 for(const [w,h,ph] of [[390,844,true],[1440,900,false]])for(const mode of ['live','down','nhldown','shape']){const errs=[];bump=0;calls=[];
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ph?2.5:1,isMobile:ph,hasTouch:ph,timezoneId:'America/Los_Angeles'});
  await ctx.route('https://site.api.espn.com/**',r=>{const u=r.request().url(),sp=/basketball/.test(u)?'nba':/football/.test(u)?'nfl':'nhl';if(u.includes('dates='))calls.push(sp+' '+u.split('dates=')[1]);
   if(mode==='down'||(mode==='nhldown'&&sp!=='nba'))return r.abort();return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:mode==='shape'?'{"code":400}':JSON.stringify(u.includes('dates=')?feed(sp):{events:[]})})});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date(NOW)});
  await p.addInitScript(()=>{try{localStorage.setItem('sport','nba')}catch(e){}});
  await p.goto('https://rjbetzhq.com/#home');await p.waitForTimeout(3500);const T=w+' '+mode;
  const st=()=>p.evaluate(()=>{const b=[...document.querySelectorAll('.scorebox')].find(x=>x.offsetParent);const c=[...b.querySelectorAll('.sbc:not([aria-hidden])')];return JSON.stringify({top:b.querySelector('.sbd').innerText+' / '+b.querySelector('.sbcnt').innerText,chips:b.querySelector('.sbchips').innerText.replace(/\s+/g,' '),foot:b.querySelector('.sbfoot').innerText,cards:c.length,first:c.slice(0,7).map(x=>x.innerText.replace(/\s+/g,' ')),left:Math.round(b.querySelector('.sbstrip').scrollLeft)})});
  L(T,await st());const box=p.locator('.scorebox:visible').first();await box.screenshot({path:`${OUT}/sc-${w}-${mode}.png`});
  if(mode==='live'){const n=calls.length;L(T,'calls',calls.join(', '));
   const l0=await p.evaluate(()=>[...document.querySelectorAll('.scorebox')].find(x=>x.offsetParent).querySelector('.sbstrip').scrollLeft);bump=7;await p.clock.fastForward(61000);await p.waitForTimeout(900);const s1=await st();L(T,'after a minute: strip was at',Math.round(l0),s1,'new calls',calls.slice(n).join(', '));
   for(const s of ['nba','nhl','nfl','all']){await p.locator(`.scorebox:visible [data-s="${s}"]`).first().click();const q=JSON.parse(await st());L(T,'chip',s,q.top,q.cards,q.first.slice(0,3).join(' ; '))}
   await p.locator('.scorebox:visible [data-n="-1"]').first().click();L(T,'day before',JSON.parse(await st()).top);await p.locator('.scorebox:visible [data-n="1"]').first().click();L(T,'back',JSON.parse(await st()).top);
   const c0=calls.length;await p.evaluate(()=>{location.hash='#props'});await p.waitForTimeout(500);await p.clock.fastForward(130000);await p.waitForTimeout(400);L(T,'calls while off Home:',calls.length-c0);
   await p.evaluate(()=>{location.hash='#home'});await p.waitForTimeout(900);L(T,'calls on return:',calls.length-c0)}
  L(T,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}
 fs.writeFileSync(OUT+'/scores-log.txt',log.join('\n'));await b.close()})();
