// Locks each sport's Tonight's 3 for today at the DraftKings line (Fanatics if DK has none), once DK has posted props.
// RJ, Dec 21 2026: "wait for DK" so the Tonight's 3 record is graded at the real book line, not an early Kalshi or projected line.
// Runs in the "Live prop lines" Action right after the DK pull. Writes data/locks.json and data/locks.js (window.RJLOCKS).
// A sport is locked once per day and never changed. It locks when DK has props up for most of today's games,
// or at the 3:30 PM / 6:30 PM pulls with whatever DK has posted, so a slow book never leaves the day empty.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');const LJ=path.join(ROOT,'data/locks.json'),LS=path.join(ROOT,'data/locks.js');
const et=d=>d.toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const etHour=d=>+d.toLocaleString('en-US',{timeZone:'America/New_York',hour:'numeric',hour12:false})%24;
(async()=>{
 const now=new Date(),today=et(now),hr=etHour(now);
 let L=[];try{L=JSON.parse(fs.readFileSync(LJ,'utf8'))}catch(e){}
 const cut=et(new Date(now-14*864e5));L=L.filter(x=>x.d>=cut);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});
 await p.route('https://rjbetzhq.com/**',r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:404,body:'{}'});
   const f=path.join(ROOT,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!f.startsWith(ROOT)||!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
 await p.route(/^https?:\/\/(?!rjbetzhq\.com)/,r=>r.abort());
 await p.goto('https://rjbetzhq.com/#home');await p.waitForTimeout(3000);
 const out=await p.evaluate(({today,hr,have})=>{const R={},S=window.SGO||{},nowMs=Date.now();window.XT_NOLOCK=1;
  const etd=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  for(const sp of ['nba','nfl','nhl']){try{
   if(have.includes(sp)){R[sp]={skip:'already locked'};continue}
   const G=((S.g&&S.g[sp])||[]).filter(g=>etd(g.t)===today);
   if(!G.length){R[sp]={skip:'no DK games today'};continue}
   const up=G.filter(g=>(g.p||[]).length>=10).length,cov=up/G.length;
   if(cov<0.75&&hr<15){R[sp]={skip:'DK props up for '+up+' of '+G.length+' games, waiting'};continue}
   const picks=[],seen=new Set();
   for(const c of XT.pod(sp)){if(picks.length>=3)break;if(seen.has(c.id)||!c.bl)continue;
     const r=XT.sgoRow&&XT.sgoRow(sp,c.P.n,c.m),t=r&&r.gm&&r.gm.t?Date.parse(r.gm.t):null;if(t!=null&&t<nowMs+5*6e4)continue; // game already started
     seen.add(c.id);picks.push({d:today,kind:'three',rank:picks.length,sp,name:c.P.n,team:c.P.t,opp:c.info.opp,home:!!c.info.home,m:c.m,lab:c.lab,line:c.line,side:c.lean,
       score:c.score,p:+c.p.toFixed(3),book:c.bl.b,price:c.lean==='Over'?c.bl.o:c.bl.u,locked_at:new Date().toISOString()})}
   R[sp]=picks.length?{picks,cov:up+'/'+G.length}:{skip:'no play with a DK line yet'}}catch(e){R[sp]={err:String(e)}}}
  return R},{today,hr,have:L.filter(x=>x.d===today).map(x=>x.sp)});
 await b.close();
 let add=0;for(const sp in out){const o=out[sp];if(o.picks){L=L.concat(o.picks);add+=o.picks.length;console.log(sp,'locked ('+o.cov+' games with DK props):',o.picks.map(x=>`${x.name} ${x.side} ${x.line} ${x.lab||x.m} ${x.book} ${x.price}`).join(' | '))}
   else console.log(sp,o.skip||o.err)}
 if(add){L.sort((a,b)=>(a.d+a.sp+a.rank).localeCompare(b.d+b.sp+b.rank));fs.writeFileSync(LJ,JSON.stringify(L,null,0));}
 if(add||!fs.existsSync(LS))fs.writeFileSync(LS,'window.RJLOCKS='+JSON.stringify(L)+';\n');
})().catch(e=>{console.error(e);process.exit(1)});
