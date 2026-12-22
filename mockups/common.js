/* Shared helpers for the three design mockups (real site data in data.js). */
(function(){
var TC={ATL:['#c8102e','#fdb927'],BOS:['#007a33','#ba9653'],BKN:['#3a3f47','#ffffff'],CHA:['#00788c','#1d1160'],CHI:['#ce1141','#000000'],CLE:['#860038','#fdbb30'],DAL:['#00538c','#b8c4ca'],DEN:['#0e2240','#fec524'],
 DET:['#c8102e','#1d42ba'],GS:['#1d428a','#ffc72c'],GSW:['#1d428a','#ffc72c'],HOU:['#ce1141','#c4ced4'],IND:['#002d62','#fdbb30'],LAC:['#c8102e','#1d428a'],LAL:['#552583','#fdb927'],MEM:['#5d76a9','#12173f'],MIA:['#98002e','#f9a01b'],
 MIL:['#00471b','#eee1c6'],MIN:['#0c2340','#78be20'],NO:['#0c2340','#c8aa76'],NY:['#006bb6','#f58426'],OKC:['#007ac1','#ef3b24'],ORL:['#0077c0','#c4ced4'],PHI:['#006bb6','#ed174c'],PHX:['#1d1160','#e56020'],POR:['#c8102e','#000000'],
 SAC:['#5a2d81','#63727a'],SA:['#4a5058','#c4ced4'],TOR:['#ce1141','#000000'],UTAH:['#002b5c','#f9a01b'],WSH:['#002b5c','#e31837']};
var M=window.MK={};
M.tc=function(t){return TC[t]||['#3a3f47','#fff']};
M.pct=function(h){return h&&h[1]?Math.round(h[0]/h[1]*100):null};
M.tone=function(p){return p==null?'n':p>=60?'g':p>=40?'y':'r'};
M.rkTone=function(r){return r==null?'n':r>=21?'g':r>=11?'y':'r'};
M.odds=function(x){return x==null?'–':(x>0?'+':'')+x};
M.ini=function(n){var p=n.replace(/[.']/g,'').split(' ');return (p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase()};
M.last=function(n){var p=n.split(' ');return p.length>1?p[0][0]+'. '+p.slice(1).join(' '):n};
M.badge=function(t,cls){var c=M.tc(t);return '<span class="tb '+(cls||'')+'" style="background:'+c[0]+';--tb2:'+c[1]+'">'+t+'</span>'};
M.esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
M.md=function(d){var p=String(d).split('-');return +p[0]+'/'+ +p[1]};
/* bar chart: values with numbers, dashed line at the prop line, labels under */
M.bars=function(L,line,o){o=o||{};var W=o.w||340,H=o.h||120,top=o.top||16,bot=o.bot||(o.labels?28:4),n=L.length,gap=o.gap||3,bw=(W-gap*(n-1))/n;
 var mx=Math.max(line*1.35,Math.max.apply(null,L.map(function(x){return x.v}))*1.08,1),y=function(v){return top+(H-top-bot)*(1-v/mx)};
 var g='';L.forEach(function(x,i){var bx=i*(bw+gap),yy=y(x.v),h=Math.max(2,H-bot-yy),ok=x.v>line;
  g+='<rect x="'+bx.toFixed(1)+'" y="'+(H-bot-h).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="'+(o.rx==null?2:o.rx)+'" class="'+(ok?'bo':'bu')+'"/>';
  g+='<text x="'+(bx+bw/2).toFixed(1)+'" y="'+((o.inside&&h>16)?(H-bot-h+12):(H-bot-h-4)).toFixed(1)+'" class="bv'+(o.inside&&h>16?' in':'')+'" text-anchor="middle">'+(Number.isInteger(x.v)?x.v:x.v.toFixed(1))+'</text>';
  if(o.labels){g+='<text x="'+(bx+bw/2).toFixed(1)+'" y="'+(H-bot+12)+'" class="bl" text-anchor="middle">'+(x.home?'':'@')+x.opp+'</text><text x="'+(bx+bw/2).toFixed(1)+'" y="'+(H-bot+23)+'" class="bd" text-anchor="middle">'+M.md(x.d)+'</text>'}});
 var ly=y(line);g+='<line x1="0" x2="'+W+'" y1="'+ly.toFixed(1)+'" y2="'+ly.toFixed(1)+'" class="bline"/>';
 if(o.lineTag)g+='<rect x="'+(W-34)+'" y="'+(ly-8).toFixed(1)+'" width="34" height="16" rx="3" class="ltag"/><text x="'+(W-17)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="middle" class="ltt">'+line+'</text>';
 return '<svg class="bars" viewBox="0 0 '+W+' '+H+'" width="100%" preserveAspectRatio="none" role="img" aria-label="Last '+n+' games vs the '+line+' line">'+g+'</svg>'};
M.ico={search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',filter:'<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
 sort:'<svg viewBox="0 0 24 24"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>',star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
 ball:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',chev:'<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
 home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',chart:'<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
 grid:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
 logo:'<svg viewBox="0 0 40 32"><path d="M2 30l7-10v10zM11 30l7-16v16zM20 30l7-24v24zM29 30l9-28v28z"/></svg>'};
M.tabbar=function(on){var T=[['home','Home'],['chart','Props'],['grid','Games'],['book','My Parlay'],['more','More']];
 return '<nav class="tabbar">'+T.map(function(t){return '<span class="'+(t[1]===on?'on':'')+'">'+M.ico[t[0]]+'<i>'+t[1]+'</i></span>'}).join('')+'</nav>'};
})();
(function(){var M=window.MK;
/* heat scale for hit rates, every step keeps white text at 4.5:1 or better */
M.heat=function(p){return p==null?'h-n':p>=80?'h-g3':p>=60?'h-g2':p>=50?'h-g1':p>=40?'h-y':p>=20?'h-r1':'h-r2'};
M.rkHeat=function(r){return r==null?'h-n':r>=25?'h-g3':r>=19?'h-g2':r>=13?'h-y':r>=7?'h-r1':'h-r2'};
M.gradeHeat=function(g){return /^A/.test(g)?'h-g3':/^B/.test(g)?'h-g2':/^C/.test(g)?'h-y':'h-r1'};
M.ord=function(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
M.route=function(R){function go(){var h=(location.hash||'#list').slice(1);document.body.dataset.v=h;(R[h]||R.list)();}addEventListener('hashchange',go);go();};
M.mk=function(p){return p.sh.toLowerCase()};
})();
