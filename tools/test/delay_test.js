// Page-load test with the odds answer delayed (no taps, no tab changes): cards must say "Loading odds…", then redraw with PropLine odds.
// Serves a clone of the branch named in SITEREF. TEST ONLY mock odds: each prop's Kalshi line from the page's own oddsdata, minus 1 for DK.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site';
cp.execSync(`rm -rf ${root} && git clone -q --depth 1 -b ${REF} https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git ${root}`);
const OUT=process.cwd()+'/shots';fs.mkdirSync(OUT,{recursive:true});const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
const html=fs.readFileSync(root+'/index.html','utf8');const OD=JSON.parse(html.match(/id="oddsdata">([\s\S]*?)<\/script>/)[1]);
const KM={nba:{pts:'player_points',reb:'player_rebounds',ast:'player_assists',tpm:'player_threes',pra:'player_points_rebounds_assists'},nhl:{g:'player_goals',a:'player_assists',pts:'player_points'},nfl:{py:'player_pass_yds',ry:'player_rush_yds',rcy:'player_reception_yds',rec:'player_receptions'}};
const now=new Date().toISOString();
const body=sp=>{const p=[];for(const[k,v]of Object.entries(OD.p[sp]||{})){const[n,c]=k.split('|');const m=KM[sp][c];if(!m||v.l==null)continue;const l=v.l>=2?v.l-1:v.l;p.push({n,m,bk:{dk:[l,-115,-105,now],fn:[l,-110,-110,now]}})}
  if(sp==='nhl'){const seen=new Set();for(const k of Object.keys(OD.p.nhl||{})){const n=k.split('|')[0];if(seen.has(n))continue;seen.add(n);p.push({n,m:'player_shots_on_goal',bk:{dk:[3.5,-115,-105,now],fn:[3.5,-110,-110,now]}})}}
  return JSON.stringify({ok:true,fetched_at:now,ttl:300,markets:Object.values(KM[sp]).concat(sp==='nhl'?['player_shots_on_goal']:[]),g:[{id:'x',t:now,al:'A',hl:'H',gl:{},p}]})};
(async()=>{const b=await chromium.launch();
 const run=async(sp,hash,list,mode)=>{const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname==='/api/odds'){await new Promise(z=>setTimeout(z,4000));if(mode==='fail')return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"error":"x"}'});return r.fulfill({status:200,contentType:'application/json',body:body(u.searchParams.get('sport'))})}
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(2000);
  const cnt=async()=>p.evaluate(l=>{const t=document.getElementById(l);const tx=t?t.innerText:'';return{cards:t?t.querySelectorAll('.pc').length:0,dk:(tx.match(/No DraftKings line/g)||[]).length,loading:(tx.match(/Loading odds/g)||[]).length,notload:(tx.match(/aren't loading/g)||[]).length,plx:t?t.querySelectorAll('details.bkx.plx').length:0,y:scrollY,
    lines:[...(t?t.querySelectorAll('.pc'):[])].slice(0,4).map(c=>{const m=c.innerText.match(/line (\d+(\.\d+)?)/i);return(c.querySelector('.nm')||c).innerText.split('\n')[0].slice(0,22)+' '+(m?m[1]:'?')})}},list);
  L(sp,mode,'before odds',JSON.stringify(await cnt()));
  if(mode!=='fail'){await p.evaluate(()=>scrollTo(0,900));}
  await p.screenshot({path:`${OUT}/delay-${sp}-${mode}-before.png`});
  await p.waitForTimeout(7000);
  L(sp,mode,'after odds',JSON.stringify(await cnt()));
  if(sp==='nba'&&mode==='ok'){const bar=await p.evaluate(()=>{const c=[...document.querySelectorAll('#plist .pc')].find(x=>/RJ Barrett/.test(x.innerText));return c?(c.innerText.match(/line (\d+(\.\d+)?)/i)||[])[1]:'not in first page'});L('RJ Barrett line after odds:',bar,'(Kalshi 24.5, mock DK 23.5)')}
  await p.screenshot({path:`${OUT}/delay-${sp}-${mode}-after.png`});
  L(sp,mode,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()};
 const ON=(process.env.ONLY||'nba,nhl,nfl,fail').split(',');if(ON.includes('nba'))await run('nba','props','plist','ok');if(ON.includes('nhl'))await run('nhl','nhprops','nhlist','ok');if(ON.includes('nfl'))await run('nfl','nprops','nlist','ok');if(ON.includes('fail'))await run('nba','props','plist','fail');
 fs.writeFileSync(OUT+'/delay-log.txt',log.join('\n'));await b.close()})();
