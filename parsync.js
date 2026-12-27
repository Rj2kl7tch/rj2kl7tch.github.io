/* My Parlay follows the login: whatever is saved on one device shows on the others signed in with the same email.
   The parlay still lives on the device first (parlay_v1), so it works the same if this can't reach the server.
   `parlay_sync` holds what the server had last time; the difference from that is what this device added, changed or removed. */
(function(){
'use strict';
var URL_='/api/me/parlay',SK='parlay_sync',P=window.PAR;if(!P||!window.fetch||!/(^|\.)rjbetzhq\.com$/.test(location.hostname))return;
var st=function(){try{var s=JSON.parse(localStorage.getItem(SK)||'null');return s&&s.base?s:{u:null,base:{}}}catch(e){return{u:null,base:{}}}};
var sig=function(l){return JSON.stringify([l.line,l.side,l.odds,!!l.oddsUser])};
var by=function(L){var o={};L.forEach(function(l){o[l.k]=l});return o};
var busy=false,again=false,t=null,last=0;
/* what changed here since `base` ({key: signature}) */
function diff(L,base){var h=by(L);return{set:L.filter(function(l){return base[l.k]!==sig(l)}),del:Object.keys(base).filter(function(k){return !h[k]})}}
/* not while an odds box on the parlay page is being typed in: a redraw would lose it */
var typing=function(){var a=document.activeElement,b=document.getElementById('parout');return !!(a&&b&&b.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='checkbox')};
function redraw(){
  document.querySelectorAll('.star[data-sp]').forEach(function(x){x.classList.toggle('on',P.has(x.dataset.sp,x.dataset.id,x.dataset.m))});
  if(location.hash==='#parlay'&&window.NFLH&&window.NFLH.renderParlay){var y=scrollY;try{window.NFLH.renderParlay()}catch(e){}scrollTo(0,y)}}
function take(d,sent,mine){
  P.load();var before=JSON.stringify(P.legs),srv=by(d.legs),out;
  if(d.other)out=d.legs;                                   /* another login on this device: show that login's own parlay */
  else{
    var now=diff(P.legs,sent),chg=by(now.set),gone={};now.del.forEach(function(k){gone[k]=1});   /* tapped while the answer was on its way */
    out=[];P.legs.forEach(function(l){if(chg[l.k])out.push(l);else if(srv[l.k])out.push(sig(l)===sig(srv[l.k])?l:srv[l.k]);else if(mine[l.k])out.push(l)});   /* mine: just sent but not kept there (list full), so it stays on this device */
    var h=by(out);d.legs.forEach(function(l){if(!h[l.k]&&!gone[l.k])out.push(l)})}
  var base={};d.legs.forEach(function(l){base[l.k]=sig(l)});
  P.legs=out;put.call(P);try{localStorage.setItem(SK,JSON.stringify({u:d.u,base:base}))}catch(e){}
  if(JSON.stringify(out)!==before)redraw();
  var left=diff(out,base);return !d.other&&(left.set.length>0||left.del.length>0)}
function sync(){
  clearTimeout(t);if(busy){again=true;return}if(typing()){later(4000);return}
  busy=true;again=false;last=Date.now();P.load();
  var s=st(),ch=diff(P.legs,s.base),post=ch.set.length||ch.del.length,sent={};P.legs.forEach(function(l){sent[l.k]=sig(l)});
  var o={credentials:'same-origin',redirect:'manual',cache:'no-store'};
  if(post||s.u){o.method='POST';o.headers={'Content-Type':'application/json'};o.body=JSON.stringify({u:s.u,set:ch.set,del:ch.del});o.keepalive=true}
  fetch(URL_,o).then(function(r){return r.ok?r.json():null}).then(function(d){busy=false;if(!d||!d.ok||!Array.isArray(d.legs))return;
    if(typing()){later(4000);return}
    var more=take(d,sent,by(ch.set));if(again||(more&&ch.set.length+ch.del.length===0))later(300)}).catch(function(){busy=false})}
function later(ms){clearTimeout(t);t=setTimeout(sync,ms)}
var put=P.save;P.save=function(){put.call(P);later(500)};
addEventListener('storage',function(e){if(e.key===P.K&&!typing()){P.load();redraw()}});         /* another tab on this device */
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){if(t){sync()}}else if(Date.now()-last>3000)sync()});
addEventListener('pageshow',function(e){if(e.persisted)sync()});addEventListener('online',function(){later(500)});
addEventListener('hashchange',function(){if(location.hash==='#parlay'&&Date.now()-last>3000)sync()});
setInterval(function(){if(location.hash==='#parlay'&&document.visibilityState==='visible')sync()},30000);
later(400);
window.PARSYNC={sync:sync};
})();
