// My Parlay sync, end to end: the real worker/members.js (with a local SQLite standing in for D1 and test-signed logins) + the real page.
// node tools/test/parsync_test.js          -> server part only
// BROWSER=1 node tools/test/parsync_test.js -> also two "devices" in Playwright
const fs=require('fs'),path=require('path'),{DatabaseSync}=require('node:sqlite'),{webcrypto:wc}=require('crypto');
const ROOT=path.resolve(__dirname,'../..');let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)))};
(async()=>{
 const W=await import(path.join(ROOT,'worker/members.js'));
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE parlay (n INTEGER PRIMARY KEY, u TEXT NOT NULL, k TEXT NOT NULL, leg TEXT NOT NULL, at INTEGER NOT NULL, UNIQUE (u, k))');
 const st=(sql,a=[])=>({bind:(...b)=>st(sql,b),run_:()=>{const o={};a.forEach((v,i)=>o['?'+(i+1)]=v);const s=db.prepare(sql);return{results:/^SELECT/.test(sql)?s.all(o):(s.run(o),[])}},all(){return Promise.resolve(this.run_())}});
 const DB={prepare:s=>st(s),batch:async q=>{db.exec('BEGIN');try{const r=q.map(x=>x.run_());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const TEAM='https://team.test',env={DB,TEAM,AUD:'siteaud'};
 const alg={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1])};
 const kp=await wc.subtle.generateKey(alg,true,['sign','verify']),evil=await wc.subtle.generateKey(alg,true,['sign','verify']);
 const jwk=await wc.subtle.exportKey('jwk',kp.publicKey);const rf=globalThis.fetch;
 globalThis.fetch=(u,o)=>String(u)===TEAM+'/cdn-cgi/access/certs'?Promise.resolve(new Response(JSON.stringify({keys:[{...jwk,kid:'k1'}]}))):rf(u,o);
 const e64=x=>Buffer.from(x).toString('base64url');
 const tok=async(email,o={},key=kp)=>{const h=e64(JSON.stringify({alg:'RS256',kid:'k1'})),p=e64(JSON.stringify({iss:TEAM,aud:['siteaud'],exp:Date.now()/1000+600,email,...o}));return h+'.'+p+'.'+e64(new Uint8Array(await wc.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,Buffer.from(h+'.'+p))))};
 const call=async(t,m='GET',b,h={})=>{const r=await W.default.fetch(new Request('https://rjbetzhq.com/api/me/parlay',{method:m,headers:{...(t?{'Cf-Access-Jwt-Assertion':t}:{}),...(m==='POST'?{Origin:'https://rjbetzhq.com','Content-Type':'application/json'}:{}),...h},body:b?JSON.stringify(b):undefined}),env);return{s:r.status,b:await r.json()}};
 const leg=(n,o={})=>({k:'nba|LAL|'+n+'|pts',sp:'nba',id:'LAL|'+n,m:'pts',line:20.5,side:'Over',odds:-110,...o});
 const A=await tok('Rj@Test.com'),A2=await tok('rj@test.com '),B=await tok('other@test.com');
 ok('no token refused',(await call(null)).s===401);
 ok('email sent by the page is ignored',(await call(null,'POST',{email:'rj@test.com',set:[leg('X')]},{'Cf-Access-Authenticated-User-Email':'rj@test.com'})).s===401);
 ok('forged signature refused',(await call(await tok('rj@test.com',{},evil))).s===401);
 ok('other app token refused',(await call(await tok('rj@test.com',{aud:['x']}))).s===401);
 ok('expired token refused',(await call(await tok('rj@test.com',{exp:1}))).s===401);
 ok('other site post refused',(await call(A,'POST',{set:[leg('X')]},{Origin:'https://evil.test'})).s===403);
 let r=await call(A,'POST',{u:null,set:[leg('One'),leg("De'Two Jr.")],del:[]});ok('two saved',r.b.legs.length===2,r);const ua=r.b.u;
 ok('same email any case, second device sees them',(await call(A2)).b.legs.length===2);
 ok('another member sees nothing',(await call(B)).b.legs.length===0);
 r=await call(B,'POST',{u:ua,set:[leg('Leak')],del:['nba|LAL|One|pts']});ok("another member can't write or delete with his id",r.b.other&&r.b.legs.length===0&&(await call(A)).b.legs.length===2,r);
 r=await call(A,'POST',{u:ua,set:[leg('One',{line:22.5})],del:["nba|LAL|De'Two Jr.|pts"]});ok('edit + remove',r.b.legs.length===1&&r.b.legs[0].line===22.5,r);
 r=await call(A,'POST',{u:ua,set:[leg('<img>'),leg('Y',{line:'1'}),{k:'z'},null],del:[]});ok('junk dropped',r.b.legs.length===1,r);
 await call(B,'POST',{set:Array.from({length:60},(_,i)=>leg('P'+i))});r=await call(B,'POST',{set:[leg('P61'),leg('P1',{line:1.5})]});ok('list capped at 60, edits still work',r.b.legs.length===60&&r.b.legs[1].line===1.5,r.b.legs.length);
 ok('no email stored',!JSON.stringify(db.prepare('SELECT * FROM parlay').all()).includes('@'));
 if(process.env.BROWSER){
  db.exec('DELETE FROM parlay');const pw=require('playwright'),errs=[];
  const CT={'.js':'application/javascript','.json':'application/json','.css':'text/css','.html':'text/html'};
  const open=async(br,email,vp,name)=>{const c=await br.newContext({viewport:vp}),p=await c.newPage(),d={c,p,down:false,t:await tok(email),posts:0};p.on('pageerror',e=>errs.push(name+': '+e.message));
   await c.route('**/*',async q=>{const u=new URL(q.request().url());if(u.hostname!=='rjbetzhq.com')return q.abort();
    if(u.pathname==='/api/me/parlay'){if(d.down)return q.abort();d.posts++;const rq=q.request(),x=await W.default.fetch(new Request(u,{method:rq.method(),headers:{'Cf-Access-Jwt-Assertion':d.t,Origin:'https://rjbetzhq.com','Content-Type':'application/json'},body:rq.method()==='POST'?rq.postData():undefined}),env);return q.fulfill({status:x.status,contentType:'application/json',body:await x.text()})}
    const f=ROOT+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return q.fulfill({status:404,body:''});return q.fulfill({status:200,contentType:CT[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
   d.go=async h=>{await p.goto('https://rjbetzhq.com/#'+h);await p.reload();await p.waitForTimeout(2500)};d.legs=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('parlay_v1')).map(l=>l.k));d.shown=()=>p.$$eval('#parout .leg',a=>a.map(x=>x.querySelector('.who').innerText.split('\n')[0]));
   d.back=()=>p.evaluate(()=>window.PARSYNC.sync()).then(()=>p.waitForTimeout(900));return d};
  const cr=await pw.chromium.launch(),wk=await pw.webkit.launch();
  const mac=await open(cr,'rj@test.com',{width:1366,height:900},'mac'),ph=await open(wk,'rj@test.com',{width:390,height:844},'phone');
  // picks he saved BEFORE this update: only parlay_v1 on the Mac, one of them a player who isn't on the slate
  await mac.go('parlay');const ids=await mac.p.evaluate(()=>window.NBAD.players.slice(0,3).map(P=>P.t+'|'+P.n));
  await mac.p.evaluate(ids=>{localStorage.removeItem('parlay_sync');localStorage.setItem('parlay_v1',JSON.stringify([{k:'nba|ZZZ|Old Pick|pts',sp:'nba',id:'ZZZ|Old Pick',m:'pts',line:10.5,side:'Over',odds:-110},...ids.map(i=>({k:'nba|'+i+'|pts',sp:'nba',id:i,m:'pts',line:12.5,side:'Over',odds:-110}))]))},ids);
  await ph.go('parlay');ok('phone starts empty',(await ph.legs()).length===0);
  await mac.go('parlay');ok('mac keeps its 4 and shows all 4',(await mac.legs()).length===4&&(await mac.shown()).length===4,await mac.shown());
  await ph.go('parlay');ok('phone now shows the same 4',JSON.stringify(await ph.legs())===JSON.stringify(await mac.legs())&&(await ph.shown()).length===4,await ph.shown());
  await ph.p.locator('#parout').screenshot({path:'shots/parsync-phone.png'}).catch(()=>{});await mac.p.screenshot({path:'shots/parsync-mac.png'}).catch(()=>{});
  const want=(await ph.shown())[2];await ph.p.locator('#parout .leg').nth(2).locator('[data-rm]').click();await ph.p.waitForTimeout(1500);
  ok('✕ removes the pick it sits on',!(await ph.shown()).includes(want)&&(await ph.shown()).length===3,await ph.shown());
  await mac.back();ok('removed on the phone, gone on the mac',!(await mac.shown()).includes(want)&&(await mac.legs()).length===3,await mac.shown());
  await mac.go('parlay');await ph.back();ok('and it stays gone after a reload',(await mac.legs()).length===3&&(await ph.legs()).length===3);
  await mac.p.locator('#parout .leg').last().locator('[data-ld$="|1"]').click();await mac.p.waitForTimeout(1500);await ph.back();ok('line change follows',(await ph.p.evaluate(()=>PAR.legs.at(-1).line))===13,await ph.p.evaluate(()=>PAR.legs));
  ph.down=true;await ph.go('props');const star=ph.p.locator('.star[data-sp]:not(.on):visible').first();const nk=await star.evaluate(b=>PAR.key(b.dataset.sp,b.dataset.id,b.dataset.m));await star.click();await ph.p.waitForTimeout(1200);
  ok('server unreachable: star still saves on the phone',(await ph.legs()).includes(nk)&&!(await mac.legs()).includes(nk));
  ph.down=false;await ph.back();await mac.back();ok('back online: it reaches the mac',(await mac.legs()).includes(nk));
  await mac.p.locator('#parclr').click();await mac.p.waitForTimeout(1500);await ph.back();ok('Clear all clears both',(await ph.legs()).length===0&&(await mac.legs()).length===0&&await ph.p.locator('.star.on').count()===0);
  await mac.p.evaluate(ids=>{PAR.legs=[{k:'nba|'+ids[0]+'|pts',sp:'nba',id:ids[0],m:'pts',line:12.5,side:'Over',odds:-110}];PAR.save();location.hash='#parlay'},ids);await mac.p.waitForTimeout(1500);
  ph.t=await tok('other@test.com');await ph.back();const mb=await open(cr,'other@test.com',{width:390,height:844},'other');await mb.go('parlay');ok('a different member on the phone gets their own (empty) list',(await ph.legs()).length===0&&(await mb.legs()).length===0);
  ph.t=await tok('rj@test.com');await ph.back();ok('back on his login: his pick is there',(await ph.legs()).length===1);
  const n0=mac.posts;await mac.p.evaluate(()=>{location.hash='#props'});await mac.p.waitForTimeout(6000);ok('no chatter when idle',mac.posts-n0<=1,mac.posts-n0);
  ok('no page errors',!errs.length,errs.slice(0,5));await cr.close();await wk.close()}
 console.log(bad?'FAILED '+bad:'ALL OK');process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
