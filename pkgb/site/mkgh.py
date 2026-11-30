# Turn the artifact page into a standalone page for GitHub Pages
import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src).read()
s=s.replace('<meta name="claude:viewport-fit-sides" content="cover">','',1)
head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="description" content="Daily Sports Research by RJ2KL7TCH: NBA, NFL and NHL props, matchups, simulators and records."><style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
open(dst,'w').write(head+s+'</body></html>')
