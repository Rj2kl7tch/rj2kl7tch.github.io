/* RJ2KLTCH "Pro board" (preview look): hit-rate tiles + average pills on NBA prop cards, heat colors on hit-rate cells.
   Every number comes from the site's own data (window.NBAD game logs); nothing is made up. */
(function(){
  var IDX={pts:1,reb:2,ast:3,tpm:4,stl:5,blk:6,tov:7},COMBO={pr:['pts','reb'],pa:['pts','ast'],ra:['reb','ast'],pra:['pts','reb','ast'],stocks:['stl','blk']};
  var parts=function(m){return COMBO[m]||[m]};
  var val=function(l,m){return parts(m).reduce(function(a,k){return a+(+l[IDX[k]]||0)},0)};
  var over=function(v,line){return window.hitS?window.hitS(v,line):v>line};
  var cls=function(p){return p==null?'n':p>=60?'g':p>=40?'y':'r'};
  var f1=function(x){return (Math.round(x*10)/10).toFixed(1)};
  function tile(arr,line,sel){if(!arr.length)return'<div class="n"><b>–</b><em>0/0</em></div>';
    var h=arr.filter(function(v){return over(v,line)}).length,p=Math.round(h/arr.length*100);
    return'<div class="'+cls(p)+(sel?' sel':'')+'"><b>'+h+'/'+arr.length+'</b><em>'+p+'%</em></div>'}
  function pill(lab,arr,line){if(!arr.length)return'<div><span>–</span><small>'+lab+'</small></div>';var a=arr.reduce(function(x,y){return x+y},0)/arr.length;
    return'<div class="'+(over(a,line)?'g':'r')+'">'+f1(a)+'<small>'+lab+'</small></div>'}
  function cards(){
    var D=window.NBAD,box=document.getElementById('plist');if(!D||!box||box.hidden)return;
    var mk=document.querySelector('#mkts .mk.on');var m=mk?mk.dataset.k:'pts';if(!parts(m).every(function(k){return IDX[k]}))return;
    box.querySelectorAll('article.pc[data-id]').forEach(function(c){
      var sp=c.querySelector('.lnbox span');if(!sp)return;var line=parseFloat(sp.textContent);if(isNaN(line))return;
      var key=m+'|'+line+'|'+(window.SIDE||'Over');if(c.dataset.mx===key)return;
      var P=D.players.find(function(p){return p.t+'|'+p.n===c.dataset.id});if(!P||!P.logs)return;
      var g=(D.games||[]).find(function(x){return x.away===P.t||x.home===P.t});var home=g&&g.home===P.t,opp=g?(home?g.away:g.home):null;
      var O=opp&&D.teams?D.teams[opp]:null,k0=parts(m)[0];
      var L=P.logs.map(function(l){return{v:val(l,m),opp:l[9],home:!!l[10]}});var all=L.map(function(x){return x.v});
      var h2h=L.filter(function(x){return x.opp===opp}).map(function(x){return x.v});
      var rk=O&&O.rk?O.rk[k0]:null,dv=O&&O.prk&&O.prk[P.pos]?O.prk[P.pos][k0]:null;
      var gr=c.querySelector('.hit .gr');var grt=gr?gr.textContent.trim():'';
      var rc=rk==null?'n':((window.SIDE==='Under')?(rk<=10?'g':rk<=20?'y':'r'):(rk>=21?'g':rk>=11?'y':'r'));
      var html='<div class="mxw"><div class="mxl"><span>'+(opp?'vs '+opp:'Def')+'</span><span>Season</span><span>H2H</span><span>L5</span><span>L10</span><span>L20</span></div>'
        +'<div class="mxt"><div class="'+rc+'" title="'+(dv!=null?'DvP #'+dv:'')+'"><b>'+(rk!=null?'#'+rk:'–')+'</b><em>'+(grt||'def rk')+'</em></div>'
        +tile(all,line)+tile(h2h,line)+tile(all.slice(-5),line)+tile(all.slice(-10),line,true)+tile(all.slice(-20),line)+'</div>'
        +'<div class="mxa">'+pill('L5',all.slice(-5),line)+pill('L10',all.slice(-10),line)+pill(home?'Home':'Away',L.filter(function(x){return x.home===home}).map(function(x){return x.v}),line)+pill(opp?'vs '+opp:'H2H',h2h,line)+'</div></div>';
      var old=c.querySelector('.mxwrap');if(old)old.remove();var w=document.createElement('div');w.className='mxwrap';w.innerHTML=html;
      var hit=c.querySelector('.hit');(hit||c.querySelector('.ph')).after(w);c.dataset.mx=key;
    })
  }
  var HIT=/(^|\b)(hit|l5|l10|l15|l20|h2h)(\b|$)/i;
  function pct(t){t=t.trim();var m=t.match(/^(\d{1,3}(?:\.\d+)?)%$/);if(m)return +m[1];m=t.match(/^(\d+)\s*\/\s*(\d+)$/);if(m&&+m[2]>0)return 100*m[1]/m[2];return null}
  function heat(){
    document.querySelectorAll('table').forEach(function(tb){var ths=tb.querySelectorAll('thead th, tr:first-child th');if(!ths.length)return;var cols=[];
      ths.forEach(function(th,i){if(HIT.test(th.textContent))cols.push(i)});if(!cols.length)return;
      tb.querySelectorAll('tr').forEach(function(tr){cols.forEach(function(i){var td=tr.children[i];if(!td||td.tagName!=='TD'||td.dataset.hx===td.textContent)return;td.dataset.hx=td.textContent;
        td.classList.remove('mxh-g','mxh-y','mxh-r');var v=pct(td.textContent);if(v==null)return;td.classList.add(v>=60?'mxh-g':v>=40?'mxh-y':'mxh-r')})})});
    document.querySelectorAll('.prgrid>div').forEach(function(d){var l=d.querySelector('span'),b=d.querySelector('b');if(!l||!b||d.dataset.hx===b.textContent)return;d.dataset.hx=b.textContent;
      d.classList.remove('mxh-g','mxh-y','mxh-r');if(!/^(l5|l10|l15|l20)$/i.test(l.textContent.trim()))return;var v=pct(b.textContent);if(v==null)return;d.classList.add(v>=60?'mxh-g':v>=40?'mxh-y':'mxh-r')})
  }
  function chartUp(){var a=document.querySelector('#profout .pavg'),c=document.getElementById('pfch');if(!a||!c)return;
    var h=document.getElementById('mxbars');if(!h||h.previousElementSibling!==a){if(h)h.remove();h=document.createElement('div');h.id='mxbars';a.after(h)}
    var bars=c.querySelector('.lbars');if(bars){var sec=bars.closest('.chc');h.innerHTML='';h.appendChild(sec)}}
  var TC={ATL:['#e03a3e','#fdb927'],BOS:['#007a33','#ba9653'],BKN:['#3a3f47','#ffffff'],CHA:['#00788c','#1d1160'],CHI:['#ce1141','#000000'],CLE:['#860038','#fdbb30'],DAL:['#00538c','#b8c4ca'],DEN:['#0e2240','#fec524'],
    DET:['#c8102e','#1d42ba'],GSW:['#1d428a','#ffc72c'],GS:['#1d428a','#ffc72c'],HOU:['#ce1141','#c4ced4'],IND:['#002d62','#fdbb30'],LAC:['#c8102e','#1d428a'],LAL:['#552583','#fdb927'],MEM:['#5d76a9','#12173f'],MIA:['#98002e','#f9a01b'],
    MIL:['#00471b','#eee1c6'],MIN:['#0c2340','#78be20'],NO:['#0c2340','#c8aa76'],NOP:['#0c2340','#c8aa76'],NY:['#006bb6','#f58426'],NYK:['#006bb6','#f58426'],OKC:['#007ac1','#ef3b24'],ORL:['#0077c0','#c4ced4'],PHI:['#006bb6','#ed174c'],
    PHX:['#1d1160','#e56020'],POR:['#e03a3e','#000000'],SAC:['#5a2d81','#63727a'],SA:['#4a5058','#c4ced4'],SAS:['#4a5058','#c4ced4'],TOR:['#ce1141','#000000'],UTAH:['#002b5c','#f9a01b'],UTA:['#002b5c','#f9a01b'],WSH:['#002b5c','#e31837'],WAS:['#002b5c','#e31837']};
  function teamOf(el){var c=el.closest('[data-id]');if(c&&c.dataset.id.indexOf('|')>0)return c.dataset.id.split('|')[0];
    var r=el.closest('[data-pid]');if(r&&r.dataset.pid.indexOf('|')>0)return r.dataset.pid.split('|')[0];
    if(el.classList.contains('pfav')){var p=document.querySelector('.pfh p');if(p)return p.textContent.split('·')[0].trim()}return null}
  function badges(){
    document.querySelectorAll('.av[data-pk],.pav[data-pk],.pfav[data-pk]').forEach(function(el){
      if(el.querySelector('img')||/url\(/.test(el.getAttribute('style')||''))return;
      var t=teamOf(el);if(!t||t.length>4)return;if(el.dataset.mxb===t&&el.textContent===t)return;
      var cols=(el.getAttribute('style')||'').match(/#[0-9a-f]{3,6}\b/gi)||[];var sp=(el.dataset.pk||'').split('|')[0],tc=sp==='nba'?TC[t]:null;var c1=el.dataset.mxc1||(tc?tc[0]:null)||cols[0]||'#2a2f38',c2=el.dataset.mxc2||(tc?tc[1]:null)||cols[1]||'#ffffff';
      var hx=c1.replace('#','');if(hx.length===3)hx=hx.split('').map(function(x){return x+x}).join('');var lum=(parseInt(hx.substr(0,2),16)*.3+parseInt(hx.substr(2,2),16)*.59+parseInt(hx.substr(4,2),16)*.11)||0;if(lum<20)c1='#3a3f47';el.dataset.mxc1=c1;el.dataset.mxc2=c2;el.dataset.mxb=t;el.classList.add('mxbadge');
      el.style.background=c1;el.style.boxShadow='inset 0 -3px 0 '+c2;el.textContent=t})
  }
  function tidy(){var pc=document.getElementById('pcount');if(pc&&/\(edit/.test(pc.textContent)){var n=pc.textContent.match(/^\d+/);pc.textContent=(n?n[0]+' players':'')+' with a posted line'}}
  function run(){try{cards()}catch(e){}try{heat()}catch(e){}try{chartUp()}catch(e){}try{badges()}catch(e){}try{tidy()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true});
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content='#0e1014';
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
