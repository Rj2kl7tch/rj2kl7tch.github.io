import re,sys
L=open(sys.argv[1]).read();N=open(sys.argv[2]).read()
pat=re.compile(r'(<script type="application/json" id="([^"]+)">)(.*?)(</script>)',re.S)
live={m.group(2):m.group(3) for m in pat.finditer(L)}
SKIP={'oddsdata','topdata','teamdata','msdata','nhldata'};ch=[]
def rep(m):
    k=m.group(2)
    if k in live and k not in SKIP and live[k]!=m.group(3):ch.append(k);return m.group(1)+live[k]+m.group(4)
    return m.group(0)
N=pat.sub(rep,N);open(sys.argv[2],'w').write(N);print('merged',ch)
