# Odds-only refresh: put site/odds.json into a published page without rebuilding anything else.
# usage: python3 odds_only.py <live page html> <output html>
import sys,json,re
src,out=sys.argv[1],sys.argv[2]
h=open(src).read()
od=json.dumps(json.load(open('odds.json')),separators=(',',':')).replace('</','<\\/')
pat=re.compile(r'(<script type="application/json" id="oddsdata">)(.*?)(</script>)',re.S)
if not pat.search(h): sys.exit('no oddsdata block in the page')
h=pat.sub(lambda m:m.group(1)+od+m.group(3),h,count=1)
try:
    hh=json.dumps(json.load(open('oddshist.json')),separators=(',',':')).replace('</','<\\/')
    p2=re.compile(r'(<script type="application/json" id="oddshist">)(.*?)(</script>)',re.S)
    if p2.search(h): h=p2.sub(lambda m:m.group(1)+hh+m.group(3),h,count=1)
    else: h=h.replace('<script type="application/json" id="oddsdata">','<script type="application/json" id="oddshist">'+hh+'</script>\n<script type="application/json" id="oddsdata">',1)
except FileNotFoundError: pass
try:
    nn=json.dumps(json.load(open('news.json')),separators=(',',':')).replace('</','<\\/')
    p3=re.compile(r'(<script type="application/json" id="newsdata">)(.*?)(</script>)',re.S)
    if p3.search(h): h=p3.sub(lambda m:m.group(1)+nn+m.group(3),h,count=1)
    else: h=h.replace('<script type="application/json" id="oddsdata">','<script type="application/json" id="newsdata">'+nn+'</script>\n<script type="application/json" id="oddsdata">',1)
except FileNotFoundError: pass
open(out,'w').write(h);print('odds block replaced',len(od),'bytes')
