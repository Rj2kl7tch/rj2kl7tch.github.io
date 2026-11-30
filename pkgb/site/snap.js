// Extracts today's Prop of the Day and Tonight's 3 for each sport from the built page. Usage: node snap.js index.html picks.json
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844}});
await pg.goto('file://'+require('path').resolve(process.argv[2])+'#home');await pg.waitForTimeout(1500);
const out=await pg.evaluate(()=>{const R={};
 const day={nba:()=>window.NBAD.day,nfl:()=>{const g=window.NFLH.ND.games;return [...new Set(g.map(x=>x.day))].sort()},nhl:()=>window.NHLH.HD.day};
 for(const sp of ['nba','nfl','nhl']){try{const pod=window.XT.pod(sp);const seen=new Set(),top=[];pod.forEach(c=>{if(top.length<3&&!seen.has(c.id)){seen.add(c.id);top.push(c)}});
  const f=(c,kind,rank)=>({kind,rank,sp,name:c.P.n,team:c.P.t,opp:c.info.opp,home:!!c.info.home,m:c.m,lab:c.lab,line:c.line,side:c.lean,score:c.score,p:+c.p.toFixed(3)});
  R[sp]={day:day[sp](),picks:top.map((c,i)=>f(c,'three',i))}}catch(e){R[sp]={err:String(e)}}}
 return R});
require('fs').writeFileSync(process.argv[3],JSON.stringify(out));console.log(JSON.stringify(out).slice(0,300));await b.close()})();
