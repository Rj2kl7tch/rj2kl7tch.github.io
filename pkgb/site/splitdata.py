# Write every embedded data block of a built page (<script type="application/json" id="X">) to <out>/X.json.
# The beta site loads its data from these files. usage: python3 splitdata.py <page.html> <outdir>
import re, sys, os, json
h=open(sys.argv[1]).read();out=sys.argv[2];os.makedirs(out,exist_ok=True);n=0;man=[]
for m in re.finditer(r'<script type="application/json" id="([^"]+)">(.*?)</script>',h,re.S):
    i,t=m.group(1),m.group(2).replace('<\\/','</')
    try: json.loads(t)
    except Exception: continue
    open(os.path.join(out,i+'.json'),'w').write(t);n+=1;man.append(i)
json.dump({'ids':man,'ts':__import__('datetime').datetime.now(__import__('datetime').timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')},open(os.path.join(out,'manifest.json'),'w'))
print('data files',n)
