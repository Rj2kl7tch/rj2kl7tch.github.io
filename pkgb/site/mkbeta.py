# Turn a built single-file page into the beta layout: beta/index.html (markup + styles + small loader),
# beta/js/*.js (the app scripts, cache-friendly), data read at runtime from ../data/*.json (written by the scheduled tasks).
# usage: python3 mkbeta.py <built index.html> <repo clone dir>
import re, sys, os, hashlib, json
src,repo=sys.argv[1],sys.argv[2];h=open(src).read()
bdir=os.path.join(repo,'beta');jdir=os.path.join(bdir,'js');os.makedirs(jdir,exist_ok=True)
for f in os.listdir(jdir):os.remove(os.path.join(jdir,f))
ids=[]
def dj(m):ids.append(m.group(1));return ''
h=re.sub(r'<script type="application/json" id="([^"]+)">.*?</script>\n?',dj,h,flags=re.S)
js=[]
def sj(m):
    code=m.group(1);k=hashlib.md5(code.encode()).hexdigest()[:8];fn=f'{len(js):02d}-{k}.js';open(os.path.join(jdir,fn),'w').write(code);js.append('js/'+fn);return ''
h=re.sub(r'<script>(.*?)</script>\n?',sj,h,flags=re.S)
VER=hashlib.md5('|'.join(js).encode()).hexdigest()[:10];open(os.path.join(bdir,'ver.txt'),'w').write(VER)
loader=f'''<div id="bootmsg" style="position:fixed;inset:0;display:grid;place-items:center;background:#050B14;color:#8D9BAD;font:600 15px Inter,system-ui,sans-serif;z-index:999"><div style="text-align:center"><div style="font-weight:900;letter-spacing:.12em;color:#FF8A00;margin-bottom:10px">RJ2KLTCH SPORTS RESEARCH</div><div id="bootst">Loading research data…</div></div></div>
<script>
(async()=>{{try{{const v=(await (await fetch('ver.txt?t='+Date.now(),{{cache:'no-store'}})).text()).trim();if(/^[a-f0-9]{{10}}$/.test(v)&&v!=='{VER}'&&!location.search.includes('v='+v)){{location.replace(location.pathname+'?v='+v+location.hash);return}}}}catch(_){{}}
 const D={json.dumps(ids)},J={json.dumps(js)},st=document.getElementById('bootst');
 const T=await Promise.all(D.map(id=>fetch('../data/'+id+'.json',{{cache:'no-cache'}}).then(r=>r.ok?r.text():'').catch(()=>'')));
 T.forEach((t,i)=>{{const s=document.createElement('script');s.type='application/json';s.id=D[i];s.textContent=t||'{{}}';document.body.appendChild(s)}});
 window.__dataMissing=D.filter((d,i)=>!T[i]);st.textContent='Loading tools…';
 for(const f of J){{await new Promise(ok=>{{const s=document.createElement('script');s.src=f;s.onload=ok;s.onerror=()=>{{console.error('failed',f);ok()}};document.body.appendChild(s)}})}}
 const b=document.getElementById('bootmsg');if(b)b.remove();try{{dispatchEvent(new HashChangeEvent('hashchange'))}}catch(_){{}}}})();
</script>'''
h=h.replace('</body>',loader+'\n</body>') if '</body>' in h else h+loader
h=h.replace('<head>','<head><meta name="robots" content="noindex">',1)
open(os.path.join(bdir,'index.html'),'w').write(h)
print('beta page',len(h)//1024,'KB ·',len(js),'scripts ·',len(ids),'data files')
