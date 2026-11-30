/* Cards page: auto-built every time from the latest data (updates with the daily refresh) */
(function(){
const $=id=>document.getElementById(id);
const SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
const ini=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const rowOf=(sp,c)=>({name:c.P.n,ini:ini(c.P.n),tile:(/#[0-9a-fA-F]{3,6}/.exec(window.XT.av(sp,c.P))||['#444'])[0],play:c.lean+' '+c.line+' '+c.lab,sub:c.P.t+' '+(c.info.home?'vs':'@')+' '+c.info.opp+' · L10 '+c.h+'/'+c.n,big:(c.p*100).toFixed(0)+'%',col:c.lean==='Over'?'#16a34a':'#e11d48'});
let busy=false,built='';
function build(){const box=$('cardsauto');if(!box||busy)return;const s=$('sportsel'),sp=(s&&s.value)||'nba';if(!SPN[sp]){box.innerHTML='';return}
  const key=sp+'|'+(window.NBAD?window.NBAD.day:'');if(built===key&&box.innerHTML)return;busy=true;box.innerHTML='<div class="empty">Building today\'s cards…</div>';
  setTimeout(()=>{try{const POD=window.XT.pod(sp),seen=new Set(),top3=[];POD.forEach(c=>{if(top3.length<3&&!seen.has(c.id)){seen.add(c.id);top3.push(c)}});
    const imgs=[];
    if(top3.length)imgs.push([`Tonight's 3 to Watch · ${SPN[sp]}`,window.XT.poster("TONIGHT'S 3 TO WATCH",SPN[sp]+' · simulator chance for each play',top3.map(c=>rowOf(sp,c)),[])]);
    const t5=POD.slice(0,5);if(t5.length)imgs.push([`Top 5 plays · ${SPN[sp]}`,window.XT.poster('TOP 5 PLAYS',SPN[sp]+' · ranked by play score',t5.map(c=>rowOf(sp,c)),[])]);
    box.innerHTML=`<div class="swipe"><div class="swt">${imgs.map(([t,u])=>`<figure><img alt="${t}" src="${u}"><figcaption>${t}</figcaption></figure>`).join('')}</div></div><p class="mu">Built from the latest data each time you open this page, for the sport you picked (NBA, NFL or NHL). Press and hold an image to save it. 1080x1350.</p>`;built=key}
  catch(e){box.innerHTML='<div class="empty">Could not build the cards ('+String(e.message||e).slice(0,80)+')</div>'}busy=false},40)}
const run=()=>{if(location.hash==='#cards')build()};
addEventListener('hashchange',run);const s=$('sportsel');if(s)s.addEventListener('change',()=>{built='';setTimeout(run,50)});run();
})();
