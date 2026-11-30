/* RJ2KLTCH player photos (beta). One component for the whole site.
   Any element with data-pk="<sport>|<player name>" (an initials avatar) gets the player's photo laid over it when one is known.
   Photo sources, kept apart from the stats:
     1) ../data/playerimg.json  {"nba":{"<player name>":{"u":"https://…","c":"credit / license"}},"nfl":{…},"nhl":{…}}
     2) a list imported on this device (Settings → Player photos), same shape
     3) photos uploaded on this device (stored in IndexedDB, resized to 320×320)
   If there is no photo, or it fails to load, the initials stay; a failed URL is skipped for the rest of the visit. */
(function(){
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b\.?/g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
const key=(sp,n)=>sp+'|'+norm(n);
const M={},LOCAL={},UP={},BAD=new Set();let ready=false;
function addMap(src,into){for(const sp of['nba','nfl','nhl'])for(const [n,v] of Object.entries((src||{})[sp]||{})){const u=typeof v==='string'?v:(v&&v.u);if(u&&/^https:\/\//.test(u))into[key(sp,n)]={u,c:(v&&v.c)||''}}}
try{addMap(JSON.parse(localStorage.getItem('pimg_list')||'{}'),LOCAL)}catch(e){}
/* uploads: IndexedDB */
let DB=null;
function db(){return DB||(DB=new Promise((ok,no)=>{try{const r=indexedDB.open('rjphotos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}}))}
async function loadUploads(){try{const d=await db();await new Promise(ok=>{const t=d.transaction('p').objectStore('p').openCursor();t.onsuccess=e=>{const c=e.target.result;if(c){UP[c.key]=URL.createObjectURL(c.value);c.continue()}else ok()};t.onerror=()=>ok()})}catch(e){}}
function src(pk){if(!pk)return null;let [sp,...r]=pk.split('|');if(sp==='?')sp=(document.getElementById('sportsel')||{}).value||'nba';const k=key(sp,r.join('|'));if(UP[k])return{u:UP[k],c:'Your photo',k};const v=LOCAL[k]||M[k];return v&&!BAD.has(v.u)?Object.assign({k},v):null}
function hydrate(root){(root||document).querySelectorAll('[data-pk]').forEach(el=>{const s=src(el.dataset.pk),cur=el.querySelector(':scope > img.pimg');
  if(!s){if(cur)cur.remove();el.classList.remove('hasimg');return}if(cur&&cur.dataset.u===s.u)return;if(cur)cur.remove();
  const im=new Image();im.className='pimg';im.alt='';im.decoding='async';im.loading='lazy';im.referrerPolicy='no-referrer';im.dataset.u=s.u;
  im.onload=()=>{el.classList.add('hasimg');if(s.c)el.title=s.c;const cr=el.closest('.pfph')&&el.closest('.pfph').querySelector('.pfcred');if(cr)cr.textContent=s.c==='Your photo'?'':s.c};im.onerror=()=>{BAD.add(s.u);im.remove();el.classList.remove('hasimg')};im.src=s.u;el.appendChild(im)})}
let t=null;const mo=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>hydrate(),60)});
Promise.all([fetch('../data/playerimg.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>addMap(j,M)).catch(()=>{}),loadUploads()]).then(()=>{ready=true;hydrate();mo.observe(document.body,{childList:true,subtree:true})});

/* resize an uploaded file to a 320x320 face crop (top-weighted) */
function toSquare(file){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const S=320,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),m=Math.min(img.width,img.height),sx=(img.width-m)/2,sy=Math.max(0,(img.height-m)*.2);
  x.drawImage(img,sx,sy,m,m,0,0,S,S);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('resize failed')),'image/jpeg',.88)};img.onerror=()=>no(new Error('not an image'));img.src=u})}
async function upload(sp,name,file){const b=await toSquare(file),k=key(sp,name),d=await db();await new Promise((ok,no)=>{const tx=d.transaction('p','readwrite');tx.objectStore('p').put(b,k);tx.oncomplete=ok;tx.onerror=()=>no(tx.error)});if(UP[k])URL.revokeObjectURL(UP[k]);UP[k]=URL.createObjectURL(b);hydrate()}
async function removeUpload(sp,name){const k=key(sp,name);try{const d=await db();await new Promise(ok=>{const tx=d.transaction('p','readwrite');tx.objectStore('p').delete(k);tx.oncomplete=ok;tx.onerror=ok})}catch(e){}if(UP[k]){URL.revokeObjectURL(UP[k]);delete UP[k]}hydrate()}
/* import a list: CSV "sport,player,url,credit" (header optional) or JSON in the playerimg.json shape */
function importList(text){let obj={nba:{},nfl:{},nhl:{}},n=0,skip=0;text=String(text||'').trim();
  if(text.startsWith('{')){try{const j=JSON.parse(text);for(const sp of['nba','nfl','nhl'])for(const [p,v] of Object.entries(j[sp]||{})){const u=typeof v==='string'?v:v&&v.u;if(u&&/^https:\/\//.test(u)){obj[sp][p]={u,c:(v&&v.c)||''};n++}else skip++}}catch(e){return{n:0,skip:0,err:'That JSON could not be read.'}}}
  else text.split(/\r?\n/).forEach(l=>{const c=l.split(',').map(x=>x.trim().replace(/^"|"$/g,''));if(c.length<3||/^sport$/i.test(c[0]))return;const sp=c[0].toLowerCase(),u=c[2];
    if(!['nba','nfl','nhl'].includes(sp)||!/^https:\/\//.test(u)){skip++;return}obj[sp][c[1]]={u,c:c.slice(3).join(',')};n++});
  let cur={};try{cur=JSON.parse(localStorage.getItem('pimg_list')||'{}')}catch(e){}for(const sp of['nba','nfl','nhl'])cur[sp]=Object.assign(cur[sp]||{},obj[sp]);
  try{localStorage.setItem('pimg_list',JSON.stringify(cur))}catch(e){return{n:0,skip,err:'This device ran out of space for the list.'}}
  for(const k in LOCAL)delete LOCAL[k];addMap(cur,LOCAL);hydrate();return{n,skip}}
function clearList(){try{localStorage.removeItem('pimg_list')}catch(e){}for(const k in LOCAL)delete LOCAL[k];hydrate()}
function exportList(){let cur={};try{cur=JSON.parse(localStorage.getItem('pimg_list')||'{}')}catch(e){}return JSON.stringify({nba:cur.nba||{},nfl:cur.nfl||{},nhl:cur.nhl||{}},null,1)}
const counts=()=>({site:Object.keys(M).length,list:Object.keys(LOCAL).length,uploads:Object.keys(UP).length});
window.PIMG={key,src,hydrate,upload,removeUpload,importList,clearList,exportList,counts,credit:pk=>{const s=src(pk);return s?s.c:''},isReady:()=>ready};

/* uploads from a profile */
document.addEventListener('change',async e=>{const i=e.target.closest&&e.target.closest('[data-upl]');if(!i||!i.files||!i.files[0])return;const [sp,...r]=i.dataset.upl.split('|');
  try{await upload(sp,r.join('|'),i.files[0])}catch(err){alert&&console.warn(err)}i.value=''});
/* Settings card */
function settingsCard(){const pg=document.getElementById('pg-settings');if(!pg||document.getElementById('pimgset'))return;const c=counts();const d=document.createElement('section');d.id='pimgset';d.className='dk2';
  d.innerHTML=`<h3>Player photos</h3><p class="mu">Photos come from a list of image URLs kept apart from the stats. Use URLs from a source you're licensed to use (for example a paid headshot feed) or your own photos. Players without a photo keep their initials.</p>
   <p class="mu" id="pimgct">Site list: ${c.site} · this device's list: ${c.list} · your uploads: ${c.uploads}</p>
   <textarea id="pimgin" rows="5" placeholder="sport,player,url,credit&#10;nba,Player Name,https://…/photo.png,Licensed from …"></textarea>
   <div class="pimgb"><button type="button" class="btn" id="pimgimp">Import list</button><button type="button" class="btn alt" id="pimgexp">Copy list as JSON</button><button type="button" class="btn alt" id="pimgclr">Clear this device's list</button></div><p class="mu" id="pimgmsg"></p>
   <p class="note">Only https links are accepted. A link that fails to load is skipped and the initials show instead. To put the list on the site for everyone, the JSON goes in data/playerimg.json.</p>`;
  pg.appendChild(d);const msg=t=>{d.querySelector('#pimgmsg').textContent=t;const c2=counts();d.querySelector('#pimgct').textContent=`Site list: ${c2.site} · this device's list: ${c2.list} · your uploads: ${c2.uploads}`};
  d.querySelector('#pimgimp').onclick=()=>{const r=importList(d.querySelector('#pimgin').value);msg(r.err||`Imported ${r.n} photo link${r.n===1?'':'s'}${r.skip?`, skipped ${r.skip} (not https or unknown sport)`:''}.`)};
  d.querySelector('#pimgexp').onclick=async()=>{const t=exportList();try{await navigator.clipboard.writeText(t);msg('Copied.')}catch(e){d.querySelector('#pimgin').value=t;msg('Copy blocked here, so the JSON is in the box above.')}};
  d.querySelector('#pimgclr').onclick=()=>{clearList();msg('Cleared.')}}
addEventListener('hashchange',()=>{if(location.hash==='#settings')setTimeout(settingsCard,50)});if(location.hash==='#settings')setTimeout(settingsCard,300);
})();
