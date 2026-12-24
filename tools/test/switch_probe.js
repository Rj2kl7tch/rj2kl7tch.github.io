const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');const log=[];
(async()=>{const b=await chromium.launch();for(const REF of ['main','seeall-fix']){const root='/tmp/site-sw-'+REF;cp.execFileSync('git',['clone','-q','--depth','1','-b',REF,'https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git',root]);
 for(const sp of ['nfl','nhl']){const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,body:'{"ok":false}'});let f=root+(u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(f)})});
 const p=await ctx.newPage();await p.addInitScript(s=>localStorage.setItem('sport',s),sp);
 await p.goto('https://rjbetzhq.com/#'+(sp==='nfl'?'nhome':'nhhome'));await p.waitForTimeout(7000);
 await p.evaluate(()=>{const e=document.getElementById('sportsel');e.value='nba';e.dispatchEvent(new Event('change',{bubbles:true}))});
 for(const t of [500,1500,3000,6000]){await p.waitForTimeout(t);log.push([REF,sp,'+'+t,await p.evaluate(()=>{const v=[...document.querySelectorAll('main.page')].filter(x=>!x.hidden).map(x=>x.id).join();const q=document.querySelector('#pg-home .ibhome'),x=document.querySelector('#pg-home .ibhomebox');return JSON.stringify({hash:location.hash,v,sec:!!(q&&q.offsetParent),box:x&&x.outerHTML.slice(0,80),n:INJB.list('nba').length})})].join(' '))}
 await ctx.close()}}
 console.log(log.join('\n'));fs.writeFileSync('shots/switch-log.txt',log.join('\n'));await b.close()})();
