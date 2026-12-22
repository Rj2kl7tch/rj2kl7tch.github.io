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
  var BW={g:'Good matchup',y:'Average matchup',r:'Tough matchup'},BS={g:'Good',y:'Avg',r:'Tough'};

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
    return{id:c.dataset.id,n:nm.textContent.trim(),mu:mm?mm[1]+' '+mm[2]+' '+mm[3]:muT.split('·')[0].trim(),line:line,pr:pr,edge:edge,
      rk:isNaN(rkn)?null:rkn,gr:g,b:bucket(g),sz:tileOf(t[1]),h2h:tileOf(t[2]),l5:tileOf(t[3]),l10:tileOf(t[4]),l20:tileOf(t[5]),bl:bl,bf:bf}}
  var fp=function(p){return p==null?'–':(p>0?'+':'\u2212')+Math.abs(p)};
  function oddsCell(r){var e=r.bf;if(!e||e.l==null)return'<td class="od"><span class="mu2">No line</span></td>';
    if(Math.abs(e.l-r.line)>.01)return'<td class="od"><span class="mu2">Books post '+esc(e.l)+'</span></td>';
    var n=(e.bk||[]).filter(function(x){return x[1]!=null||x[2]!=null}).length;
    var who=function(b){return n>1&&b?' <i>'+esc(String(b).replace('DraftKings','DK').replace('FanDuel','FD').replace('Fanatics','FAN').replace('BetMGM','MGM'))+'</i>':''};
    return'<td class="od"><span class="o">O '+fp(e.o)+who(e.ob)+'</span><span class="u">U '+fp(e.u)+who(e.ub)+'</span>'+(n===1?'<span class="mu2">'+esc(String((e.bk[0]||[])[0]||'').replace('DraftKings','DK'))+' only</span>':'<span class="mu2">best of '+n+'</span>')+'</td>'}
  function hitCell(x){if(!x||!x.n)return'<td class="hc n"><b>–</b><small>0/0</small></td>';return'<td class="hc '+esc(x.c)+'"><b>'+x.p+'%</b><small>'+x.h+'/'+x.n+'</small></td>'}
  var COLS=[['pl','Player'],['line','Line'],['pr','Proj'],['mu','Matchup'],['l5','L5'],['l10','L10'],['l20','L20'],['sz','Szn'],['h2h','H2H'],['od','Odds O / U']];
  function val(r,k){if(k==='pl')return r.n;if(k==='line')return r.line;if(k==='pr')return r.edge;if(k==='mu')return r.rk;if(k==='od')return r.bf&&r.bf.l!=null&&Math.abs(r.bf.l-r.line)<.01?Math.max(r.bf.o==null?-9999:r.bf.o,r.bf.u==null?-9999:r.bf.u):null;
    var x=r[k];return x&&x.n?x.p+x.n/1000:null}
  function tableHTML(sp,rows,lab){var s=SORT[sp]||{};var R=rows.slice();
    if(s.k){R.sort(function(a,b){var x=val(a,s.k),y=val(b,s.k);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return-1;if(s.k==='pl')return s.d*String(x).localeCompare(String(y));return s.d*(y-x)})}
    var th=COLS.map(function(c){var on=s.k===c[0];return'<th data-c="'+c[0]+'" class="'+(c[0]==='pl'?'pl':'')+(on?' on':'')+'" aria-sort="'+(on?(s.d===1?'descending':'ascending'):'none')+'"><button type="button">'+c[1]+(on?(s.d===1?' \u25BE':' \u25B4'):'')+'</button></th>'}).join('');
    var tr=R.map(function(r){var ed=r.edge==null?'':Math.abs(r.edge)<.05?'<em>even</em>':'<em class="'+(r.edge>0?'e':'n')+'">'+(r.edge>0?'O':'U')+' '+Math.abs(r.edge).toFixed(1)+'</em>';
      return'<tr data-id="'+esc(r.id)+'" tabindex="0"><td class="pl"><b>'+esc(r.n)+'</b><small>'+esc(r.mu)+'</small></td><td class="ln">'+r.line+'</td><td class="pj"><b>'+(r.pr==null?'–':r.pr.toFixed(1))+'</b>'+ed+'</td>'+
        '<td class="mg '+(r.b||'n')+'"><b>'+(r.b?BS[r.b]:'–')+'</b><small>'+(r.rk!=null?'#'+r.rk:'')+(r.gr?' '+esc(r.gr):'')+'</small></td>'+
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
    var sig=sp+'|'+lab.l+'|'+JSON.stringify(SORT[sp]||{})+'|'+rows.map(function(r){return r.id+r.line+(r.pr||'')+(r.l10&&r.l10.t)+(r.bf?r.bf.o+'/'+r.bf.u:'')}).join(',');
    if(!tw){tw=document.createElement('div');tw.className='rbtab';tw.dataset.sp=sp;box.before(tw);
      tw.addEventListener('click',function(e){var th=e.target.closest('th[data-c]');if(th){var k=th.dataset.c,s=SORT[sp]||{};SORT[sp]=s.k===k?{k:k,d:-s.d}:{k:k,d:k==='pl'?-1:1};delete box.dataset.rbsig;tables();return}
        var tr=e.target.closest('tr[data-id]');if(tr)openRow(sp,tr.dataset.id)});
      tw.addEventListener('keydown',function(e){if(e.key!=='Enter')return;var tr=e.target.closest('tr[data-id]');if(tr)openRow(sp,tr.dataset.id)})}
    hid(tw,false);if(box.dataset.rbsig===sig)return;box.dataset.rbsig=sig;
    tw.innerHTML=rows.length?tableHTML(sp,rows,lab):'<div class="empty">No players match.</div>'})}


  /* ---------- 5) sportsbook box: say when only one book posted, mark best only when 2+ books price the same line,
     and show every book in one line on the card. Line-move buttons stay off (RJ took line moves out Dec 21). ---------- */
  var SH=function(n){return String(n||'').replace('DraftKings','DK').replace('FanDuel','FD').replace('BetMGM','MGM')};
  function books(){document.querySelectorAll('details.bkx').forEach(function(d){var sm=d.querySelector('summary'),bt=d.querySelector('.bkt');if(!sm||!bt)return;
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

  function run(){try{mlabels()}catch(e){}try{books()}catch(e){}try{tables()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
