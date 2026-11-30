# Usage: python3 getpick.py live_page.html  -> writes pickhist.json from the history embedded in the live page
import re,sys,json
h=open(sys.argv[1],encoding='utf-8').read()
m=re.search(r'<script type="application/json" id="pickhist">(.*?)</script>',h,re.S)
d=json.loads(m.group(1).replace('<\\/','</')) if m else []
json.dump(d,open('pickhist.json','w'),separators=(',',':'));print(len(d),'history entries')
