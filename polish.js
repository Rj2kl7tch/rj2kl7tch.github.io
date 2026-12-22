/* RJ2KLTCH pro board polish: puts each props page's bet-type toggle on the title row,
   and keeps team badges readable (white text needs 4.5 to 1 on the team color). */
(function(){
  function rows(){
    document.querySelectorAll('.gptog').forEach(function(t){
      if(t.parentElement&&t.parentElement.classList.contains('pxrow'))return;
      var p=t.previousElementSibling,h=null;
      if(p&&p.tagName==='H1')h=p;else if(p&&p.id==='phead')h=p.querySelector('h1');
      if(!h)return;var r=document.createElement('div');r.className='pxrow';h.before(r);r.appendChild(h);r.appendChild(t);
    })
  }
  function lum(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(function(x){return x+x}).join('');
    return[0,2,4].map(function(i){var c=parseInt(h.substr(i,2),16)/255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)}).reduce(function(a,c,i){return a+c*[.2126,.7152,.0722][i]},0)}
  function hex(c){var m=String(c).match(/\d+/g);if(!m||m.length<3)return null;return'#'+m.slice(0,3).map(function(x){return('0'+(+x).toString(16)).slice(-2)}).join('')}
  function darken(h){var n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;for(var i=0;i<20&&1.05/(lum('#'+[r,g,b].map(function(x){return('0'+x.toString(16)).slice(-2)}).join(''))+.05)<4.5;i++){r=Math.round(r*.92);g=Math.round(g*.92);b=Math.round(b*.92)}
    return'#'+[r,g,b].map(function(x){return('0'+x.toString(16)).slice(-2)}).join('')}
  function badges(){
    document.querySelectorAll('.mxbadge').forEach(function(el){if(el.dataset.pc===el.style.backgroundColor)return;
      var h=hex(el.style.backgroundColor);if(!h){el.dataset.pc=el.style.backgroundColor;return}
      if(1.05/(lum(h)+.05)<4.5){el.style.backgroundColor=darken(h)}el.dataset.pc=el.style.backgroundColor})
  }
  function run(){try{rows()}catch(e){}try{badges()}catch(e){}}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
