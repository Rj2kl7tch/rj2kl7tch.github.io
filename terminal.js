/* RJBETZ_HQ Stat terminal (preview look): prompt line under the header and green/amber/red hit-rate cells. */
(function(){
  var $=function(id){return document.getElementById(id)};
  var NAMES={home:'today',nhome:'today',nhhome:'today',props:'props',nprops:'props',nhprops:'props',find:'find_a_play',three:'tonights_3',brief:'briefing',start:'start_here',
    game:'game_pages',gsim:'game_sim',matchups:'matchups',nmatch:'matchups',nhmatch:'matchups',player:'player',dvp:'defense_vs_pos',parlay:'my_parlay',settings:'settings'};
  function path(){var h=(location.hash||'#home').slice(1).split(/[?&]/)[0]||'home';var sp=($('sportsel')||{}).value||'nba';
    return sp+'/'+(NAMES[h]||h.replace(/[^a-z0-9_-]/gi,'').toLowerCase())}
  function clock(){return new Date().toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',second:'2-digit'})+' ET'}
  function prompt(){
    var hd=$('rjhd');if(!hd)return;var p=$('tprompt');
    if(!p){p=document.createElement('div');p.id='tprompt';p.className='tprompt';p.setAttribute('aria-hidden','true');
      p.innerHTML='<span class="tp-host">RJBETZ_HQ</span><span class="tp-gt">&gt;</span><span class="tp-path"></span><i class="tp-cur"></i><span class="tp-clk"></span>';
      hd.after(p);setInterval(function(){var c=p.querySelector('.tp-clk');if(c)c.textContent=clock()},1000)}
    p.querySelector('.tp-path').textContent=path();p.querySelector('.tp-clk').textContent=clock();
  }
  var HIT=/(^|\b)(hit|l5|l10|l15|l20|h2h|szn|season)(\b|$)/i;
  function pct(t){t=t.trim();var m=t.match(/^(\d{1,3}(?:\.\d+)?)%$/);if(m)return +m[1];m=t.match(/^(\d+)\s*\/\s*(\d+)$/);if(m&&+m[2]>0)return 100*m[1]/m[2];return null}
  function colorTables(){
    document.querySelectorAll('table').forEach(function(tb){
      var ths=tb.querySelectorAll('thead th, tr:first-child th');if(!ths.length)return;
      var cols=[];ths.forEach(function(th,i){if(HIT.test(th.textContent))cols.push(i)});if(!cols.length)return;
      tb.querySelectorAll('tbody tr, tr').forEach(function(tr){var tds=tr.children;
        cols.forEach(function(i){var td=tds[i];if(!td||td.tagName!=='TD'||td.dataset.tc===td.textContent)return;td.dataset.tc=td.textContent;
          td.classList.remove('t-g','t-y','t-r');if(td.querySelector('.g,.y,.r,[style*="color"]'))return;
          var v=pct(td.textContent);if(v==null)return;td.classList.add(v>=60?'t-g':v>=40?'t-y':'t-r')})})
    })
  }
  function colorPairs(){
    document.querySelectorAll('.prgrid>div,.hstats>div,.kpi').forEach(function(d){
      var l=d.querySelector('span'),b=d.querySelector('b');if(!l||!b||b.dataset.tc===b.textContent)return;b.dataset.tc=b.textContent;
      b.classList.remove('t-g','t-y','t-r');if(!/^(l5|l10|l15|l20|hit.*|h2h|season hit)$/i.test(l.textContent.trim()))return;
      var v=pct(b.textContent);if(v==null)return;b.classList.add(v>=60?'t-g':v>=40?'t-y':'t-r')})
  }
  function run(){prompt();colorTables();colorPairs()}
  var pending=false;
  new MutationObserver(function(){if(pending)return;pending=true;requestAnimationFrame(function(){pending=false;run()})})
    .observe(document.body,{childList:true,subtree:true});
  addEventListener('hashchange',prompt);document.addEventListener('change',function(e){if(e.target&&e.target.id==='sportsel')setTimeout(prompt,0)},true);
  var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#050706';
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
