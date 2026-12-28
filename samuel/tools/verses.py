# python3 -I tools/verses.py 1Sam.xml content.js
# Replaces {{chapter:verse words}} with the same words, vocalized, from the Westminster Leningrad Codex (npm: morphhb, wlc/1Sam.xml).
# Fails if the words are not in that verse. The divine name is written as he + apostrophe.
import sys,re
import xml.etree.ElementTree as E
NS='{http://www.bibletechnologies.net/2003/OSIS/namespace}'
bare=lambda s:re.sub('[\u0591-\u05c7]','',s)
V={}
for v in E.parse(sys.argv[1]).iter(NS+'verse'):
    b,c,n=v.get('osisID').split('.')
    ws=[]
    for w in v.findall(NS+'w'):
        t=re.sub('[\u0591-\u05af\u05bd]','',(w.text or '').replace('/',''))
        if bare(t).endswith('יהוה'):
            pre=bare(t)[:-4]; t=(t[:t.index('י')] if pre else '')+"ה'"
        ws.append(t)
    V[c+':'+n]=ws
def sub(m):
    ref,want=m.group(1),m.group(2).split()
    ws=V[ref]; b=[bare(x) for x in ws]
    for i in range(len(b)):
        if b[i:i+len(want)]==want: return ' '.join(ws[i:i+len(want)]).replace("'","\\'")
    raise SystemExit(f'not in {ref}: {m.group(2)}\n{b}')
p=sys.argv[2]; s=open(p,encoding='utf-8').read()
s=re.sub(r'\{\{(\d+:\d+) (.+?)\}\}',lambda m:sub(re.match(r'(\S+) (.+)',m.group(1)+' '+m.group(2).replace("\\'","'"))),s)
open(p,'w',encoding='utf-8').write(s)
