/* RJ2KLTCH Classic dashboard: builds the home cards from the app's own data.
   The original dashboard (.dash) and checklist stay in the page, hidden, so
   their data and click handlers keep working. */
(function(){
  var HOME={'pg-home':'nba','pg-nhome':'nfl','pg-nhhome':'nhl'};
  var SPN={nba:'NBA',nfl:'NFL',nhl:'NHL'};
  var LAB={Points:'Pts',Rebounds:'Reb',Assists:'Ast',Threes:'3PM','Shots on goal':'SOG','Receiving yards':'Rec Yds','Rushing yards':'Rush Yds','Passing yards':'Pass Yds',Receptions:'Rec'};
  var UNIT=10;
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function $(id){return document.getElementById(id)}
  function fo(n){n=Math.round(+n);return isNaN(n)?'–':(n>0?'+':'')+n}
  function dec(o){return o>0?1+o/100:1+100/-o}
  function imp(o){return o>0?100/(o+100):-o/(-o+100)}
  function pct(x,d){return (x*100).toFixed(d==null?1:d)+'%'}
  function short(n){var p=String(n).split(' ');return p.length>1?p[0][0]+'. '+p.slice(1).join(' '):n}
  function lab(l){return LAB[l]||l}
  function tf(t){var m=/^(\d{1,2}):(\d{2})$/.exec(String(t||''));if(!m)return t||'';var h=+m[1];return((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')}
  function todayET(){try{return new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})}catch(e){return ''}}
  function oddsNum(s){var m=/[+-]\d{3,4}/.exec(String(s||''));return m?+m[0]:-110}
  function ic(d){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'}
  var I={
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x:'<path d="M7 7l10 10M17 7L7 17"/>',
    wallet:'<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z"/><path d="M4 7l11-3v3"/><circle cx="16" cy="13.5" r="1.2"/>',
    star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    fire:'<path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.8 3.3-5.6 3.8-9.3 2.2 1.3 3.4 3.6 3.2 6 1-.6 1.7-1.7 1.9-3 2 1.6 4.1 3.8 4.1 6.6 0 3.4-2.5 5.9-6.5 5.9z"/>',
    play:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
    bolt:'<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M16 5.5h3a3 3 0 0 1-3 3.5M8 5.5H5a3 3 0 0 0 3 3.5"/><path d="M12 13v4M8.5 20h7M10 17h4"/>',
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    ai:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.2h5"/>',
    chart:'<path d="M5 20V10M10 20V4M15 20v-7M20 20V8"/>',
    bets:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    cal:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>'
  };
  function head(icon,title,right,cls){return '<div class="cd-h"><span class="cd-hi '+(cls||'')+'">'+ic(I[icon])+'</span><h3>'+esc(title)+'</h3>'+(right||'')+'</div>'}
  function more(href,txt){return '<a class="cd-more" href="'+href+'">'+esc(txt||'View all')+' '+ic(I.arrow)+'</a>'}
  function avStyle(s,t,n){try{return XT.av(s,{t:t,n:n})}catch(e){return ''}}
  function ini(n){return String(n||'').split(' ').map(function(w){return w[0]||''}).join('').slice(0,2).toUpperCase()}
  function face(s,t,n,cls){return '<span class="pav '+(cls||'')+'" data-pk="'+s+'|'+esc(n)+'" style="'+avStyle(s,t,n)+'">'+esc(ini(n))+'</span>'}
  function team(s,t){return '<span class="cd-tm" style="'+avStyle(s,t,t)+'">'+esc(t)+'</span>'}

  function spark(vals,w,h,line){
    vals=(vals||[]).filter(function(v){return v!=null&&!isNaN(v)});if(vals.length<2)return '';
    var mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals),rg=mx-mn||1,pts=vals.map(function(v,i){return [i*(w/(vals.length-1)),h-3-((v-mn)/rg)*(h-6)]});
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join(' ');
    var ln=line!=null?'<line x1="0" x2="'+w+'" y1="'+(h-3-((line-mn)/rg)*(h-6)).toFixed(1)+'" y2="'+(h-3-((line-mn)/rg)*(h-6)).toFixed(1)+'" class="cd-ln"/>':'';
    return '<svg class="cd-spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'+ln+'<path class="cd-fill" d="'+d+' L'+w+' '+h+' L0 '+h+' Z"/><path class="cd-stroke" d="'+d+'"/></svg>';
  }
  function series(s,x,n){try{if(s==='nba')return NBAH.logsOf(x.P,x.m,n).map(function(q){return q.v});var H=s==='nfl'?NFLH:NHLH;return H.vals(x.P,H.M[x.m]).slice(-n)}catch(e){return []}}

  /* ---------- cards ---------- */
  function banner(){
    return '<section class="cd-ban" aria-label="RJ2KLTCH"><div class="cd-bant"><h1>RJ2K<span>LTCH</span></h1><p>Every tool you need to find a play, in one place.</p></div></section>';
  }
  function checklist(pg){
    var items=[].slice.call((pg||document).querySelectorAll('.dchk .dci'));if(!items.length)return '';
    var done=0,rows=items.map(function(it,i){var t=it.querySelector('.dct'),g=it.querySelector('.dcg b'),sm=it.querySelector('.dcg small'),on=t&&t.getAttribute('aria-pressed')==='true'||it.classList.contains('done');if(on)done++;
      return '<li class="'+(on?'on':'')+'"><button type="button" class="cd-ck" data-ck="'+i+'" aria-pressed="'+on+'" aria-label="Mark '+esc(g?g.textContent:'')+' done">'+(on?ic(I.check):'')+'</button><button type="button" class="cd-cg" data-cg="'+i+'"><b>'+esc(g?g.textContent:'')+'</b>'+(sm?'<small>'+esc(sm.textContent)+'</small>':'')+'</button></li>'}).join('');
    return '<section class="cd-card cd-chk">'+head('check',"Today's checklist",'<span class="cd-cnt">'+done+' / '+items.length+'</span>','blue')+'<ul>'+rows+'</ul></section>';
  }
  function settle(list){var c=0,w=0,l=0,u=0,st=0,curve=[0];list.forEach(function(p){if(p.res!=='W'&&p.res!=='L')return;var un=+p.u||1,o=oddsNum(p.odds);if(p.res==='W'){w++;u+=un*(dec(o)-1)}else{l++;u-=un}st+=un;curve.push(u)});return{w:w,l:l,u:u,st:st,curve:curve}}
  function bankroll(){
    var mine=[];try{mine=JSON.parse(localStorage.getItem('plays_v1')||'[]')||[]}catch(e){}
    var r=settle(mine),own=r.w+r.l>0,T=[];
    if(!own){try{T=JSON.parse($('topdata').textContent)}catch(e){}r=settle(T)}
    if(r.w+r.l===0)return '';
    var usd=r.u*UNIT,roi=r.st?r.u/r.st:0,pos=usd>=0;
    return '<section class="cd-card cd-bank">'+head('wallet',own?'Bankroll':'Play of the day record',own?more('#plays','My bets'):more('#topplays','History'),'blue')+
      '<div class="cd-bkv"><b>'+(pos?'+':'−')+'$'+Math.abs(usd).toFixed(2)+'</b><span class="'+(roi>=0?'up':'dn')+'">'+(roi>=0?'↗ +':'↘ ')+pct(roi)+'</span></div>'+
      '<div class="cd-bkc">'+spark(r.curve,300,70)+'</div>'+
      '<div class="cd-kpi"><div><small>ROI</small><b class="'+(roi>=0?'up':'dn')+'">'+(roi>=0?'+':'')+pct(roi)+'</b></div><div><small>Record</small><b>'+r.w+'-'+r.l+'</b></div><div><small>Units</small><b class="'+(r.u>=0?'up':'dn')+'">'+(r.u>=0?'+':'')+r.u.toFixed(1)+'</b></div></div>'+
      '<p class="cd-note">'+(own?'From the bets you track, at $'+UNIT+' a unit.':'RJ\'s posted plays at $'+UNIT+' a unit. Track your own bets to see your bankroll here.')+'</p></section>';
  }
  function todaysPlay(s,L){
    var T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}
    var lst=T[T.length-1],x=L[0];
    if(lst&&lst.date===todayET()&&(!lst.sp||lst.sp===s)){
      var sim=(lst.chips||[]).filter(function(c){return /sim/i.test(c[0])})[0],l10=(lst.chips||[]).filter(function(c){return /^L10/i.test(c[0])})[0];
      return '<section class="cd-card cd-play">'+head('star',"Today's play",more('#topplays'),'gold')+
        '<div class="cd-pl"><div class="cd-plt"><span class="cd-lg">'+SPN[lst.sp||s]+'</span><div><b>'+esc(lst.player)+'</b><b>'+esc(lst.side+' '+lst.line+' '+lst.mkt)+'</b></div><span class="cd-odds">'+esc(fo(oddsNum(lst.odds)))+'</span></div>'+
        '<div class="cd-kpi"><div><small>Sim chance</small><b>'+esc(sim?sim[1]:'–')+'</b></div><div><small>'+esc(l10?l10[0]:'Game')+'</small><b>'+esc(l10?l10[1]:lst.time||'')+'</b></div></div>'+
        face(lst.sp||s,lst.team,lst.player,'cd-big')+'</div><a class="cd-go" href="#topplays">View analysis '+ic(I.arrow)+'</a></section>';
    }
    if(!x)return '';
    return '<section class="cd-card cd-play">'+head('star',"Today's top edge",more('#find'),'gold')+
      '<div class="cd-pl"><div class="cd-plt"><span class="cd-lg">'+SPN[s]+'</span><div><b>'+esc(x.name)+'</b><b>'+esc(x.side+' '+x.line+' '+x.lab)+'</b></div><span class="cd-odds">'+fo(x.pr)+'</span></div>'+
      '<div class="cd-kpi"><div><small>Hit chance</small><b>'+pct(x.p)+'</b></div><div><small>Edge</small><b class="up">+'+pct(x.edge)+'</b></div></div>'+
      face(s,x.t,x.name,'cd-big')+'</div><button type="button" class="cd-go" data-open="'+esc(x.id)+'" data-m="'+esc(x.m)+'">View analysis '+ic(I.arrow)+'</button></section>';
  }
  function trending(s,L){
    var R=L.slice(0,5);if(!R.length)return '';
    var tabs=['nba','nfl','nhl'].map(function(k){return '<button type="button" class="'+(k===s?'on':'')+'" data-sp="'+k+'">'+SPN[k]+'</button>'}).join('');
    return '<section class="cd-card cd-trend">'+head('fire','Trending props','','fire')+'<div class="cd-tabs" role="tablist">'+tabs+'</div><ul>'+
      R.map(function(x){var v=series(s,x,10);return '<li><button type="button" data-open="'+esc(x.id)+'" data-m="'+esc(x.m)+'">'+face(s,x.t,x.name)+'<span class="cd-tn"><b>'+esc(x.name)+'</b><small>'+esc(x.side+' '+x.line+' '+lab(x.lab))+'</small></span><span class="cd-odds">'+fo(x.pr)+'</span>'+spark(v,96,34,x.line)+'</button></li>'}).join('')+
      '</ul><a class="cd-all" href="#find">View all props '+ic(I.arrow)+'</a></section>';
  }
  function games(s){try{if(s==='nba')return(NBAD.games||[]).map(function(g){return{a:g.away,h:g.home,time:g.tip}});var et=todayET();
    if(s==='nfl')return(NFLH.ND.games||[]).filter(function(g){return !g.done&&g.day>=et}).map(function(g){return{a:g.away,h:g.home,time:tf(g.time),day:g.day}});
    return(NHLH.HD.games||[]).map(function(g){return{a:g.away,h:g.home,time:g.time}})}catch(e){return []}}
  var LIVE={};
  function live(s){var k=s,c=LIVE[k];if(c&&Date.now()-c.t<60000)return c.ev;LIVE[k]={t:Date.now(),ev:c?c.ev:[]};
    var api={nba:'basketball/nba',nfl:'football/nfl',nhl:'hockey/nhl'}[s];
    fetch('https://site.api.espn.com/apis/site/v2/sports/'+api+'/scoreboard',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){LIVE[k]={t:Date.now(),ev:j.events||[]};sig='';schedule()}).catch(function(){});
    return LIVE[k].ev}
  function liveOf(s,g){var ev=live(s)||[];for(var i=0;i<ev.length;i++){var c=((ev[i].competitions||[])[0]||{}).competitors||[];var ab=c.map(function(t){return(t.team||{}).abbreviation});
    if(ab.indexOf(g.h)>=0||ab.indexOf(g.a)>=0){var H=c.filter(function(t){return t.homeAway==='home'})[0],A=c.filter(function(t){return t.homeAway==='away'})[0],st=(ev[i].status||{}).type||{};return{state:st.state,detail:st.shortDetail,hs:H&&H.score,as:A&&A.score}}}return null}
  function gameSim(s){
    var G=games(s);if(!G.length)return '';var g=G[0];
    var lv=null;for(var i=0;i<G.length;i++){var q=liveOf(s,G[i]);if(q&&q.state==='in'){g=G[i];lv=q;break}}
    var o=null;try{o=XT.gameOdds(s,g.a,g.h)}catch(e){}
    var pa=null;if(o&&o.ml&&o.ml.a&&o.ml.h){var a=imp(o.ml.a[0]),h=imp(o.ml.h[0]);pa=a/(a+h)}
    var mid=lv?'<b class="cd-clk">'+esc(lv.detail||'')+'</b>':'<b class="cd-clk">'+esc(g.time||'')+'</b><small>'+esc(g.day&&g.day!==todayET()?g.day:'Tonight')+'</small>';
    return '<section class="cd-card cd-sim">'+head('play','Game sim',(lv?'<span class="cd-live">Live</span>':'<span class="cd-cnt">'+G.length+' game'+(G.length===1?'':'s')+'</span>')+more('#gsim'),'blue')+
      '<div class="cd-sb"><div class="cd-st">'+team(s,g.a)+'<span><b>'+esc(g.a)+'</b>'+(lv?'<em>'+esc(lv.as)+'</em>':'')+'</span></div><div class="cd-sm">'+mid+'</div><div class="cd-st r"><span><b>'+esc(g.h)+'</b>'+(lv?'<em>'+esc(lv.hs)+'</em>':'')+'</span>'+team(s,g.h)+'</div></div>'+
      (pa!=null?'<div class="cd-wp"><small>Win chance from market prices</small><div class="cd-bar"><i style="width:'+(pa*100).toFixed(1)+'%">'+pct(pa,0)+'</i><span>'+pct(1-pa,0)+'</span></div></div>':'<p class="cd-note">Lines not posted yet.</p>')+
      '<button type="button" class="cd-run" data-sim="'+esc(g.a+'|'+g.h)+'">'+ic(I.play)+' Run 10,000 sims</button></section>';
  }
  function quick(){
    var Q=[['find',I.search,'Find a play'],['ai',I.ai,'Ask AI'],['gsim',I.chart,'Run game sim'],['plays',I.bets,'My bets']];
    return '<section class="cd-card cd-qa">'+head('bolt','Quick actions','','gold')+'<div class="cd-qg">'+Q.map(function(q){return '<button type="button" data-qa="'+q[0]+'">'+ic(q[1])+'<span>'+q[2]+'</span></button>'}).join('')+'</div></section>';
  }
  function results(){
    var T=[];try{T=JSON.parse($('topdata').textContent)}catch(e){}var R=T.filter(function(p){return p.res==='W'||p.res==='L'}).slice(-3).reverse();if(!R.length)return '';
    return '<section class="cd-card cd-res">'+head('trophy','Recent results','','gold')+'<ul>'+R.map(function(p){var o=oddsNum(p.odds),w=p.res==='W',u=w?dec(o)-1:-1;
      return '<li><span class="cd-ri '+(w?'w':'l')+'">'+ic(w?I.check:I.x)+'</span><span class="cd-rn">'+esc(p.player+' '+p.side+' '+p.line+' '+(LAB[p.mkt]||p.mkt))+'</span><span class="cd-ro">'+fo(o)+'</span><b class="'+(w?'up':'dn')+'">'+(u>=0?'+':'')+u.toFixed(1)+'u</b></li>'}).join('')+
      '</ul><a class="cd-all" href="#topplays">View all results '+ic(I.arrow)+'</a></section>';
  }
  function opps(s,L){
    var R=L.slice(1,5);if(!R.length)return '';
    return '<section class="cd-card cd-opp">'+head('target','Top opportunities',more('#find'),'red')+'<ul>'+R.map(function(x){return '<li><button type="button" data-open="'+esc(x.id)+'" data-m="'+esc(x.m)+'"><span class="cd-lg sm">'+SPN[s]+'</span><span class="cd-rn">'+esc(short(x.name)+' '+x.side+' '+x.line+' '+lab(x.lab))+'</span><span class="cd-edge">+'+pct(x.edge)+'</span><span class="cd-ro">'+fo(x.pr)+'</span></button></li>'}).join('')+'</ul></section>';
  }

  /* ---------- build ---------- */
  var sig='',busy=false;
  function curPage(){for(var id in HOME){var p=$(id);if(p&&!p.hidden&&p.offsetParent!==null)return p}return null}
  function build(){
    var pg=curPage();if(!pg||!window.DASH||!window.NBAD||!window.NFLH||!window.NHLH)return;
    var dash=pg.querySelector(':scope > .dash');if(!dash||dash.querySelector('.dload'))return;
    var s=HOME[pg.id],L=[];try{L=DASH.props(s)||[]}catch(e){}
    var chk=pg.querySelector('.dchk'),k=s+'|'+L.length+'|'+(L[0]&&L[0].id)+'|'+(chk?chk.innerHTML.length+chk.querySelectorAll('[aria-pressed=true]').length:0)+'|'+((LIVE[s]||{}).t||0)+'|'+(localStorage.getItem('plays_v1')||'').length;
    var cd=pg.querySelector(':scope > .cd');
    if(cd&&sig===k)return;sig=k;
    if(!cd){cd=document.createElement('div');cd.className='cd';dash.before(cd)}
    var parts=[banner,function(){return checklist(pg)},bankroll,function(){return todaysPlay(s,L)},function(){return trending(s,L)},function(){return gameSim(s)},quick,results,function(){return opps(s,L)}];
    cd.innerHTML=parts.map(function(f){try{return f()}catch(e){console.warn('classic',e);return ''}}).join('');
    document.body.classList.add('has-cd');
    try{PIMG.hydrate(cd)}catch(e){}
    chrome();
  }
  function schedule(){if(busy)return;busy=true;requestAnimationFrame(function(){busy=false;build()})}
  new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t.closest&&t.closest('.cd'))continue;schedule();return}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','hidden','class']});
  addEventListener('hashchange',function(){sig='';schedule()});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule);else schedule();

  /* ---------- clicks ---------- */
  document.addEventListener('click',function(e){
    var t=e.target.closest('.cd [data-ck],.cd [data-cg],.cd [data-open],.cd [data-sp],.cd [data-qa],.cd [data-sim]');if(!t)return;e.preventDefault();
    var pg=curPage(),items=(pg||document).querySelectorAll('.dchk .dci'),s=pg?HOME[pg.id]:'nba';
    if(t.dataset.ck!=null){var b=items[+t.dataset.ck]&&items[+t.dataset.ck].querySelector('.dct');if(b)b.click();sig='';schedule();return}
    if(t.dataset.cg!=null){var g=items[+t.dataset.cg]&&items[+t.dataset.cg].querySelector('.dcg');if(g)g.click();return}
    if(t.dataset.open){try{if(window.PROFILE){PROFILE.open(s,t.dataset.open);return}if(XT.openPlayer){XT.openPlayer(s,t.dataset.open,t.dataset.m);return}}catch(err){}location.hash=s==='nba'?'props':s==='nfl'?'nprops':'nhprops';return}
    if(t.dataset.sp){var i=['nba','nfl','nhl'].indexOf(t.dataset.sp),c=document.querySelectorAll('#rjchips button')[i];if(c)c.click();return}
    if(t.dataset.sim){var ah=t.dataset.sim.split('|');try{GSIM.open(ah[0],ah[1],s);return}catch(err){}location.hash='gsim';return}
    if(t.dataset.qa){var q=t.dataset.qa;if(q==='ai'){var f=document.querySelector('.aifab');if(f)f.click();return}location.hash=q}
  });

  /* ---------- header extras: avatar + sidebar promo ---------- */
  function chrome(){
    var ic2=document.querySelector('#rjhd .rjic');
    if(ic2&&!ic2.querySelector('.cd-me')){var a=document.createElement('a');a.className='cd-me';a.href='#me';a.setAttribute('aria-label','My profile');a.textContent='RJ';ic2.appendChild(a)}
    var sr=document.querySelector('#rjhd [data-rj=search]');if(sr&&!sr.querySelector('.cd-sq')){var sp=document.createElement('span');sp.className='cd-sq';sp.textContent='Search players, teams, or props…';sr.appendChild(sp)}
    if(!$('cdpromo')){var p=document.createElement('a');p.id='cdpromo';p.href='https://dubclub.win/af/afl-bgmtj/';p.target='_blank';p.rel='noopener';p.innerHTML='<b>Let\'s go,<br>let\'s get paid</b><span>Join the Discord</span>';document.body.appendChild(p)}
    var lg=document.querySelector('.rjlogo small');if(lg&&lg.textContent!=='Sports research HQ')lg.textContent='Sports research HQ';
  }
  new MutationObserver(function(){chrome()}).observe(document.documentElement,{childList:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',chrome);else chrome();
  setTimeout(chrome,1500);
})();
