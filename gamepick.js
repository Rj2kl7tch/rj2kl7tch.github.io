/* Games menu on the NBA, NFL and NHL props pages, TD Finder and Find a play (Dec 26): tick several games instead of one.
   The page's own <select> stays as the source of truth: it is hidden, set to multiple, and gets a normal "change" event,
   so the props lists filter themselves. If this file ever fails to load, the old one-game menu still works. */
(function(){
  var IDS=['pgame','ngame','nhgame','tdg','fgame'],CK='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 4.8 9.2 10 3.2" fill="none" stroke="#04120a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var shut=null,openW=null,at=location.hash;
  function make(sel){
    if(!sel||sel.classList.contains('gpk-src')||!sel.options.length)return;
    if(!sel.multiple){var one=sel.value;sel.multiple=true;sel.value=one}sel.classList.add('gpk-src');
    var w=document.createElement('div');w.className='gpk';
    w.innerHTML='<button type="button" class="gpk-b" aria-haspopup="dialog" aria-expanded="false"><span></span><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5 5 2l3 3M2 9l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
      '<div class="gpk-s" hidden></div><div class="gpk-p" role="dialog" aria-label="Pick games" hidden><div class="gpk-h">Pick games</div><div class="gpk-l"></div><div class="gpk-f"><button type="button" class="gpk-d">Done</button></div></div>';
    sel.after(w);
    var b=w.querySelector('.gpk-b'),s=w.querySelector('.gpk-s'),p=w.querySelector('.gpk-p'),l=w.querySelector('.gpk-l');
    Array.prototype.forEach.call(sel.options,function(o){var r=document.createElement('button');r.type='button';r.className='gpk-o';r.setAttribute('role','checkbox');r.dataset.v=o.value;r.innerHTML='<i>'+CK+'</i><span></span>';r.lastChild.textContent=o.textContent;l.appendChild(r)});
    function sync(){var on=Array.prototype.filter.call(sel.options,function(o){return o.selected&&o.value!=='all'});
      var t=!on.length?sel.options[0].textContent:on.length===1?on[0].textContent:on.length+' games';
      b.firstChild.textContent=t;b.setAttribute('aria-label','Games: '+t);b.classList.toggle('on',on.length>0);
      l.querySelectorAll('.gpk-o').forEach(function(r){r.setAttribute('aria-checked',r.dataset.v==='all'?!on.length:on.some(function(o){return o.value===r.dataset.v}))})}
    function close(focus){if(p.hidden)return;p.hidden=s.hidden=true;b.setAttribute('aria-expanded','false');shut=null;if(focus)b.focus({preventScroll:true})}
    function open(){if(shut)shut();sync();p.hidden=s.hidden=false;b.setAttribute('aria-expanded','true');shut=close;openW=w}
    b.onclick=function(){if(p.hidden)open();else close()};
    s.onclick=function(){close()};w.querySelector('.gpk-d').onclick=function(){close(true)};
    l.onclick=function(e){var r=e.target.closest('.gpk-o');if(!r)return;var all=sel.options[0];
      if(r.dataset.v==='all')Array.prototype.forEach.call(sel.options,function(o){o.selected=o===all});
      else{Array.prototype.forEach.call(sel.options,function(o){if(o.value===r.dataset.v)o.selected=!o.selected});all.selected=false;if(!sel.selectedOptions.length)all.selected=true}
      sel.dispatchEvent(new Event('change',{bubbles:true}))};
    sel.addEventListener('change',sync);
    w.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden){e.stopPropagation();close(true)}});
    sync()}
  IDS.forEach(function(id){make(document.getElementById(id))});
  window.GPICK=make;/* TD Finder and Find a play draw their menu when the page opens */
  document.addEventListener('click',function(e){if(shut&&!openW.contains(e.target))shut()});
  /* new odds arriving re-send this event on the same page: only a real page change closes the menu */
  addEventListener('hashchange',function(){if(location.hash!==at){at=location.hash;if(shut)shut()}});
})();
