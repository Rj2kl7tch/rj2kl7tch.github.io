/* Injury boost (RJ Dec 22: "I like the injury boost").
   Who is out tonight, and which teammates have done more without him this season.
   "With" and "without" use the same rule as the graph's teammate filter (neon.js RBTM.state):
   a game counts as without him when the team played and he has no game log with minutes.
   Only stats with 5+ games with him and 3+ games without him are shown. Lines and prices are
   the books' posted lines (XT.bookFor); nothing is made up when no book has a line. */
(function(){
  var MINW=5,MINWO=3,MINWOS={nhl:5};var minwo=function(sp){return MINWOS[sp]||MINWO};
  var f1=function(x){return x==null||isNaN(x)?'-':(Math.round(x*10)/10).toFixed(1)};
  var avg=function(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:null};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var fo=function(x){return x==null?'':(x>0?'+':'\u2212')+Math.abs(x)};
  var nk=function(n){return String(n||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z ]/g,' ').trim().split(/\s+/)};
  var same=function(a,b){var x=nk(a),y=nk(b);return x.length&&y.length&&x[x.length-1]===y[y.length-1]&&x[0][0]===y[0][0]};
  var OUT=/out|doubt|reserve|suspen/i;

  function games(sp){try{var G=sp==='nba'?window.NBAD.games:sp==='nfl'?window.NFLH.ND.games:window.NHLH.HD.games;return(G||[]).filter(function(g){return!g.done})}catch(e){return[]}}
  function injRows(sp,t){
    if(sp==='nfl'){var N=window.RBNFLI?window.RBNFLI():null;if(N&&N.teams&&N.teams[t])return N.teams[t];}
    try{return window.XT.injList(sp,t)||[]}catch(e){return[]}}
  function injTs(sp){
    if(sp==='nfl'){var N=window.RBNFLI?window.RBNFLI():null;if(N&&N.ts)return N.ts}
    try{return window.XT.news().ts||null}catch(e){return null}}
  function stats(sp,P){
    if(sp==='nba'){var H=window.NBAH;return['pts','reb','ast','tpm','pra'].map(function(k){return{k:k,l:(H.SHORT&&H.SHORT[k])||k,v:function(l){return H.logsOf({logs:[l]},k,1)[0].v},line:function(){return H.lineOf(P,k)}}})}
    var F=sp==='nfl'?window.NFLH:window.NHLH;
    return F.MK.filter(function(k){var m=F.M[k];return!m.td&&(sp!=='nfl'||!m.pos||m.pos.indexOf(P.pos)>=0)}).map(function(k){var m=F.M[k];return{k:k,l:m.l,v:function(l){return m.g(l)},line:function(){return F.lineOf(P,m)}}})}
  /* whole-season logs where the page has them (NBA keeps 20 games, NHL 30 on the page) */
  function full(sp,P){try{var f=window.RBFULL&&window.RBFULL(sp,P);if(f&&f.length)return{logs:f,full:true}}catch(e){}return{logs:P.logs,full:window.RBTM.K[sp].full(P)}}
  /* same rule as the graph's teammate filter: 'w' he played, 'wo' team played and he has no log, '?' older than his logs */
  function stateFn(sp,O){var K=window.RBTM.K[sp],F=full(sp,O),have={},first=Infinity;
    F.logs.forEach(function(l){if(K.play(l))have[K.key(l)]=1;first=Math.min(first,K.ord(l))});
    return function(l){if(have[K.key(l)])return'w';if(!F.full&&K.ord(l)<first)return'?';return'wo'}}
  function book(sp,n,k){try{var e=window.XT.bookFor(sp,n,k);return e&&e.l!=null?e:null}catch(e){return null}}

  /* how many of the team's latest games in a row he has missed (0 = he played the last one) */
  function streak(sp,team,O){var K=window.RBTM.K[sp],have={},first=Infinity,all={};
    full(sp,O).logs.forEach(function(l){if(K.play(l))have[K.key(l)]=1;first=Math.min(first,K.ord(l))});
    team.forEach(function(p){(full(sp,p).logs||[]).forEach(function(l){all[K.key(l)]=K.ord(l)})});
    var ks=Object.keys(all).sort(function(a,b){return all[b]-all[a]}),n=0;
    for(var i=0;i<ks.length;i++){if(have[ks[i]]||all[ks[i]]<first)break;n++}return n}

  function list(sp){var R=window.RBTM;if(!R)return[];var ps=R.players(sp)||[],out=[],seen={};
    games(sp).forEach(function(g){[g.away,g.home].forEach(function(t){if(seen[t])return;seen[t]=1;
      var team=ps.filter(function(p){return p.t===t&&p.logs&&p.logs.length}),rows=injRows(sp,t);
      var isOut=function(p){return rows.some(function(r){return OUT.test(r[2]||'')&&same(r[0],p.n)})};
      rows.filter(function(r){return OUT.test(r[2]||'')}).forEach(function(r){
        var O=team.find(function(p){return same(p.n,r[0])});if(!O)return;
        var K=R.K[sp],played=full(sp,O).logs.filter(function(l){return K.play(l)}).length;if(played<3)return;
        var mates=[];
        team.forEach(function(M){if(M===O||isOut(M))return;var st=stateFn(sp,O),play=R.K[sp].play;
          stats(sp,M).forEach(function(S){var w=[],wo=[];
            full(sp,M).logs.forEach(function(l){if(!play(l))return;var s=st(l),v=S.v(l);if(v==null||isNaN(v))return;if(s==='w')w.push(+v);else if(s==='wo')wo.push(+v)});
            if(w.length<MINW||wo.length<minwo(sp))return;var aw=avg(w),awo=avg(wo),d=awo-aw;if(d<=0)return;
            var yd=/yds|yard/i.test(S.l),floor=sp==='nba'?({pts:1.5,reb:1,ast:1,tpm:.5,pra:2.5}[S.k]||1):sp==='nhl'?.15:(yd?8:1);
            var base=sp==='nba'?({pts:5,pra:8}[S.k]||1):sp==='nhl'?(S.k==='sog'?1:.25):(yd?10:1);
            if(d<floor||aw<base)return;
            var b=book(sp,M.n,S.k),line=b?b.l:null,hit=null,hitw=null,edge=null;
            if(line!=null){hit=wo.filter(function(x){return x>line}).length;hitw=w.filter(function(x){return x>line}).length;edge=hit/wo.length-hitw/w.length;
              /* with a posted line: he has to clear it at least half the time without him, and more often than with him */
              if(hit/wo.length<.5||edge<=0)return}
            mates.push({P:M,k:S.k,lab:S.l,w:aw,wo:awo,nw:w.length,nwo:wo.length,d:d,pct:d/Math.max(aw,base),line:line,o:b?b.o:null,ob:b?b.ob:'',hit:hit,hitw:hitw,edge:edge})})});
        /* one best stat per teammate, then the biggest boosts; players with a posted line first */
        var best={};mates.forEach(function(m){var id=m.P.n,c=best[id];var sc=function(x){return x.line!=null?10+x.edge:x.pct};if(!c||sc(m)>sc(c))best[id]=m});
        var top=Object.keys(best).map(function(k){return best[k]}).sort(function(a,b){return((b.line!=null)-(a.line!=null))||((b.edge||0)-(a.edge||0))||(b.pct-a.pct)}).slice(0,4);
        if(!top.length)return;
        var sk=streak(sp,team,O);
        out.push({sp:sp,t:t,day:dayWord(sp,g),opp:g.away===t?g.home:g.away,O:O,st:r[2],note:r[3]||'',streak:sk,isNew:sk<=2,mates:top})})})});
    return out.sort(function(a,b){var sc=function(x){var m=x.mates[0];return m.line!=null?10+m.edge:m.pct};return(b.isNew-a.isNew)||(sc(b)-sc(a))})}

  function ago(ts){if(!ts)return'';var t=new Date(ts);if(isNaN(t))return'';
    return t.toLocaleString('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'2-digit'})+' ET'}
  function when(x){return x.streak===0?'Newly out (played last game)':x.isNew?'Newly out (missed '+(x.streak===1?'last game':'last '+x.streak+' games')+')':'Out '+x.streak+' straight games'}
  /* the day of that team's game: "Tonight" or "Today" only when it's really today (Eastern), otherwise the weekday or date */
  function dayWord(sp,g){try{var d=sp==='nfl'?g.day:sp==='nba'?window.NBAD.day:window.NHLH.HD.day,t=String((sp==='nfl'?g.time:g.tip||g.time)||'');if(!/^\d{4}-\d\d-\d\d$/.test(d||''))return'Line';
    var now=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date()),diff=Math.round((Date.parse(d+'T12:00:00Z')-Date.parse(now+'T12:00:00Z'))/864e5),D=new Date(d+'T12:00:00Z');
    if(diff===0){var h=t.match(/^(\d+)/),hr=h?+h[1]%(/[AP]M/i.test(t)?12:24)+(/PM/i.test(t)?12:0):20;return hr<17?'Today':'Tonight'}
    return D.toLocaleDateString('en-US',diff>0&&diff<7?{timeZone:'UTC',weekday:'long'}:{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'})}catch(e){return'Line'}}
  function mateBtn(x,m){
    var pr=m.line!=null?esc(x.day)+': <b>O '+m.line+'</b>'+(m.o!=null?' '+fo(m.o)+(m.ob?' '+esc(m.ob):''):'')+' \u00B7 over in <b>'+m.hit+' of '+m.nwo+'</b> without him ('+m.hitw+' of '+m.nw+' with him)':'No book has posted this line yet';
    return'<button type="button" class="ibm" data-ib="'+esc([x.sp,m.P.t+'|'+m.P.n,m.k,x.O.n].join('~'))+'"><span class="ibn"><b>'+esc(m.P.n)+'</b> \u00B7 '+esc(m.lab)+'</span>'+
      '<span class="ibv">'+f1(m.w)+' with \u2192 <b>'+f1(m.wo)+'</b> without <em>+'+f1(m.d)+'</em></span>'+
      '<span class="ibs">'+m.nwo+' games without him \u00B7 '+m.nw+' with</span><span class="ibp">'+pr+'</span></button>'}
  function card(x){return'<section class="ibx'+(x.isNew?' new':'')+'"><div class="ibh"><b>'+esc(x.O.n)+'</b> <small>'+esc(x.t)+' vs '+esc(x.opp)+'</small><span class="ibst">'+esc(x.st)+'</span></div>'+
      '<p class="ibw">'+when(x)+'</p>'+x.mates.map(function(m){return mateBtn(x,m)}).join('')+'</section>'}
  function foot(sp){var ts=injTs(sp);return'<p class="note">Injury status from ESPN'+(ts?', updated '+esc(ago(ts)):'')+'. Averages are this season: games he played vs games he missed. Only stats with '+MINW+'+ games with him and '+minwo(sp)+'+ without him. Small samples can swing. Tap a player to open his graph with the "without" filter on'+(sp==='nfl'?'':' (the graph holds his last '+(sp==='nba'?20:30)+' games, so it can show fewer of them)')+'.</p>'}

  function page(sp){var R=list(sp),N=15;
    return(R.length>N?'<p class="ibw">Showing the '+N+' biggest of '+R.length+' players out, newly out first.</p>':'')+(R.length?R.slice(0,N).map(card).join(''):'<div class="empty">Nobody listed out has missed enough games to measure what his teammates do without him.</div>')+foot(sp)}
  function home(sp){var R=list(sp);if(!R.length)return'';
    return'<section class="ibhome"><div class="ibhh"><b>Injury boost</b><button type="button" class="ibmore" data-go="injimp">See all \u203A</button></div>'+R.slice(0,3).map(function(x){var m=x.mates[0];
      return'<div class="ibhr"><small>'+esc(x.O.n)+' ('+esc(x.t)+') '+esc(String(x.st).toLowerCase())+(x.isNew?' \u00B7 new':'')+'</small>'+mateBtn(x,m)+'</div>'}).join('')+'</section>'}

  function sport(){var e=document.getElementById('sportsel');return e&&e.value||'nba'}
  var HOME={nba:'pg-home',nfl:'pg-nhome',nhl:'pg-nhhome'};
  function drawHome(){var sp=sport(),id=HOME[sp];if(!id)return;var pg=document.getElementById(id);if(!pg||pg.hidden)return;
    var box=pg.querySelector('.ibhomebox');if(!box){box=document.createElement('div');box.className='ibhomebox';var sb=pg.querySelector('.scorebox');if(sb)sb.after(box);else pg.appendChild(box)}
    var h='';try{h=home(sp)}catch(e){h=''}if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h}box.hidden=!h}
  var tq=null;function later(){clearTimeout(tq);tq=setTimeout(drawHome,250)}
  addEventListener('hashchange',later);addEventListener('rbsl',function(){later();if(location.hash==='#injimp'){var o=document.getElementById('injout');if(o)try{o.innerHTML=page(sport())}catch(e){}}});addEventListener('rjinj',function(){later();if(location.hash==='#injimp'){var o=document.getElementById('injout');if(o)try{o.innerHTML=page(sport())}catch(e){}}});addEventListener('load',function(){later();setTimeout(drawHome,2500);setTimeout(drawHome,6000)});
  document.addEventListener('change',function(e){if(e.target&&e.target.id==='sportsel')later()});

  /* See all: this section is drawn after index.html binds its data-go buttons, so it needs its own click */
  document.addEventListener('click',function(e){var b=e.target.closest('.ibmore');if(b)location.hash=b.dataset.go});
  document.addEventListener('click',function(e){var b=e.target.closest('[data-ib]');if(!b)return;e.preventDefault();e.stopPropagation();
    var a=b.dataset.ib.split('~'),sp=a[0],id=a[1],k=a[2],on=a[3],X=window.XT;
    var M=(window.RBTM.players(sp)||[]).find(function(p){return p.t+'|'+p.n===id}),O=M&&(window.RBTM.mates(sp,M)||[]).find(function(p){return same(p.n,on)});
    if(O)X.tm={sp:sp,pid:id,n:O.n,w:'wo'};
    try{if(sport()!==sp&&window.NBAH&&window.NBAH.setSport){window.NBAH.setSport(sp);setTimeout(function(){X.openPlayer(sp,id,k)},60)}else X.openPlayer(sp,id,k)}catch(err){}},true);

  window.INJB={list:list,page:page,home:home,drawHome:drawHome,MINW:MINW,MINWO:MINWO};
})();
