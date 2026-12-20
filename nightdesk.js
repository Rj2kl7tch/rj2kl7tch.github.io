/* RJ2KL7TCH Night desk: side-menu icons + home section tags for the layout */
(function(){
  function loadArenaTheme(){
    if(document.querySelector('link[data-rjhq-arena]'))return;
    var link=document.createElement('link');
    link.rel='stylesheet';
    link.href='sports-arena.css?v=2';
    link.setAttribute('data-rjhq-arena','');
    document.head.appendChild(link);
  }

  function loadResearchPolish(){
    if(document.querySelector('link[data-rjhq-research]'))return;
    var link=document.createElement('link');
    link.rel='stylesheet';
    link.href='research-enhance.css?v=1';
    link.setAttribute('data-rjhq-research','');
    document.head.appendChild(link);
  }
  var KEYS=[['top opportunities','top'],['game center','games'],['matchup','match'],['trending','trend'],['research feed','feed']];
  function icons(){
    var top=document.getElementById('rjtop');if(!top)return;
    top.querySelectorAll('button[data-g]').forEach(function(b){
      if(b.querySelector('svg'))return;
      var src=document.querySelector('#rjbar [data-g="'+b.dataset.g+'"] svg,#rjmore [data-g="'+b.dataset.g+'"] svg');
      if(src){var s=src.cloneNode(true);s.setAttribute('aria-hidden','true');b.insertBefore(s,b.firstChild)}
    });
  }
  function tag(){
    document.querySelectorAll('.dash>section.dk').forEach(function(s){
      if(s.dataset.nd)return;var h=s.querySelector('h3');if(!h)return;var t=h.textContent.trim().toLowerCase();
      for(var i=0;i<KEYS.length;i++)if(t.indexOf(KEYS[i][0])===0){s.dataset.nd=KEYS[i][1];break}
    });
  }
  function run(){loadArenaTheme();loadResearchPolish();icons();tag()}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})})
    .observe(document.body,{childList:true,subtree:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
