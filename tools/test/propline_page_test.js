// Page test for propline.js with made-up odds (test only, never served). Run in the "Site check" Action.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const errs=[];
 for (const mode of ['nokey','data']){
 const ctx=await b.newContext();const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(mode+': '+e.message));
 const root=process.cwd();const fs=require('fs');
 await p.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname.startsWith('/api/odds')){
     if(mode==='nokey')return r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({ok:false,error:'no_key'})});
     const sp=u.searchParams.get('sport');
     const g=sp==='nba'?[{id:'e1',al:'Portland Trail Blazers',hl:'Charlotte Hornets',t:new Date(Date.now()+3600e3).toISOString(),live:false,gl:{dk:{ml:{a:150,h:-180},sp:{a:[4.5,-110],h:[-4.5,-110]},tot:{o:[228.5,-110],u:[228.5,-110]}},fd:{ml:{a:155,h:-185}}},
       p:[{n:'Brandon Miller',m:'player_points',bk:{dk:[18.5,-125,-102,new Date().toISOString(),{'20.5':[150,-190]}],fd:[18.5,-118,-108,null,null],kal:[19.5,105,-120,null,null]}}]},{id:'e2',al:'Chicago Bulls',hl:'Dallas Mavericks',t:new Date(Date.now()-3600e3).toISOString(),live:true,gl:{dk:{ml:{a:-140,h:120},sp:{a:[-2.5,-110],h:[2.5,-110]},tot:{o:[221.5,-112],u:[221.5,-108]}},fn:{ml:{a:-135,h:115}}},p:[{n:'Josh Giddey',m:'player_assists',bk:{dk:[7.5,-110,-110,null,null]}}]}]:[];
     return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,sport:sp,fetched_at:new Date().toISOString(),ttl:45,markets:['player_points'],g})});}
   let f=root+(u.pathname==='/'?'/index.html':u.pathname);
   if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':'text/html';
   return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)});});
 await p.goto('https://rjbetzhq.com/#odds');await p.waitForTimeout(3000);
 console.log(mode,'board:',(await p.$eval('#oddsout',e=>e.innerText)).slice(0,500).replace(/\n/g,' | '));
 const bf=await p.evaluate(()=>JSON.stringify(XT.bookFor('nba','Brandon Miller','pts')));console.log(mode,'bookFor:',bf);
 const bk=await p.evaluate(()=>XT.bk('nba','Brandon Miller','pts',19.5,'Over').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '));console.log(mode,'bk:',bk.slice(0,400));
 await p.goto('https://rjbetzhq.com/#live');await p.waitForTimeout(2500);console.log(mode,'live box:',(await p.$eval('#plliveout',e=>e.innerText)).replace(/\n/g,' | ').slice(0,400));
 await p.goto('https://rjbetzhq.com/#props');await p.waitForTimeout(2500);
 console.log(mode,'props page cards:',await p.$$eval('#pg-props article',a=>a.length).catch(()=>'?'));
 const cov=await p.evaluate(()=>{const o={};const D=window.NBAD,H=window.NHLH,F=window.NFLH;try{const pl=D.players.filter(P=>P.mp>=18&&D.games.some(g=>g.away===P.t||g.home===P.t));o.nba=['pts','reb','ast','tpm','blk','tov'].map(m=>m+' '+pl.filter(P=>XT.hasOdds('nba',P.n,m)).length+'/'+pl.length).join(', ')}catch(e){o.nba='err '+e.message}
   try{const pl=H.HD.players.filter(P=>H.HD.games.some(g=>g.away===P.t||g.home===P.t));o.nhl=H.MK.map(k=>k+' '+pl.filter(P=>XT.hasOdds('nhl',P.n,k)).length+'/'+pl.length).join(', ')}catch(e){o.nhl='err '+e.message}
   try{o.scan=['nba','nhl','nfl'].map(sp=>sp+' '+XT.scan(sp).length).join(', ')}catch(e){o.scan='err '+e.message}return o});
 console.log(mode,'odds coverage:',JSON.stringify(cov));
 const pods=await p.evaluate(()=>['nba','nfl','nhl'].map(sp=>{try{return sp+': '+XT.pod(sp).slice(0,3).map(c=>c.P.n+' '+c.lean+' '+c.line+' '+c.m+' (book '+(c.bl?c.bl.b+' '+c.bl.l:'none')+', score '+c.score+(c.locked?', locked':'')+')').join(' | ')}catch(e){return sp+' err '+e.message}}));
 console.log(mode,'tonights3:',JSON.stringify(pods));
 await p.setViewportSize({width:390,height:844});await p.goto('https://rjbetzhq.com/#three');await p.waitForTimeout(2500);
 console.log(mode,'three page scrollY:',await p.evaluate(()=>scrollY),'title top:',await p.evaluate(()=>{const h=document.querySelector('#pg-three>h1');const sn=document.querySelector('#pg-three>.subnav');return h?Math.round(h.getBoundingClientRect().top)+' subnav bottom '+(sn?Math.round(sn.getBoundingClientRect().bottom):'none'):'none'}));
 console.log(mode,'props count text:',await p.evaluate(()=>[...document.querySelectorAll('[id$=count]')].map(e=>e.id+'='+e.textContent).join(' | ')));
 await ctx.close();}
 console.log('ERRORS',errs.slice(0,10));await b.close();})();
