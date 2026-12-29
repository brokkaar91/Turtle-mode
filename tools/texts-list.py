import re,json,sys,glob
nl=json.load(open('src/i18n/nl.json'))
for g in sys.argv[1:]:
    for f in sorted(glob.glob(g,recursive=True)):
        s=open(f).read(); ks=[]
        for m in re.finditer(r"""tr(?:Count)?\(\s*(?:[^'"()]{0,40},\s*)?((?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")(?:\s*,\s*(?:'(?:[^'\\]|\\.)*'))?)""",s):
            for k in re.findall(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"",m.group(1)):
                k=(k[0] or k[1]).replace("\\'","'")
                if k not in ks: ks.append(k)
        if ks: print('##',f.replace('src/',''))
        for k in ks: print('  ',k,'=>',nl.get(k,'—'))
