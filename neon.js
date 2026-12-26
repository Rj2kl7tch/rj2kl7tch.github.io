/* RJ2KLTCH "Neon black" preview: a last-10 mini chart on each NBA prop card, and a big
   last-10 chart with stat tabs, a line stepper and hit-rate boxes on the player page.
   Every number comes from the site's own data (NBAD / NFLH / NHLH logs and posted lines). */
(function(){
  var f1=function(x){return x==null||isNaN(x)?'–':(Math.round(x*10)/10).toFixed(1)};
  var avg=function(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:null};
  var odds=function(x){return x==null?'–':(x>0?'+':'\u2212')+Math.abs(x)};
  var cls=function(p){return p==null?'n':p>=60?'g':p>=40?'y':'r'};
  function lab(d){if(d==null)return'';if(typeof d==='number')return'Wk '+d;var m=String(d).match(/(\d{1,2})-(\d{1,2})$/);return m?(+m[1])+'/'+(+m[2]):String(d).slice(0,5)}
  /* bars: numbers carry a black outline so the dashed line never hides them */
  function bars(L,line,o){var W=o.w,PW=o.tag?W-38:W,H=o.h,top=o.top||14,bot=o.labels?28:2,n=L.length,gap=o.gap||4,bw=(PW-gap*(n-1))/n;
    var mx=Math.max(line*1.3,Math.max.apply(null,L.map(function(x){return x.v}))*1.1,1),y=function(v){return top+(H-top-bot)*(1-v/mx)};
    var g='',t='',ly=y(line);
    L.forEach(function(x,i){var bx=i*(bw+gap),yy=y(x.v),h=Math.max(2,H-bot-yy);
      if(o.labels&&window.rjBar)g+='<path d="'+window.rjBar(bx,H-bot,bw,h)+'" class="rjb '+(x.v>line?'hit':'miss')+'"/>';else g+='<rect x="'+bx.toFixed(1)+'" y="'+(H-bot-h).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="'+(o.rx||2)+'" class="'+(x.v>line?'o':'u')+'"/>';
      var nq=o.labels&&window.rjNum?window.rjNum(H-bot,h,12,ly):{y:H-bot-h-4,in:false};
      t+='<text x="'+(bx+bw/2).toFixed(1)+'" y="'+nq.y.toFixed(1)+'" text-anchor="middle" class="v'+(o.labels?(x.v>line?' hit':' miss')+(nq.in?' in':''):'')+'">'+(Number.isInteger(x.v)?x.v:x.v.toFixed(1))+'</text>';
      if(o.labels)t+='<text x="'+(bx+bw/2).toFixed(1)+'" y="'+(H-bot+12)+'" text-anchor="middle" class="xo">'+(x.home?'':'@')+(x.opp||'')+'</text><text x="'+(bx+bw/2).toFixed(1)+'" y="'+(H-bot+23)+'" text-anchor="middle" class="xd">'+lab(x.d)+'</text>'});
    var ln='<line x1="0" x2="'+(o.tag?W-34:W)+'" y1="'+ly.toFixed(1)+'" y2="'+ly.toFixed(1)+'" class="ln"/>';
    if(o.tag)ln+='<rect x="'+(W-32)+'" y="'+(ly-8).toFixed(1)+'" width="32" height="16" rx="3" class="lt"/><text x="'+(W-16)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="middle" class="ltt">'+line+'</text>';
    return'<svg class="nxb" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Last '+n+' games against the '+line+' line">'+g+ln+t+'</svg>'}

  /* ---------- NBA prop cards: mini chart between the tiles and the average pills ---------- */
  function minis(){var D=window.NBAD,H=window.NBAH,box=document.getElementById('plist');if(!D||!H||!H.logsOf||!box||box.hidden)return;
    var mk=document.querySelector('#mkts .mk.on'),m=mk?mk.dataset.k:'pts';
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){var w=c.querySelector('.mxw');if(!w)return;
      var sp=c.querySelector('.lnbox span');var line=sp?parseFloat(sp.textContent):NaN;if(isNaN(line))return;var key=m+'|'+line;
      var old=w.querySelector('.nxmini');if(old&&old.dataset.k===key)return;
      var P=D.players.find(function(p){return p.t+'|'+p.n===c.dataset.id});if(!P||!P.logs)return;
      var L;try{L=H.logsOf(P,m,10)}catch(e){return}if(!L||!L.length)return;
      var h=L.filter(function(x){return x.v>line}).length;
      var el=document.createElement('div');el.className='nxmini';el.dataset.k=key;
      el.innerHTML='<div class="cl"><span>Last '+L.length+' · line '+line+'</span><b>'+h+' of '+L.length+' over</b></div>'+bars(L,line,{w:330,h:58,top:12,gap:4});
      if(old)old.replaceWith(el);else{var a=w.querySelector('.mxa');if(a)a.before(el);else w.appendChild(el)}})
  }

  /* ---------- player page: big chart ---------- */
  var ST={id:null,k:null,line:{}};
  function sport(){var s=document.getElementById('sportsel');return s&&s.value?s.value:'nba'}
  function helper(s){return s==='nba'?window.NBAH:s==='nfl'?window.NFLH:window.NHLH}
  function players(s){try{return s==='nba'?window.NBAD.players:s==='nfl'?window.NFLH.ND.players:window.NHLH.HD.players}catch(e){return[]}}
  function mlist(s){var H=helper(s);if(!H)return[];if(s==='nba')return(H.MKTS||[]).map(function(x){return[x[0],x[1]]});return Object.keys(H.M||{}).map(function(k){return[k,H.M[k].l]})}
  function rows(s,P,k){var H=helper(s);try{if(s==='nba')return H.logsOf(P,k,P.logs.length).map(function(x){return{v:x.v,opp:x.opp,home:!!x.home,d:x.d}});
    var M=H.M[k];return P.logs.map(function(l){return{v:+M.g(l),opp:l[1],home:!!l[2],d:l[0]}}).filter(function(x){return!isNaN(x.v)})}catch(e){return[]}}
  function big(){var o=document.getElementById('profout'),pg=document.getElementById('pg-player');if(!o||!pg||pg.hidden)return;
    var hd=o.querySelector('.pfh'),h2=hd&&hd.querySelector('h2'),pp=hd&&hd.querySelector('p');if(!h2||!pp)return;
    var s=sport(),name=h2.textContent.trim(),team=pp.textContent.split('·')[0].trim(),id=s+'|'+team+'|'+name;
    var P=(players(s)||[]).find(function(p){return p.n===name&&p.t===team});if(!P||!P.logs){var x=document.getElementById('nxbig');if(x)x.remove();o.classList.remove('nxon');return}
    var mm=mlist(s),mk=[];o.querySelectorAll('.prc').forEach(function(c){var b=c.querySelector('.prh b'),l=c.querySelector('.prl');if(!b||!l)return;
      var e=mm.find(function(x){return x[1]===b.textContent.trim()});var v=parseFloat(l.textContent);if(e&&!isNaN(v))mk.push({k:e[0],lab:e[1],line:v})});
    if(!mk.length){var x2=document.getElementById('nxbig');if(x2)x2.remove();o.classList.remove('nxon');return}
    var ex=document.getElementById('nxbig');if(ex&&ex.dataset.id===id&&ex.dataset.n===String(mk.length))return;
    if(ST.id!==id){ST={id:id,k:mk[0].k,line:{}}}if(!mk.some(function(x){return x.k===ST.k}))ST.k=mk[0].k;
    var om=pp.textContent.match(/(vs|@)\s+([A-Z]{2,4})/),opp=om?om[2]:null;
    var el=ex||document.createElement('section');el.id='nxbig';el.dataset.id=id;el.dataset.n=String(mk.length);
    draw(el,s,P,mk,opp);if(!ex){hd.after(el)}o.classList.add('nxon')}
  function draw(el,s,P,mk,opp){var cur=mk.find(function(x){return x.k===ST.k})||mk[0],line=ST.line[cur.k]!=null?ST.line[cur.k]:cur.line;
    var R=rows(s,P,cur.k),v=R.map(function(x){return x.v}),L=R.slice(-10);
    var hr=function(a){return a.length?Math.round(a.filter(function(x){return x>line}).length/a.length*100):null};
    var h2h=opp?R.filter(function(x){return x.opp===opp}).map(function(x){return x.v}):[];
    var bk=null;try{bk=window.XT&&XT.bookFor?XT.bookFor(s,P.n,cur.k):null}catch(e){}
    var cell=function(t,a,on){var p=hr(a);return'<div class="'+(on?'on':'')+'"><small>'+t+'</small><span class="'+cls(p)+'">HR '+(p==null?'–':p+'%')+'</span><em>Avg '+f1(avg(a))+'</em></div>'};
    var tabs=mk.map(function(x){var r=rows(s,P,x.k).slice(-10),ln=ST.line[x.k]!=null?ST.line[x.k]:x.line,h=r.filter(function(y){return y.v>ln}).length;
      return'<button type="button" data-k="'+x.k+'" class="'+(x.k===cur.k?'on':'')+'">'+short(x)+' <b>'+h+'</b></button>'}).join('');
    var home=R.filter(function(x){return x.home}).map(function(x){return x.v});
    el.innerHTML='<div class="nt" role="tablist">'+tabs+'</div><div class="nb"><div class="nh"><div><h3>'+cur.lab+'</h3><small>'+(bk&&(bk.o!=null||bk.u!=null)?'<span class="o">O</span> '+odds(bk.o)+' · <span class="u">U</span> '+odds(bk.u)+(line!==cur.line?' at '+cur.line:''):'Posted line '+cur.line)+'</small></div>'+
      '<div class="ns"><button type="button" data-step="-0.5" aria-label="Lower the line">\u2212</button><b>'+line+'</b><button type="button" data-step="0.5" aria-label="Raise the line">+</button></div></div>'+
      '<div class="nr">'+cell('L5',v.slice(-5))+cell('L10',v.slice(-10),1)+cell('L20',v.slice(-20))+cell(s==='nfl'?'Season':'Szn',v)+cell(opp?'vs '+opp:'H2H',h2h)+'</div>'+
      '<div class="nc">'+(L.length?bars(L,line,{w:350,h:220,top:18,gap:5,rx:3,labels:true,tag:true}):'<p class="note">No games logged yet.</p>')+'</div>'+
      '<div class="nf"><span>'+L.filter(function(x){return x.v>line}).length+' of '+L.length+' over '+line+'</span><span>Home avg <b>'+f1(avg(home))+'</b></span></div></div>';
    el.onclick=function(e){var t=e.target.closest('button');if(!t)return;
      if(t.dataset.k){ST.k=t.dataset.k}else if(t.dataset.step){var c2=mk.find(function(x){return x.k===ST.k})||mk[0];var b0=ST.line[c2.k]!=null?ST.line[c2.k]:c2.line;ST.line[c2.k]=Math.max(.5,Math.round((b0+ +t.dataset.step)*2)/2)}
      draw(el,s,P,mk,opp)}}
  function short(x){var S={pts:'PTS',reb:'REB',ast:'AST',tpm:'3PM',stl:'STL',blk:'BLK',tov:'TOV',pr:'P+R',pa:'P+A',ra:'R+A',pra:'PRA',stocks:'STK'};
    if(S[x.k])return S[x.k];if(x.lab.length<=9)return x.lab.toUpperCase();var w=x.lab.split(/\s+/);return w.length>1?w.map(function(y){return y[0]}).join('').toUpperCase().slice(0,4):x.lab.slice(0,4).toUpperCase()}


  /* ---------- NFL and NHL prop cards: the same tiles, chart and pills as NBA ---------- */
  function tile(a,line,sel){if(!a.length)return'<div class="n"><b>–</b><em>0/0</em></div>';var h=a.filter(function(x){return x>line}).length,p=Math.round(h/a.length*100);
    return'<div class="'+cls(p)+(sel?' sel':'')+'"><b>'+h+'/'+a.length+'</b><em>'+p+'%</em></div>'}
  function pill(t,a,line){if(!a.length)return'<div><span>–</span><small>'+t+'</small></div>';var m=avg(a);return'<div class="'+(m>line?'g':'r')+'">'+f1(m)+'<small>'+t+'</small></div>'}
  function others(){[['nfl','nlist'],['nhl','nhlist']].forEach(function(z){var s=z[0],box=document.getElementById(z[1]);if(!box||!box.offsetParent)return;var H=helper(s);if(!H||!H.M)return;
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){var sp=c.querySelector('.lnbox span');if(!sp)return;var line=parseFloat(sp.textContent),sm=sp.querySelector('small');if(isNaN(line)||!sm)return;
      var lab=sm.textContent.trim(),k=Object.keys(H.M).find(function(x){return H.M[x].l===lab});if(!k)return;var key=k+'|'+line;if(c.dataset.nx===key)return;
      var P=(players(s)||[]).find(function(p){return p.t+'|'+p.n===c.dataset.id});if(!P||!P.logs)return;
      var R=rows(s,P,k);if(!R.length)return;var v=R.map(function(x){return x.v});
      var mu=c.querySelector('.ph .mu'),mm=mu?mu.textContent.match(/(vs|@)\s+([A-Z]{2,4})/):null,opp=mm?mm[2]:null,home=mm?mm[1]==='vs':null;
      var gr=c.querySelector('.hit .gr'),grt=gr?gr.textContent.trim():'',rk=c.querySelector('.hit small'),rkt=rk?rk.textContent.replace(/^D\s*/,'').trim():'–';
      var gc=/^A/.test(grt)?'g':/^B/.test(grt)?'g':/^C/.test(grt)?'y':grt?'r':'n';
      var h2h=opp?R.filter(function(x){return x.opp===opp}).map(function(x){return x.v}):[];
      var ha=home==null?[]:R.filter(function(x){return x.home===home}).map(function(x){return x.v});
      var L=R.slice(-10),hh=L.filter(function(x){return x.v>line}).length;
      var html='<div class="mxw"><div class="mxl"><span>'+(opp?'vs '+opp:'Def')+'</span><span>Season</span><span>H2H</span><span>L5</span><span>L10</span><span>L20</span></div>'+
        '<div class="mxt"><div class="'+gc+'"><b>'+rkt+'</b><em>'+(grt||'def rk')+'</em></div>'+tile(v,line)+tile(h2h,line)+tile(v.slice(-5),line)+tile(v.slice(-10),line,1)+tile(v.slice(-20),line)+'</div>'+
        '<div class="nxmini" data-k="'+key+'"><div class="cl"><span>Last '+L.length+' · line '+line+'</span><b>'+hh+' of '+L.length+' over</b></div>'+bars(L,line,{w:330,h:58,top:12,gap:4})+'</div>'+
        '<div class="mxa">'+pill('L5',v.slice(-5),line)+pill('L10',v.slice(-10),line)+pill(home?'Home':'Away',ha,line)+pill(opp?'vs '+opp:'H2H',h2h,line)+'</div></div>';
      var old=c.querySelector('.nxwrap');if(old)old.remove();var w=document.createElement('div');w.className='nxwrap mxwrap';w.innerHTML=html;
      var hit=c.querySelector('.hit');(hit||c.querySelector('.ph')).after(w);c.dataset.nx=key})})}

  /* ---------- player pages: games with or without a teammate ----------
     Uses who has a game log for each game in the site's own data (NBA date+opponent, NFL week+opponent,
     NHL date+opponent). Games older than a teammate's oldest logged game are left out, not guessed. */
  var mmd=function(d){var a=String(d).split('-');return(+a[0]<8?12+ +a[0]:+a[0])*100+ +a[1]};
  var SPK={nba:{key:function(l){return l[11]+'|'+l[9]},ord:function(l){return mmd(l[11])},play:function(l){return!l[18]&&(+l[0]||0)>0},full:function(T){return T.logs.length>=(T.gp||0)},sz:function(T){return T.mp||0}},
    nfl:{key:function(l){return l[0]+'|'+l[1]},ord:function(l){return +l[0]},play:function(l){return!l[22]},full:function(T){return T.logs.length>=(T.gp||0)},sz:function(T){return T.gp||0}},
    nhl:{key:function(l){return l[0]+'|'+l[1]},ord:function(l){return mmd(l[0])},play:function(l){return(+l[9]||0)>0},full:function(T){return T.logs.length>=(T.gpn||0)},sz:function(T){return parseFloat(T.toi)||0}}};
  /* every game this season (upgrades.js RBSEA), so the teammate filter covers the same games as the graph */
  function sea(sp,P){return window.RBSEA?window.RBSEA(sp,P):P.logs}
  function findLogsOwner(L){var sp=['nba','nfl','nhl'];for(var i=0;i<sp.length;i++){var ps=players(sp[i])||[];for(var j=0;j<ps.length;j++)if(ps[j].logs===L||(ps[j].logs&&L.length>ps[j].logs.length&&ps[j].logs[ps[j].logs.length-1]===L[L.length-1]&&sea(sp[i],ps[j])===L))return{sp:sp[i],P:ps[j]}}return null}
  function tmState(sp,P,T){var K=SPK[sp],have={},first=Infinity,TL=sea(sp,T);TL.forEach(function(l){if(K.play(l))have[K.key(l)]=1;first=Math.min(first,K.ord(l))});var full=K.full(T)||TL!==T.logs;
    return function(l){if((sp==='nfl'&&l[22])||(sp==='nba'&&l[18]))return'?';/* game with his old team */if(have[K.key(l)])return'w';if(!full&&K.ord(l)<first)return'?';return'wo'}}
  function mates(sp,P){return(players(sp)||[]).filter(function(x){return x.t===P.t&&x.n!==P.n&&x.logs&&x.logs.length}).sort(function(a,b){return SPK[sp].sz(b)-SPK[sp].sz(a)})}
  window.RBTM={state:tmState,mates:mates,K:SPK,players:players};
  function wrapSplit(){var X=window.XT;if(!X||!X.splitOf||X.splitOf.nx)return;var orig=X.splitOf;
    var f=function(L,opp,io,ih){var r=orig(L,opp,io,ih);try{var o=findLogsOwner(L);if(o){X._nxcur=o;var tm=X.tm;
      if(tm&&tm.sp===o.sp&&tm.pid===o.P.t+'|'+o.P.n){var T=mates(o.sp,o.P).find(function(x){return x.n===tm.n});if(T){var st=tmState(o.sp,o.P,T);r=r.filter(function(l){return st(l)===tm.w})}}}}catch(e){}return r};
    f.nx=1;X.splitOf=f}
  /* NFL injury statuses: ESPN's daily report (data/nflinj.json, refreshed every 3 hours); the weekly report stays as the fallback */
  var NFLI=null,NFLIp=false;
  function samePl(a,b){var k=function(n){return String(n||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').trim().split(/\s+/)};var x=k(a),y=k(b);return x.length&&y.length&&x[x.length-1]===y[y.length-1]&&x[0][0]===y[0][0]}
  window.RBNFLI=function(){return nflInj()};addEventListener('rjinj',function(){var e=document.getElementById('nxtm');if(e){e.remove();try{tmUI()}catch(_){}}});setTimeout(function(){try{nflInj()}catch(_){}},1500);
  function nflInj(){if(NFLI||NFLIp)return NFLI;NFLIp=true;fetch('data/nflinj.json',{cache:'no-store',credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.teams){NFLI=d;var e=document.getElementById('nxtm');if(e){e.remove();try{tmUI()}catch(_){}}try{dispatchEvent(new Event('rjinj'))}catch(_){}}}).catch(function(){});return NFLI}
  function tmUI(){var dsp=document.getElementById('dsp');if(!dsp||!dsp.offsetParent){return}var X=window.XT,o=X&&X._nxcur;if(!o)return;
    var pid=o.P.t+'|'+o.P.n,ex=document.getElementById('nxtm');if(ex&&ex.dataset.pid===pid&&ex.parentNode===(document.getElementById('gtm')||dsp.parentNode))return;if(ex)ex.remove();
    var ms=mates(o.sp,o.P);if(!ms.length)return;var tm=X.tm&&X.tm.pid===pid?X.tm:null;
    var el=document.createElement('div');el.id='nxtm';el.dataset.pid=pid;
    /* Dec 22 (RJ): look like a filter sheet: "Games without player" and "Games with player", each a searchable teammate list
       with the injury status from the site's own injury feed (ESPN for NBA and NHL, the weekly NFL report). No photos. */
    /* Dec 22 (RJ): closed by default so it's less cluttered; state kept per player across graph redraws */
    var S=X._tmS&&X._tmS.pid===pid?X._tmS:(X._tmS={pid:pid,q:'',open:{wo:true,w:false},box:false,all:false});
    var esc1=function(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
    var NI=o.sp==='nfl'?nflInj():null;
    var inj=function(T){try{var r=null;if(o.sp==='nfl'){if(NI&&NI.teams){r=(NI.teams[T.t]||[]).find(function(x){return samePl(x[0],T.n)})||null}else{var s0=X.injStatus?X.injStatus(T.t,T.n):'';return s0?{s:s0,c:/out|reserve/i.test(s0)?'r':/doubt/i.test(s0)?'o':'y'}:null}}
      else r=X.injOf?X.injOf(o.sp,T.t,T.n):null;if(!r)return null;var s1=r[2]||'';if(/out/i.test(s1)&&/remainder of the season|season-ending|rest of the season|out for the season/i.test(r[3]||''))s1='Out for season';
      if(/day-to-day/i.test(s1))s1='Day-to-day';if(/^active$/i.test(s1))return{s:'Active',c:'a'};return{s:s1,c:/out|suspen|reserve/i.test(s1)?'r':/doubt/i.test(s1)?'o':'y'}}catch(e){return null}};
    var rank=function(T){var i=inj(T);return i?(i.c==='r'?0:i.c==='o'?1:i.c==='a'?3:2):3};
    var src=function(){try{if(o.sp==='nfl'&&!(NI&&NI.ts)){var w=JSON.parse(document.getElementById('injdata').textContent).wk;return'NFL injury report'+(w?', week '+w:'')}
      var ts=o.sp==='nfl'?NI.ts:X.news&&X.news().ts;if(!ts)return'Injury status from ESPN';var d=new Date(ts);return'Injury status from ESPN, updated '+d.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'}catch(e){return'Injury status from ESPN'}};
    var draw=function(){var cur=X.tm&&X.tm.pid===pid?X.tm:null,sel=cur?ms.find(function(x){return x.n===cur.n}):null;
      var list=ms.slice().sort(function(a,b){return rank(a)-rank(b)});var ql=S.q.trim().toLowerCase();if(ql)list=list.filter(function(x){return x.n.toLowerCase().indexOf(ql)>=0});
      var vis=list,more=0;if(!ql&&!S.all){vis=list.filter(function(T){var i=inj(T);return(i&&i.c!=='a')||(sel&&T.n===sel.n)});if(vis.length<3)vis=vis.concat(list.filter(function(T){return vis.indexOf(T)<0}).slice(0,3-vis.length));more=list.length-vis.length}
      var tail=ql?'':more>0?'<button type="button" class="tmall" data-all="1">Show all teammates ('+more+' more)</button>':S.all&&list.length>3?'<button type="button" class="tmall" data-all="1">Show fewer</button>':'';
      var rows=function(w){return list.length?vis.map(function(T){var i=inj(T),on=sel&&cur.w===w&&T.n===sel.n,pos=T.pos&&T.pos!=='nan'?T.pos:'';
        return'<button type="button" class="tmr'+(on?' on':'')+'" data-n="'+esc1(T.n)+'" data-w="'+w+'" aria-pressed="'+(on?'true':'false')+'"><span class="tmn"><b>'+esc1(T.n)+'</b>'+(pos?'<i>'+esc1(pos)+'</i>':'')+'</span>'+
          (i?'<span class="tms '+i.c+'"><em></em>'+esc1(i.s)+'</span>':'<span class="tms ok">Not on report</span>')+(on?'<span class="tmk">\u2713</span>':'')+'</button>'}).join('')+tail:'<p class="tme">No teammate matches.</p>'};
      var sec=function(w,label){var isOpen=S.open[w]||(cur&&cur.w===w);return'<div class="tmsec'+(isOpen?' open':'')+'" data-sec="'+w+'"><button type="button" class="tmh" data-tog="'+w+'" aria-expanded="'+(isOpen?'true':'false')+'"><span>'+label+(cur&&cur.w===w&&sel?' <small>'+esc1(sel.n)+'</small>':'')+'</span><i>'+(isOpen?'\u25B4':'\u25BE')+'</i></button>'+
        (isOpen?'<div class="tmb"><div class="tml">'+esc1(o.P.t)+' \u00B7 Teammates</div>'+rows(w)+'</div>':'')+'</div>'};
      var cnt='';if(sel){var st=tmState(o.sp,o.P,sel),c={w:0,wo:0,'?':0};sea(o.sp,o.P).forEach(function(l){c[st(l)]++});
        cnt='<p>With '+esc1(sel.n)+' <b>'+c.w+'</b> games \u00B7 without <b>'+c.wo+'</b>'+(c['?']?' \u00B7 '+c['?']+' older games left out (no log for him back then)':'')+'. Showing games '+(cur.w==='w'?'with':'without')+' him.</p>'}
      else cnt='<p>Tap a teammate to see only the games he missed, or only the games he played.</p>';
      var sum=sel?(cur.w==='w'?'With ':'Without ')+esc1(sel.n):'Off';el.classList.toggle('shut',!S.box);
      var head='<div class="th"><button type="button" class="tmtop" data-box="1" aria-expanded="'+(S.box?'true':'false')+'"><b>With or without a teammate</b><span class="tmsum'+(sel?' on':'')+'">'+sum+'</span><i>'+(S.box?'\u25B4':'\u25BE')+'</i></button>'+(cur?'<button type="button" data-clr="1">Clear</button>':'')+'</div>';
      if(!S.box){el.innerHTML=head+(sel?cnt:'');return}
      el.innerHTML=head+
        '<input type="search" class="tmq" placeholder="Search teammates" aria-label="Search teammates" value="'+esc1(S.q)+'">'+sec('wo','Games without player')+sec('w','Games with player')+cnt+'<p class="tmsrc">'+esc1(src())+'. Statuses change up to game time.</p>'};
    var redraw=function(){var d2=document.getElementById('dsp')||dsp,on=d2.querySelector('.seg.on')||d2.querySelector('[data-sp]');if(on)on.click()};
    el.addEventListener('input',function(e){if(!e.target.classList.contains('tmq'))return;S.q=e.target.value;var pos=e.target.selectionStart;draw();var i2=el.querySelector('.tmq');if(i2){i2.focus();try{i2.setSelectionRange(pos,pos)}catch(_){}}});
    el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.clr){X.tm=null;draw();redraw();return}
      if(b.dataset.box){S.box=!S.box;draw();return}if(b.dataset.all){S.all=!S.all;draw();return}
      if(b.dataset.tog){var w0=b.dataset.tog,isOpen=S.open[w0]||(X.tm&&X.tm.pid===pid&&X.tm.w===w0);S.open[w0]=!isOpen;if(isOpen&&X.tm&&X.tm.pid===pid&&X.tm.w===w0)S.open[w0]=false;draw();return}
      if(b.dataset.n){var n=b.dataset.n,w=b.dataset.w;if(X.tm&&X.tm.pid===pid&&X.tm.n===n&&X.tm.w===w)X.tm=null;else X.tm={sp:o.sp,pid:pid,n:n,w:w};S.open[w]=true;draw();redraw()}});
    draw();var slot=document.getElementById('gtm');if(slot)slot.appendChild(el);else dsp.after(el)}
  function run(){try{wrapSplit()}catch(e){}try{minis()}catch(e){}try{others()}catch(e){}try{big()}catch(e){}try{tmUI()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true});
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content='#000000';
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
