/* RJ2KLTCH live prop lines (DraftKings, Fanatics when posted) from SportsGameOdds.
   data/sgoprops.json is refreshed twice a day by the "Live prop lines" GitHub Action.
   1) Renders the "DK lines" page (#dklines).
   2) Feeds tonight's NBA and NFL lines into the player cards, unless lines were pasted on "Paste lines". */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pr=p=>p==null?'–':(p>0?'+'+p:String(p));
const DKL={nba:'https://sportsbook.draftkings.com/leagues/basketball/nba',nfl:'https://sportsbook.draftkings.com/leagues/football/nfl',nhl:'https://sportsbook.draftkings.com/leagues/hockey/nhl'};
const safeLink=u=>{try{const x=new URL(u);return x.protocol==='https:'&&/(^|\.)draftkings\.com$|(^|\.)fanatics(sportsbook)?\.com$/.test(x.hostname)?x.href:''}catch(e){return''}};
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-new Date(t))/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const et=t=>{try{return new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'2-digit'})}catch(e){return''}};
const sport=()=>{const s=$('sportsel');return s&&['nba','nfl','nhl'].includes(s.value)?s.value:'nba'};
let D=null;const UI={g:'',m:'',q:''};

function fresh(){return D&&D.ts&&(Date.now()-new Date(D.ts))/36e5<30}

/* feed the player cards (same reader as the Paste lines page) */
function feed(){if(!fresh()||typeof window.PLPARSE!=='function'||!window.PL)return;
  try{if(localStorage.getItem('plines_text'))return}catch(e){}
  const rows=[];['nba','nfl'].forEach(s=>(D.g[s]||[]).forEach(g=>g.p.forEach(r=>{const b=r.dk||r.fn;if(b&&b[0]!=null)rows.push(`${r.n.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')}, ${r.m}, ${b[0]}`)})));
  if(!rows.length)return;try{const r=window.PLPARSE(rows.join('\n'));window.PL.nba=r.out.nba;window.PL.nfl=r.out.nfl;window.dispatchEvent(new Event('plines'))}catch(e){}}

function render(){const box=$('dklout');if(!box)return;const s=sport();
  if(!D){box.innerHTML='<div class="empty">Loading lines…</div>';return}
  if(!D.ts){box.innerHTML='<div class="empty">Live lines start showing here once the SportsGameOdds key is added to the site.</div>';return}
  const games=(D.g&&D.g[s])||[];
  const head=`<p class="mu">${games.length} game${games.length===1?'':'s'} · updated ${esc(ago(D.ts))} · DraftKings lines. Times are Eastern.</p>`;
  if(!games.length){box.innerHTML=head+`<div class="empty">No ${s.toUpperCase()} player props posted yet for the next slate. Lines refresh around 10:40 AM and 5:40 PM Eastern.</div>`;return}
  if(UI.g&&!games.some(g=>g.id===UI.g))UI.g='';
  const pool=games.filter(g=>!UI.g||g.id===UI.g);
  const mks=[...new Set(games.flatMap(g=>g.p.map(r=>r.m)))].sort();
  if(UI.m&&!mks.includes(UI.m))UI.m='';
  const q=UI.q.trim().toLowerCase();
  const rows=[];pool.forEach(g=>g.p.forEach(r=>{if(UI.m&&r.m!==UI.m)return;if(q&&!r.n.toLowerCase().includes(q))return;rows.push([g,r])}));
  box.innerHTML=head+`<div class="ctl" style="grid-template-columns:1fr 1fr">
    <select id="dklg" aria-label="Game"><option value="">All games</option>${games.map(g=>`<option value="${esc(g.id)}"${g.id===UI.g?' selected':''}>${esc(g.a)} @ ${esc(g.h)} · ${esc(et(g.t))}</option>`).join('')}</select>
    <select id="dklm" aria-label="Market"><option value="">All markets</option>${mks.map(m=>`<option${m===UI.m?' selected':''}>${esc(m)}</option>`).join('')}</select>
    <input id="dklq" class="srch" type="search" placeholder="Search player" value="${esc(UI.q)}" aria-label="Search player" style="grid-column:1/-1"></div>
    <p class="mu">${rows.length} prop${rows.length===1?'':'s'}${rows.length>300?' · showing the first 300':''}. Tap a line to open DraftKings.</p>
    <div class="ptw"><table class="ptab"><thead><tr><th>Player</th><th>Market</th><th>Line</th><th>Over</th><th>Under</th><th>Book</th></tr></thead><tbody>
    ${rows.slice(0,300).map(([g,r])=>{const k=r.dk?'dk':'fn',b=r[k],lk=safeLink((r.lk||{})[k])||(k==='dk'?DKL[s]:'');
      return`<tr><td><b>${esc(r.n)}</b><br><small class="mu">${esc(r.tm||'')} · ${esc(g.a)} @ ${esc(g.h)}</small></td><td>${esc(r.m)}</td><td>${lk?`<a href="${esc(lk)}" target="_blank" rel="noopener"><b>${esc(b[0])}</b></a>`:`<b>${esc(b[0])}</b>`}</td><td>${esc(pr(b[1]))}</td><td>${esc(pr(b[2]))}</td><td>${k==='dk'?'DK':'Fanatics'}</td></tr>`}).join('')}
    </tbody></table></div>`;
  $('dklg').onchange=e=>{UI.g=e.target.value;render()};
  $('dklm').onchange=e=>{UI.m=e.target.value;render()};
  const qi=$('dklq');qi.oninput=e=>{UI.q=e.target.value;clearTimeout(qi._t);qi._t=setTimeout(()=>{render();const n=$('dklq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},250)}}

const run=()=>{if(location.hash==='#dklines')render()};
addEventListener('hashchange',run);const ss=$('sportsel');if(ss)ss.addEventListener('change',()=>{UI.g='';UI.m='';setTimeout(run,80)});
if(window.SGO){D=window.SGO;feed();run()}
else fetch('data/sgoprops.json?v='+Math.floor(Date.now()/6e5),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{D=j||{g:{}};window.SGO=D;feed();run()}).catch(()=>{D={g:{}};run()});
run();
})();
