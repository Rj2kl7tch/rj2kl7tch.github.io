// Matchup filter test on a phone-size screen: tap Good/Neutral/Tough, then switch stat tab, Table view and an odds redraw; the filter must hold.
const {chromium}=require('playwright');const fs=require('fs');const cp=require('child_process');
const REF=process.env.SITEREF||'main';const root='/tmp/site2';
cp.execSync(`rm -rf ${root} && git clone -q --depth 1 -b ${REF} https://github.com/Rj2kl7tch/rj2kl7tch.github.io.git ${root}`);
const OUT=process.cwd()+'/shots';const log=[];const L=(...a)=>{const s=a.join(' ');console.log(s);log.push(s)};
const html=fs.readFileSync(root+'/index.html','utf8');const OD=JSON.parse(html.match(/id="oddsdata">([\s\S]*?)<\/script>/)[1]);
const KM={nba:{pts:'player_points',reb:'player_rebounds',ast:'player_assists',tpm:'player_threes',pra:'player_points_rebounds_assists'},nhl:{g:'player_goals',a:'player_assists',pts:'player_points'},nfl:{py:'player_pass_yds',ry:'player_rush_yds',rcy:'player_reception_yds',rec:'player_receptions'}};
const now=new Date().toISOString();
const body=sp=>{const p=[];for(const[k,v]of Object.entries(OD.p[sp]||{})){const[n,c]=k.split('|');const m=KM[sp][c];if(!m||v.l==null)continue;p.push({n,m,bk:{dk:[v.l,-115,-105,now]}})}
  if(sp==='nhl'){const seen=new Set();for(const k of Object.keys(OD.p.nhl||{})){const n=k.split('|')[0];if(seen.has(n))continue;seen.add(n);p.push({n,m:'player_shots_on_goal',bk:{dk:[2.5,-115,-105,now]}})}}
  return JSON.stringify({ok:true,fetched_at:now,ttl:300,markets:Object.values(KM[sp]).concat(['player_shots_on_goal']),g:[{id:'x',t:now,al:'A',hl:'H',gl:{},p}]})};
(async()=>{const b=await chromium.launch();
 const run=async(sp,hash,list)=>{const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await ctx.route('https://rjbetzhq.com/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname==='/api/odds'){await new Promise(z=>setTimeout(z,1500));return r.fulfill({status:200,contentType:'application/json',body:body(u.searchParams.get('sport'))})}
   if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
   let f=root+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   const ct=f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':f.endsWith('.css')?'text/css':'text/html';return r.fulfill({status:200,contentType:ct,body:fs.readFileSync(f)})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{try{localStorage.setItem('sport',s);localStorage.setItem('rjb_props_view','cards');localStorage.removeItem('rjb_mu_filter')}catch(e){}},sp);
  await p.goto('https://rjbetzhq.com/#'+hash);await p.waitForTimeout(4000);
  const st=async tag=>{const r=await p.evaluate(l=>{const box=document.getElementById(l);const all=[...box.querySelectorAll('article.pc[data-id]')];const vis=all.filter(c=>getComputedStyle(c).display!=='none');
    const lab=c=>{const m=c.querySelector('.rbmu');return m?m.className.split(' ')[1]:'none'};const cnt={};vis.forEach(c=>{const k=lab(c);cnt[k]=(cnt[k]||0)+1});
    const tw=box.parentNode.querySelector('.rbtab');const trs=tw&&!tw.hidden?[...tw.querySelectorAll('tbody tr')].map(t=>{const m=t.querySelector('td.rbm');return m?m.className.split(' ')[1]:'?'}):null;const tc={};(trs||[]).forEach(k=>tc[k]=(tc[k]||0)+1);
    const mb=box.parentNode.querySelector('.rbmf');return{cards:all.length,visible:vis.length,labels:cnt,table:trs?tc:null,bar:mb&&!mb.hidden?mb.innerText.replace(/\s+/g,' '):'NO BAR',on:mb&&mb.querySelector('button.on')&&mb.querySelector('button.on').dataset.f}},list);L(sp,tag,JSON.stringify(r))};
  await st('start');
  const tap=async f=>{await p.click(`.rbmf:not([hidden]) button[data-f="${f}"]`);await p.waitForTimeout(1500)};
  await tap('g');await st('Good');await p.screenshot({path:`${OUT}/mf-${sp}-good.png`});
  await tap('y');await st('Neutral');await tap('r');await st('Tough');await tap('g');
  const tab=sp==='nba'?'#mkts .mk:nth-child(2)':sp==='nfl'?'#nmseg .mk:nth-child(2)':'#nhmseg .mk:nth-child(2)';
  try{await p.click(tab);await p.waitForTimeout(1500);await st('Good after stat tab')}catch(e){L(sp,'tab click failed',e.message.slice(0,80))}
  await p.evaluate(()=>dispatchEvent(new Event('rjodds')));await p.waitForTimeout(1200);await st('Good after odds redraw');
  await p.click('.rbview:not([hidden]) button[data-v="table"]');await p.waitForTimeout(2500);await st('Good in Table');await p.screenshot({path:`${OUT}/mf-${sp}-table.png`});
  await p.click('.rbview:not([hidden]) button[data-v="cards"]');await p.waitForTimeout(1200);
  await p.reload();await p.waitForTimeout(4000);await st('Good after reload');
  await tap('all');await st('All again');
  L(sp,'page errors',errs.length?errs.join(' | '):'none');await ctx.close()};
 await run('nba','props','plist');await run('nfl','nprops','nlist');await run('nhl','nhprops','nhlist');
 fs.writeFileSync(OUT+'/mf-log.txt',log.join('\n'));await b.close()})();
