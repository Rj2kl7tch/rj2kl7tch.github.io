/* RJ2KLTCH "Pro board" (preview look): hit-rate tiles + average pills on NBA prop cards, heat colors on hit-rate cells.
   Every number comes from the site's own data (window.NBAD game logs); nothing is made up. */
(function(){
  var IDX={pts:1,reb:2,ast:3,tpm:4,stl:5,blk:6,tov:7},COMBO={pr:['pts','reb'],pa:['pts','ast'],ra:['reb','ast'],pra:['pts','reb','ast'],stocks:['stl','blk']};
  var parts=function(m){return COMBO[m]||[m]};
  var val=function(l,m){return parts(m).reduce(function(a,k){return a+(+l[IDX[k]]||0)},0)};
  var over=function(v,line){return window.hitS?window.hitS(v,line):v>line};
  var cls=function(p){return p==null?'n':p>=60?'g':p>=40?'y':'r'};
  var f1=function(x){return (Math.round(x*10)/10).toFixed(1)};
  function tile(lab,arr,line,sel){if(!arr.length)return'<div class="n"><small>'+lab+'</small><b>–</b><em>0/0</em></div>';
    var h=arr.filter(function(v){return over(v,line)}).length,p=Math.round(h/arr.length*100);
    return'<div class="'+cls(p)+(sel?' sel':'')+'"><small>'+lab+'</small><b>'+h+'/'+arr.length+'</b><em>'+p+'%</em></div>'}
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
      var html='<div class="mxt"><div class="'+rc+'"><small>'+(opp?'vs '+opp:'DEF')+'</small><b>'+(rk!=null?'#'+rk:'–')+'</b><em>'+(grt?grt+' ':'')+(dv!=null?'DvP #'+dv:'def rank')+'</em></div>'
        +tile('Season',all,line)+tile('H2H',h2h,line)+tile('L5',all.slice(-5),line)+tile('L10',all.slice(-10),line,true)+tile('L20',all.slice(-20),line)+'</div>'
        +'<div class="mxa">'+pill('L5',all.slice(-5),line)+pill('L10',all.slice(-10),line)+pill(home?'Home':'Away',L.filter(function(x){return x.home===home}).map(function(x){return x.v}),line)+pill(opp?'vs '+opp:'H2H',h2h,line)+'</div>';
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
  function run(){try{cards()}catch(e){}try{heat()}catch(e){}try{chartUp()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true});
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content='#1e3cff';
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
