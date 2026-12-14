import re,sys,os,glob
def elements(src):
    out=[];i=0
    while True:
        i=src.find("<input",i)
        if i<0:break
        j=i+6;depth=0;q=None;n=len(src);end=-1
        while j<n:
            c=src[j]
            if q:
                if c=="\\": j+=2;continue
                if c==q:q=None
            elif depth>0:
                if c in "\"'`":q=c
                elif c=="{":depth+=1
                elif c=="}":depth-=1
            else:
                if c=="{":depth=1
                elif c in "\"'":q=c
                elif src.startswith("/>",j): end=j+2;break
                elif c==">": end=-2;break
            j+=1
        if end>0: out.append((i,end))
        i=i+6
    return out
if __name__=="__main__":
    keys={}
    files=[f for f in glob.glob("app/**/*.js",recursive=True)+glob.glob("lib/*.js") if "_to_delete" not in f]
    tot=0
    for f in files:
        s=open(f,encoding="utf-8").read()
        for a,b in elements(s):
            el=s[a:b]
            if re.search(r'\btype="date"',el):
                tot+=1
                for k in re.findall(r'\s([a-zA-Z-]+)=',el): keys[k]=keys.get(k,0)+1
    print(tot, sorted(keys.items(), key=lambda x:-x[1]))
    # other date-ish inputs
    for pat in ['type="datetime-local"','type="month"','type={']:
        c=0
        for f in files:
            s=open(f,encoding="utf-8").read()
            for a,b in elements(s):
                if pat in s[a:b] and 'date' in s[a:b]: c+=1
        print(pat,c)
