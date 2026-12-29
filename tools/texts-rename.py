"""hernoem.py <mapping.json>: {old English: [new English, new Dutch]} in every tr() of src, and in nl.json."""
import json,sys,subprocess,re
M=json.load(open(sys.argv[1])); files=[f for f in subprocess.run("grep -rlE \"tr(Count)?\\(\" src --include=*.ts --include=*.tsx",shell=True,capture_output=True,text=True).stdout.split() if '__tests__' not in f]
q=lambda s: "'"+s.replace("\\","\\\\").replace("'","\\'")+"'"
hits={k:0 for k in M}
for f in files:
    s=o=open(f).read()
    for k,(e,_) in M.items():
        n=s.count(q(k)); hits[k]+=n
        if n and e!=k: s=s.replace(q(k),q(e))
    if s!=o: open(f,'w').write(s)
d=json.load(open('src/i18n/nl.json')); out={}
for k,v in d.items():
    if k in M: out[M[k][0]]=M[k][1]
    elif k not in out: out[k]=v
for k,(e,n) in M.items():
    if e not in out: out[e]=n
open('src/i18n/nl.json','w').write(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
print('niet in de code gevonden:',[k for k,n in hits.items() if n==0])
