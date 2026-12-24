/* RJ2KLTCH upgrades (Dec 22, RJ: "incremental improvements, not another complete redesign").
   Adds to the current look, never replaces it. Every number is read from what the site already shows
   (the prop cards, their hit-rate tiles and the book box) or from the site's own game logs.
   To switch it all off: remove the upgrades.css and upgrades.js lines from index.html. */
(function(){
  var BOX={nba:'plist',nfl:'nlist',nhl:'nhlist'},MORE={nba:'more',nfl:'nmore',nhl:'nhmore'};
  var LS='rjb_props_view';
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var view=function(){try{return localStorage.getItem(LS)==='table'?'table':'cards'}catch(e){return'cards'}};
  var SORT={};
  var hid=function(el,v){if(el.hidden!==v)el.hidden=v};
  /* matchup bucket from the site's own grade letter: A/B good, C average, D/F tough */
  function bucket(gr){gr=String(gr||'').trim().toUpperCase();if(!gr)return null;var c=gr[0];return c==='A'||c==='B'?'g':c==='C'?'y':c==='D'||c==='F'?'r':null}
  var BW={g:'Good matchup',y:'Neutral matchup',r:'Tough matchup'},BS={g:'Good',y:'Neutral',r:'Tough'};
  /* matchup filter on All props (RJ, Dec 22): All / Good / Neutral / Tough, same grading as the card pills, kept across tabs, sorts, Cards/Table and odds redraws */
  var MFK='rjb_mu_filter';var MF=function(){try{var v=localStorage.getItem(MFK);return v==='g'||v==='y'||v==='r'?v:'all'}catch(e){return'all'}};
  var gradeOf=function(c){var gr=c.querySelector('.hit .gr');if(gr&&gr.textContent.trim())return gr.textContent.trim();var t=c.querySelector('.mxt>div em');return t?t.textContent.trim():''};

  /* ---------- 4) good / average / tough matchup label on every prop card ---------- */
  function mlabels(){Object.keys(BOX).forEach(function(sp){var box=document.getElementById(BOX[sp]);if(!box||!box.offsetParent)return;
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){var gr=c.querySelector('.hit .gr'),g=gr?gr.textContent.trim():'',b=bucket(g);
      var mu=c.querySelector('.ph .mu');if(!mu)return;var have=c.querySelector('.rbmu');var key=g;
      if(have&&have.dataset.k===key)return;if(have)have.remove();if(!b)return;
      var mm=mu.textContent.match(/(vs|@)\s+([A-Z]{2,4})/),opp=mm?mm[2]:'';
      var s=document.createElement('span');s.className='rbmu '+b;s.dataset.k=key;s.textContent=BW[b]+(opp?' vs '+opp:'');mu.after(s)})})}

  /* ---------- 1) All Props: Cards / Table switch and a sortable research table ---------- */
  function mkLabel(sp,box){if(sp==='nba'){var on=document.querySelector('#mkts .mk.on');return on?{k:on.dataset.k,l:on.textContent.trim()}:null}
    var c=box.querySelector('article.pc .lnbox small');return c?{k:null,l:c.textContent.trim()}:null}
  function mkKey(sp,lab){if(sp==='nba')return lab.k;var H=sp==='nfl'?window.NFLH:window.NHLH;if(!H||!H.M)return null;return Object.keys(H.M).find(function(x){return H.M[x].l===lab.l})||null}
  function tileOf(d){if(!d)return null;var b=d.querySelector('b'),e=d.querySelector('em');var t=b?b.textContent.trim():'',m=t.match(/^(\d+)\/(\d+)$/);
    if(!m)return{h:null,n:0,p:null,t:'–',c:'n'};var h=+m[1],n=+m[2];return{h:h,n:n,p:n?Math.round(h/n*100):null,t:t,c:d.className.split(' ')[0]||'n'}}
  function readRow(sp,c,mk){var nm=c.querySelector('.ph .nm'),mu=c.querySelector('.ph .mu'),sp1=c.querySelector('.lnbox span');if(!nm||!sp1)return null;
    var line=parseFloat(sp1.textContent);if(isNaN(line))return null;
    var t=c.querySelectorAll('.mxt>div');if(t.length<6)return 'wait';
    var rk=t[0].querySelector('b'),gr=t[0].querySelector('em'),rkn=rk?parseInt(rk.textContent.replace('#',''),10):NaN;
    var g=gr?gr.textContent.trim():'';
    var pill=c.querySelector('.lnrow .pill'),pt=pill?pill.textContent:'',pm=pt.match(/Proj\s+([\d.]+)/),em=pt.match(/(Over|Under)\s+([\d.]+)/);
    var pr=pm?parseFloat(pm[1]):null,edge=em?(em[1]==='Over'?1:-1)*parseFloat(em[2]):(pr!=null?0:null);
    var muT=mu?mu.textContent:'',mm=muT.match(/^([A-Z]{2,4})\s+(vs|@)\s+([A-Z]{2,4})/);
    var bl=null;try{bl=window.XT&&window.XT.bookLine&&mk?window.XT.bookLine(sp,nm.textContent.trim(),mk):null}catch(e){}
    var bf=null;try{bf=window.XT&&window.XT.bookFor&&mk?window.XT.bookFor(sp,nm.textContent.trim(),mk):null}catch(e){}
    return{sp:sp,mk:mk,id:c.dataset.id,n:nm.textContent.trim(),mu:mm?mm[1]+' '+mm[2]+' '+mm[3]:muT.split('·')[0].trim(),line:line,pr:pr,edge:edge,
      rk:isNaN(rkn)?null:rkn,gr:g,b:bucket(g),sz:tileOf(t[1]),h2h:tileOf(t[2]),l5:tileOf(t[3]),l10:tileOf(t[4]),l20:tileOf(t[5]),bl:bl,bf:bf}}
  var fp=function(p){return p==null?'–':(p>0?'+':'\u2212')+Math.abs(p)};
  function oddsCell(r){var X=window.XT,A=null;try{A=X&&X.plLines?X.plLines(r.sp,r.n,r.mk,r.line):null}catch(e){}
    if(A&&A.groups.length){var g=A.groups[0],mine=g.l!=null&&Math.abs(g.l-r.line)<.01,two=g.n>1,sh=function(x){return String(x||'').replace('DraftKings','DK').replace('FanDuel','FD')};
      var b=function(x,i,t){return x?'<span class="'+(t==='O'?'o':'u')+'">'+t+' '+fp(x[i])+(A.books>1?' <i>'+esc(sh(window.XT.plName?window.XT.plName(x[0]):x[0]))+'</i>':'')+'</span>':''};
      var more=A.groups.length-1;
      return'<td class="rbo">'+(mine?'':'<span class="mu2">Books at '+esc(g.l)+'</span>')+b(g.o,1,'O')+b(g.u,2,'U')+'<span class="mu2">'+(A.books===1?esc(sh(window.XT.plName?window.XT.plName(A.first):A.first))+' only':(two?'best of '+g.n:'1 book at this line')+(more>0?' · '+more+' more line'+(more>1?'s':''):''))+'</span></td>'}
    var e=r.bf;if(!e||e.l==null)return'<td class="rbo"><span class="mu2">No line</span></td>';
    if(Math.abs(e.l-r.line)>.01)return'<td class="rbo"><span class="mu2">Books post '+esc(e.l)+'</span></td>';
    var n=(e.bk||[]).filter(function(x){return x[1]!=null||x[2]!=null}).length;
    var who=function(b){return n>1&&b?' <i>'+esc(String(b).replace('DraftKings','DK').replace('FanDuel','FD').replace('Fanatics','FAN').replace('BetMGM','MGM'))+'</i>':''};
    return'<td class="rbo"><span class="o">O '+fp(e.o)+who(e.ob)+'</span><span class="u">U '+fp(e.u)+who(e.ub)+'</span>'+(n===1?'<span class="mu2">'+esc(String((e.bk[0]||[])[0]||'').replace('DraftKings','DK'))+' only</span>':'<span class="mu2">best of '+n+'</span>')+'</td>'}
  function hitCell(x){if(!x||!x.n)return'<td class="rbh n"><b>–</b><small>0/0</small></td>';return'<td class="rbh '+esc(x.c)+'"><b>'+x.p+'%</b><small>'+x.h+'/'+x.n+'</small></td>'}
  var COLS=[['pl','Player'],['line','Line'],['pr','Proj'],['mu','Matchup'],['l5','L5'],['l10','L10'],['l20','L20'],['sz','Szn'],['h2h','H2H'],['od','Odds O / U']];
  function val(r,k){if(k==='pl')return r.n;if(k==='line')return r.line;if(k==='pr')return r.edge;if(k==='mu')return r.rk;if(k==='od')return r.bf&&r.bf.l!=null&&Math.abs(r.bf.l-r.line)<.01?Math.max(r.bf.o==null?-9999:r.bf.o,r.bf.u==null?-9999:r.bf.u):null;
    var x=r[k];return x&&x.n?x.p+x.n/1000:null}
  function tableHTML(sp,rows,lab){var s=SORT[sp]||{};var R=rows.slice();
    if(s.k){R.sort(function(a,b){var x=val(a,s.k),y=val(b,s.k);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return-1;if(s.k==='pl')return s.d*String(x).localeCompare(String(y));return s.d*(y-x)})}
    var th=COLS.map(function(c){var on=s.k===c[0];return'<th data-c="'+c[0]+'" class="'+(c[0]==='pl'?'rbp':'')+(on?' on':'')+'" aria-sort="'+(on?(s.d===1?'descending':'ascending'):'none')+'"><button type="button">'+c[1]+(on?(s.d===1?' \u25BE':' \u25B4'):'')+'</button></th>'}).join('');
    var tr=R.map(function(r){var ed=r.edge==null?'':Math.abs(r.edge)<.05?'<em>even</em>':'<em class="'+(r.edge>0?'e':'n')+'">'+(r.edge>0?'O':'U')+' '+Math.abs(r.edge).toFixed(1)+'</em>';
      return'<tr data-id="'+esc(r.id)+'" tabindex="0"><td class="rbp"><b>'+esc(r.n)+'</b><small>'+esc(r.mu)+'</small></td><td class="rbl">'+r.line+'</td><td class="rbj"><b>'+(r.pr==null?'–':r.pr.toFixed(1))+'</b>'+ed+'</td>'+
        '<td class="rbm '+(r.b||'n')+'"><b>'+(r.b?BS[r.b]:'–')+'</b><small>'+(r.rk!=null?'#'+r.rk:'')+(r.gr?' '+esc(r.gr):'')+'</small></td>'+
        hitCell(r.l5)+hitCell(r.l10)+hitCell(r.l20)+hitCell(r.sz)+hitCell(r.h2h)+oddsCell(r)+'</tr>'}).join('');
    return'<div class="rbtw"><table class="rbt"><caption>'+esc(lab.l)+' · '+R.length+' players</caption><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table></div>'+
      '<p class="rbnote">Tap a column to sort, tap a player for the full page. Hit % = games over the line. Matchup comes from the opponent\u2019s defense rank: Good, Avg or Tough. Odds show the best price at the same line, with the book.</p>'}
  function openRow(sp,id){var mk=document.querySelector('#mkts .mk.on');
    if(sp==='nba'&&window.NBAH&&window.NBAH.openDetail){window.NBAH.openDetail(id,mk?mk.dataset.k:'pts');return}
    var box=document.getElementById(BOX[sp]);var find=function(){return Array.prototype.find.call(box.querySelectorAll('article.pc[data-id]'),function(c){return c.dataset.id===id})};
    var c=find();if(!c)return;var btn=sp==='nfl'?'.nopen':'.nhopen';var o=c.querySelector(btn);if(o){o.click();return}
    var ph=c.querySelector('.ph');if(ph)ph.click();setTimeout(function(){var c2=find();var o2=c2&&c2.querySelector(btn);if(o2)o2.click()},60)}
  function bar(sp,box){var b=box.parentNode.querySelector('.rbview[data-sp="'+sp+'"]');if(!b){b=document.createElement('div');b.className='rbview';b.dataset.sp=sp;b.setAttribute('role','group');b.setAttribute('aria-label','Show props as');
      b.innerHTML='<button type="button" data-v="cards">Cards</button><button type="button" data-v="table">Table</button>';box.before(b);
      b.addEventListener('click',function(e){var x=e.target.closest('button');if(!x)return;try{localStorage.setItem(LS,x.dataset.v)}catch(_){}document.querySelectorAll('.rbview').forEach(function(z){delete z.dataset.done});Object.keys(BOX).forEach(function(s){var bx=document.getElementById(BOX[s]);if(bx)delete bx.dataset.rbsig});tables()})}
    var v=view();b.querySelectorAll('button').forEach(function(x){var on=x.dataset.v===v;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});return b}
  function tables(){Object.keys(BOX).forEach(function(sp){var box=document.getElementById(BOX[sp]);if(!box)return;
    var vis=!box.hidden&&!!box.offsetParent;var tw=box.parentNode.querySelector('.rbtab[data-sp="'+sp+'"]'),vb=box.parentNode.querySelector('.rbview[data-sp="'+sp+'"]');
    if(!vis){if(tw)hid(tw,true);if(vb)hid(vb,true);return}
    hid(bar(sp,box),false);var v=view(),mo=document.getElementById(MORE[sp]);
    if(v!=='table'){box.classList.remove('rbtbl');if(mo)mo.classList.remove('rbhide');if(tw)hid(tw,true);delete box.dataset.rbsig;return}
    box.classList.add('rbtbl');if(mo)mo.classList.add('rbhide');
    if(mo&&!mo.hidden&&!box.dataset.rbmore){box.dataset.rbmore=1;setTimeout(function(){delete box.dataset.rbmore;var m2=document.getElementById(MORE[sp]);if(m2&&!m2.hidden&&box.classList.contains('rbtbl'))m2.click()},0);return}
    var lab=mkLabel(sp,box);if(!lab)return;var mk=mkKey(sp,lab);var rows=[],wait=false;
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){var r=readRow(sp,c,mk);if(r==='wait')wait=true;else if(r)rows.push(r)});
    if(wait)return;
    var mf=MF();if(mf!=='all')rows=rows.filter(function(r){return r.b===mf});
    var sig=sp+'|'+mf+'|'+lab.l+'|'+JSON.stringify(SORT[sp]||{})+'|'+rows.map(function(r){return r.id+r.line+(r.pr||'')+(r.l10&&r.l10.t)+(r.sz&&r.sz.t)+(r.bf?r.bf.o+'/'+r.bf.u:'')}).join(',');
    if(!tw){tw=document.createElement('div');tw.className='rbtab';tw.dataset.sp=sp;box.before(tw);
      tw.addEventListener('click',function(e){var th=e.target.closest('th[data-c]');if(th){var k=th.dataset.c,s=SORT[sp]||{};SORT[sp]=s.k===k?{k:k,d:-s.d}:{k:k,d:k==='pl'?-1:1};delete box.dataset.rbsig;tables();return}
        var tr=e.target.closest('tr[data-id]');if(tr)openRow(sp,tr.dataset.id)});
      tw.addEventListener('keydown',function(e){if(e.key!=='Enter')return;var tr=e.target.closest('tr[data-id]');if(tr)openRow(sp,tr.dataset.id)})}
    hid(tw,false);if(box.dataset.rbsig===sig)return;box.dataset.rbsig=sig;
    tw.innerHTML=rows.length?tableHTML(sp,rows,lab):'<div class="empty">'+(mf!=='all'?'No '+BS[mf].toLowerCase()+' matchups in this list.':'No players match.')+'</div>'})}

  function mfilter(){var f=MF();Object.keys(BOX).forEach(function(sp){var box=document.getElementById(BOX[sp]);if(!box)return;
    var vis=!box.hidden&&!!box.offsetParent;var mb=box.parentNode.querySelector('.rbmf[data-sp="'+sp+'"]');if(!vis){if(mb)hid(mb,true);return}
    if(!mb){mb=document.createElement('div');mb.className='rbmf';mb.dataset.sp=sp;mb.setAttribute('role','group');mb.setAttribute('aria-label','Filter by matchup');
      mb.innerHTML='<span class="rbmfl">Matchup</span><button type="button" data-f="all">All</button><button type="button" data-f="g"><i class="g"></i>Good</button><button type="button" data-f="y"><i class="y"></i>Neutral</button><button type="button" data-f="r"><i class="r"></i>Tough</button><em class="rbmfn" hidden></em>';
      box.before(mb);mb.addEventListener('click',function(e){var x=e.target.closest('button[data-f]');if(!x)return;try{localStorage.setItem(MFK,x.dataset.f)}catch(_){}Object.keys(BOX).forEach(function(s){var bx=document.getElementById(BOX[s]);if(bx)delete bx.dataset.rbsig});run()})}
    hid(mb,false);mb.querySelectorAll('button').forEach(function(x){var on=x.dataset.f===f;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
    var cards=box.querySelectorAll('article.pc[data-id]'),shown=0;cards.forEach(function(c){var b=bucket(gradeOf(c)),h=f!=='all'&&b!==f;c.classList.toggle('rbmfh',h);if(!h)shown++});
    var mo=document.getElementById(MORE[sp]);
    if(f!=='all'&&mo&&!mo.hidden&&!box.dataset.rbmfmore){box.dataset.rbmfmore=1;setTimeout(function(){delete box.dataset.rbmfmore;var m2=document.getElementById(MORE[sp]);if(m2&&!m2.hidden&&MF()!=='all')m2.click()},0)}
    var n=mb.querySelector('.rbmfn');if(n){var t=f==='all'?'':(shown?shown+' of '+cards.length:'None of '+cards.length);if(n.textContent!==t)n.textContent=t;hid(n,f==='all')}
    var none=box.querySelector('.rbmfnone');if(f!=='all'&&!shown&&cards.length&&view()!=='table'){if(!none){none=document.createElement('div');none.className='empty rbmfnone';box.prepend(none)}var tx='No '+BS[f].toLowerCase()+' matchups in this list.';if(none.textContent!==tx)none.textContent=tx}else if(none)none.remove()})}


  /* ---------- 5) sportsbook box: say when only one book posted, mark best only when 2+ books price the same line,
     and show every book in one line on the card. Line-move buttons stay off (RJ took line moves out Dec 21). ---------- */
  var SH=function(n){return String(n||'').replace('DraftKings','DK').replace('FanDuel','FD').replace('BetMGM','MGM')};
  function books(){document.querySelectorAll('details.bkx:not(.plx)').forEach(function(d){var sm=d.querySelector('summary'),bt=d.querySelector('.bkt');if(!sm||!bt)return;
    var rows=Array.prototype.filter.call(bt.children,function(r){return r.tagName==='DIV'&&r.querySelectorAll('b').length>=2});
    var priced=rows.filter(function(r){return Array.prototype.some.call(r.querySelectorAll('b'),function(b){return/[+\u2212-]\d/.test(b.textContent)})});
    var key=priced.map(function(r){return r.textContent}).join('|');if(d.dataset.rbk===key)return;d.dataset.rbk=key;
    if(priced.length<2)d.querySelectorAll('.plbest').forEach(function(b){b.classList.remove('plbest')});
    var old=d.querySelector('.rbonly');if(old)old.remove();var st=d.nextElementSibling;if(st&&st.classList.contains('rbbooks'))st.remove();
    if(priced.length===1){var nm=priced[0].querySelector('span');var t=document.createElement('em');t.className='rbonly';t.textContent=SH(nm?nm.childNodes[0].textContent.trim():'One book')+' only';
      var sma=sm.querySelector('small');if(sma)sma.before(t);else sm.appendChild(t);return}
    if(priced.length>=2){var strip=document.createElement('div');strip.className='rbbooks';strip.setAttribute('aria-label','Prices by book at this line');
      strip.innerHTML=priced.map(function(r){var nm=r.querySelector('span'),bs=r.querySelectorAll('b');var n=SH(nm?nm.childNodes[0].textContent.trim():'');
        return'<span class="rbbk"><i>'+esc(n)+'</i>'+Array.prototype.map.call(bs,function(b){return'<b class="'+(b.classList.contains('plbest')?'best':'')+'">'+esc(b.textContent)+'</b>'}).join('')+'</span>'}).join('')+'<span class="rbbl">Green = best price</span>';
      d.after(strip)}})}

  /* ---------- 3) player page: a breakdown under the big chart (home/away, by matchup grade, NBA minutes) ---------- */
  var NBP={pts:['pts'],reb:['reb'],ast:['ast'],tpm:['tpm'],stl:['stl'],blk:['blk'],tov:['tov'],pr:['pts','reb'],pa:['pts','ast'],ra:['reb','ast'],pra:['pts','reb','ast'],stocks:['stl','blk']};
  var avg=function(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:null};
  function sportNow(){var e=document.getElementById('sportsel');return e&&e.value?e.value:'nba'}
  function plist(s){try{return s==='nba'?window.NBAD.players:s==='nfl'?window.NFLH.ND.players:window.NHLH.HD.players}catch(e){return[]}}
  function logRows(s,P,k){try{if(s==='nba')return window.NBAH.logsOf(P,k,P.logs.length).map(function(x){return{v:x.v,opp:x.opp,home:!!x.home,d:x.d}});
    var M=(s==='nfl'?window.NFLH:window.NHLH).M[k];return P.logs.map(function(l){return{v:+M.g(l),opp:l[1],home:!!l[2],d:l[0]}}).filter(function(x){return!isNaN(x.v)})}catch(e){return[]}}
  function oppGrade(s,P,k,opp){try{if(s==='nba'){var O=window.NBAD.teams[opp],pa=NBP[k];if(!O||!pa)return null;
        var v=pa.map(function(q){var pr=O.prk&&O.prk[P.pos]&&O.prk[P.pos][q];return .6*O.rk[q]+.4*(pr!=null?pr:O.rk[q])});if(v.some(isNaN))return null;return window.NBAH.grade(avg(v))}
      if(s==='nfl'){var H=window.NFLH,T=H.ND.teams[opp],m=H.M[k];if(!T||!m)return null;var al=typeof m.al==='function'?m.al(P):m.al;al=Array.isArray(al)?al:[al];var r=avg(al.map(function(q){return T.rk[q]}));return isNaN(r)||r==null?null:H.grade(r)}
      var N=window.NHLH,T2=N.HD.teams[opp],m2=N.M[k];if(!T2||!m2)return null;var r2=T2.rk[m2.al];return r2==null?null:N.grade(r2)}catch(e){return null}}
  function bdRow(lab,a,line,c){if(!a.length)return'<tr class="'+(c||'')+'"><th>'+lab+'</th><td>0</td><td>–</td><td class="n">–</td></tr>';var h=a.filter(function(x){return x>line}).length,p=Math.round(h/a.length*100);
    return'<tr class="'+(c||'')+'"><th>'+lab+'</th><td>'+a.length+'</td><td>'+(Math.round(avg(a)*10)/10).toFixed(1)+'</td><td class="'+(p>=60?'g':p>=40?'y':'r')+'"><b>'+p+'%</b> <small>'+h+'/'+a.length+'</small></td></tr>'}
  var TRC={};function teamRanks(pos){if(TRC[pos])return TRC[pos];var o={};try{window.NBAD.players.forEach(function(Q){Q.logs.forEach(function(l){if(!Array.isArray(l[16]))return;var t=o[l[9]]=o[l[9]]||{};if(!t.rk)t.rk=l[16];if(Q.pos===pos&&!t.pr&&Array.isArray(l[17]))t.pr=l[17]})})}catch(e){}return TRC[pos]=o}
  function breakdown(){var big=document.getElementById('nxbig'),old=document.getElementById('rbbd');if(!big||!big.offsetParent){if(old)old.remove();return}
    var s=sportNow(),id=(big.dataset.id||'').split('|');if(id.length<3){if(old)old.remove();return}var team=id[1],name=id.slice(2).join('|');
    var P=(plist(s)||[]).find(function(p){return p.n===name&&p.t===team});if(!P||!P.logs)return;
    var tb=big.querySelector('.nt button.on'),lb=big.querySelector('.ns b'),h3=big.querySelector('.nh h3');if(!tb||!lb)return;var k=tb.dataset.k,line=parseFloat(lb.textContent);if(isNaN(line))return;
    var sig=s+'|'+team+'|'+name+'|'+k+'|'+line;if(old&&old.dataset.sig===sig&&old.previousElementSibling===big)return;
    var FL=fullLogs(s,P),R=FL&&FL.length>P.logs.length?logRows(s,{logs:FL,t:P.t,n:P.n,pos:P.pos},k):logRows(s,P,k);var vs=function(f){return R.filter(f).map(function(x){return x.v})};
    var G={},GR=function(x){return G[x.opp]};
    if(s==='nba'){var IX=['pts','reb','ast','tpm','stl','blk','tov'],LG={},TR=teamRanks(P.pos);(FL||P.logs).forEach(function(l){LG[l[11]+'|'+l[9]]=l});
      var gk={};R.forEach(function(x){var l=LG[x.d+'|'+x.opp],pa=NBP[k];var b=null;
        var r16=l&&Array.isArray(l[16])?l[16]:(TR[x.opp]&&TR[x.opp].rk),r17=l&&Array.isArray(l[17])?l[17]:(TR[x.opp]&&TR[x.opp].pr);if(r16&&pa){var v=pa.map(function(q){var i=IX.indexOf(q),a=r16[i],c=Array.isArray(r17)?r17[i]:null;return .6*a+.4*(c!=null?c:a)});if(!v.some(function(z){return z==null||isNaN(z)}))b=bucket(window.NBAH.grade(avg(v)))}
        if(!b)b=bucket(oppGrade(s,P,k,x.opp));gk[x.d+'|'+x.opp]=b});GR=function(x){return gk[x.d+'|'+x.opp]}}
    else R.forEach(function(x){if(!(x.opp in G))G[x.opp]=bucket(oppGrade(s,P,k,x.opp))});
    var rows=bdRow('All games',vs(function(){return true}),line)+bdRow('Home',vs(function(x){return x.home}),line)+bdRow('Away',vs(function(x){return!x.home}),line)+
      bdRow('vs good matchups',vs(function(x){return GR(x)==='g'}),line,'rbmg g')+bdRow('vs average matchups',vs(function(x){return GR(x)==='y'}),line,'rbmg y')+bdRow('vs tough matchups',vs(function(x){return GR(x)==='r'}),line,'rbmg r');
    if(s==='nba'){var MIN={};(FL||P.logs).forEach(function(l){MIN[l[11]+'|'+l[9]]=+l[0]||0});var mn=function(x){return MIN[x.d+'|'+x.opp]};
      rows+=bdRow('Played 30+ min',vs(function(x){var m=mn(x);return m!=null&&m>=30}),line)+bdRow('Played under 30 min',vs(function(x){var m=mn(x);return m!=null&&m<30}),line)}
    var tonight='';try{var pp=document.querySelector('#profout .pfh p'),om=pp&&pp.textContent.match(/(vs|@)\s+([A-Z]{2,4})/);if(om){var tg=bucket(oppGrade(s,P,k,om[2]));if(tg)tonight=' Tonight vs '+om[2]+' is '+(tg==='y'?'an':'a')+' <b class="rbmu '+tg+'">'+BW[tg].toLowerCase()+'</b>.'}}catch(e){}
    var el=old||document.createElement('section');el.id='rbbd';el.dataset.sig=sig;
    el.innerHTML='<h3>Breakdown <small>'+esc(h3?h3.textContent:'')+' over '+line+'</small></h3><div class="rbtw"><table class="rbbdt"><thead><tr><th>Split</th><th>Games</th><th>Avg</th><th>Over %</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      (function(){try{var st=window.XT&&window.XT.plStrip?window.XT.plStrip(s,P.n,k,line):'';return st?'<div class="rbbdbk"><b>Books</b>'+st+'</div>':''}catch(e){return''}})()+'<p class="rbnote">Every game this season ('+R.length+'). Matchup groups use each opponent\u2019s defense grade for this stat today.'+tonight+'</p>';
    if(!old||old.previousElementSibling!==big)big.after(el)}

  /* ---------- Season boxes count the whole season (RJ, Dec 22: "fix it") ----------
     The page keeps the last 20 NBA / 30 NHL games per player for projections, grades and sims (unchanged).
     data/seasonlogs.json (built by a GitHub Action from the same source) holds every game; we use the games
     older than the page's own logs, plus the page's logs, and only when the two agree game for game. */
  var SL=null,mmd2=function(d){var a=String(d).split('-');return(+a[0]<8?12+ +a[0]:+a[0])*100+ +a[1]};
  try{fetch('data/seasonlogs.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.nba){SL=d;try{dispatchEvent(new Event('rbsl'))}catch(_){}document.querySelectorAll('[data-rbs]').forEach(function(x){x.removeAttribute('data-rbs')});var o=document.getElementById('rbbd');if(o)o.dataset.sig='';run()}}).catch(function(){})}catch(e){}
  var SLC={};window.RBFULL=function(sp,P){return fullLogs(sp,P)};
  /* older NBA games: opponent ranks are today's ranks for that team, the same ones the page puts on its own logs */
  var RK=['pts','reb','ast','tpm','stl','blk','tov'];
  function fill(sp,P,l){if(sp!=='nba')return l;var c=l.slice(),T=(window.NBAD.teams||{})[l[9]]||{},pr=(T.prk||{})[P.pos];while(c.length<18)c.push(null);
    if(T.rk)c[16]=RK.map(function(k){return T.rk[k]});if(pr)c[17]=RK.map(function(k){return pr[k]});return c}
  /* every game this season when the file has them, otherwise the games on the page (NFL always has them all) */
  window.RBSEA=function(sp,P){var f=null;try{f=fullLogs(sp,P)}catch(e){}return f&&f.length?f:P.logs};
  function fullLogs(sp,P){if(!SL||!SL[sp]||!P||!P.logs||!P.logs.length)return null;var ck=sp+'|'+P.t+'|'+P.n+'|'+P.logs.length;if(ck in SLC)return SLC[ck];
    var L=SL[sp][P.t+'|'+P.n],di=sp==='nba'?11:0,oi=sp==='nba'?9:1,res=null;
    if(L&&L.length){var first=mmd2(P.logs[0][di]),last=mmd2(P.logs[P.logs.length-1][di]);
      var mid=L.filter(function(l){var x=mmd2(l[di]);return x>=first&&x<=last});
      var same=mid.length===P.logs.length&&mid.every(function(l,i){return l[di]===P.logs[i][di]&&l[oi]===P.logs[i][oi]});
      if(same){var older=L.filter(function(l){return mmd2(l[di])<first});res=older.map(function(l){return fill(sp,P,l)}).concat(P.logs)}}
    SLC[ck]=res;return res}
  function vals(sp,P,k,logs){try{if(sp==='nba')return window.NBAH.logsOf({logs:logs},k,logs.length).map(function(x){return x.v});
    var M=(sp==='nfl'?window.NFLH:window.NHLH).M[k];return logs.map(function(l){return+M.g(l)}).filter(function(x){return!isNaN(x)})}catch(e){return null}}
  var over=function(v,line){return window.hitS?window.hitS(v,line):v>line},pc=function(p){return p==null?'n':p>=60?'g':p>=40?'y':'r'};
  function seasonTiles(){[['nba','plist'],['nhl','nhlist']].forEach(function(z){var sp=z[0],box=document.getElementById(z[1]);if(!SL||!box||!box.offsetParent)return;
    var lab=mkLabel(sp,box);if(!lab)return;var mk=mkKey(sp,lab);if(!mk)return;
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){var t=c.querySelectorAll('.mxt>div');if(t.length<6)return;var sp1=c.querySelector('.lnbox span');if(!sp1)return;
      var line=parseFloat(sp1.textContent);if(isNaN(line))return;var key=mk+'|'+line+'|'+(window.SIDE||'');if(t[1].dataset.rbs===key)return;
      var P=(plist(sp)||[]).find(function(p){return p.t+'|'+p.n===c.dataset.id});var F=fullLogs(sp,P);t[1].dataset.rbs=key;
      if(!F||F.length<=P.logs.length)return;var v=vals(sp,P,mk,F);if(!v||!v.length)return;
      var h=v.filter(function(x){return over(x,line)}).length,p=Math.round(h/v.length*100);
      t[1].className=pc(p)+(t[1].classList.contains('sel')?' sel':'');t[1].innerHTML='<b>'+h+'/'+v.length+'</b><em>'+p+'%</em>';t[1].title='Every game this season ('+v.length+')'})})}
  /* player page: the Szn box under the big chart */
  function seasonBig(){var big=document.getElementById('nxbig');if(!SL||!big||!big.offsetParent)return;var s=sportNow();if(s==='nfl')return;
    var id=(big.dataset.id||'').split('|');var P=(plist(s)||[]).find(function(p){return p.t===id[1]&&p.n===id.slice(2).join('|')});var F=fullLogs(s,P);if(!F||F.length<=P.logs.length)return;
    var tb=big.querySelector('.nt button.on'),lb=big.querySelector('.ns b');if(!tb||!lb)return;var k=tb.dataset.k,line=parseFloat(lb.textContent);
    var cell=big.querySelectorAll('.nr>div')[3];if(!cell)return;var key=k+'|'+line;if(cell.dataset.rbs===key)return;cell.dataset.rbs=key;
    var v=vals(s,P,k,F);if(!v||!v.length)return;var h=v.filter(function(x){return x>line}).length,p=Math.round(h/v.length*100);
    var sp=cell.querySelector('span'),em=cell.querySelector('em');if(sp){sp.className=pc(p);sp.textContent='HR '+p+'%'}if(em)em.textContent='Avg '+(Math.round(avg(v)*10)/10).toFixed(1);cell.title='Every game this season ('+v.length+')'}

  function run(){try{mlabels()}catch(e){}try{books()}catch(e){}try{tables()}catch(e){}try{mfilter()}catch(e){}try{breakdown()}catch(e){}try{seasonTiles()}catch(e){}try{seasonBig()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
