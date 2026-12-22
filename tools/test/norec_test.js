// Record off the site: visit pages per sport at phone size and look for any win-loss record, W/L tags or win rate.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REFS=(process.env.REFS||'main').split(/\s+/).filter(Boolean);const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
const BAD=/\b\d{1,3}-\d{1,3}(-\d+)? (record|·)|\bRecord\b|Win rate|\bWIN\b|\bLOSS\b|CASH|MISSED|streak [WL]\d|Live record|pick tracker|Top Plays record/;
(async()=>{const b=await chromium.launch();
 for(const REF of REFS){const root='/tmp/site-nr-'+REF+'-'+Date.now();cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
  for(const sp of ['nba','nfl','nhl']){const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
   await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
    let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
    const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
   const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
   await p.addInitScript(s=>{try{localStorage.setItem('sport',s)}catch(e){}},sp);
   for(const h of [sp==='nba'?'home':sp==='nfl'?'nhome':'nhhome','three','topplays','brief','board','backtest','record','start']){
     await p.goto('https://rjbetzhq.com/#'+h);await p.waitForTimeout(h==='backtest'||h==='three'?3500:2200);
     const r=await p.evaluate(re=>{const m=[...document.querySelectorAll('main.page')].find(x=>!x.hidden);const t=m?m.innerText:'';const R=new RegExp(re);const hits=[];t.split('\n').forEach(l=>{if(R.test(l))hits.push(l.trim().slice(0,90))});return{h:location.hash,len:t.length,hits:hits.slice(0,6)}},BAD.source);
     L(REF,sp,h,'->',r.h,'len',r.len,'hits',JSON.stringify(r.hits));if(sp==='nba'&&['home','three','topplays'].includes(h))await p.screenshot({path:`${OUT}/nr-${REF}-${h}.png`,fullPage:false})}
   L(REF,sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()}}
 fs.writeFileSync(OUT+'/nr-log.txt',log.join('\n'));await b.close()})();
