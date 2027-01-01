"""Independent direct endpoints, exact rational chained factor and independent running drawdown."""
import csv, io, json, hashlib, sys, math, itertools
from fractions import Fraction as F
from pathlib import Path
from collections import Counter
if not __debug__:raise RuntimeError('Assertions required')
src=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(src).hexdigest()=='7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5'
G='IE00B03HD191';U='IE0032126645';SHORT='IE00BKV0W243'
data={}
for f in json.loads(src)['files']:
    assert hashlib.sha256(f['csv'].encode()).hexdigest()==f['sha256']
    data[f['name'].removesuffix('.csv')]={r['date']:F(r['nav_eur']) for r in csv.DictReader(io.StringIO(f['csv']))}
r=json.loads(Path(sys.argv[2]).read_text())
checks=0
def check(a,b):
    global checks
    assert a==b,(a,b);checks+=1
def near(a,b):
    global checks
    assert abs(float(a)-float(b))<2e-8,(a,b);checks+=1
def p(x):return 100*(x-1)
def m(x):return math.log(float(x))*100
check(r['planSha256'],hashlib.sha256((Path(__file__).parent/'core_relative_concentration_nav198_plan.json').read_bytes()).hexdigest())
for c,keys in zip(r['cohorts'],[list(data),[k for k in data if k!=SHORT],[G,U]]):
    d=sorted(set.intersection(*(set(data[k]) for k in keys)))
    u=[data[U][t] for t in d];g=[data[G][t] for t in d]
    raw=[a/b for a,b in zip(u,g)];rel=raw[-1]/raw[0]
    check((c['start'],c['end'],c['labels']),(d[0],d[-1],len(d)))
    near(c['relativeReturnPct'],p(rel));near(c['relativeLogPct'],m(rel))
    near(c['usaReturnPct'],p(u[-1]/u[0]));near(c['globalReturnPct'],p(g[-1]/g[0]))
    near(c['absoluteExcessPP'],100*(u[-1]/u[0]-g[-1]/g[0]))
    for prefix,label in [(7,'months'),(4,'years')]:
        # Group by destination calendar, independent product of each adjacent change.
        groups=itertools.groupby(range(1,len(d)),key=lambda i:d[i][:prefix]);values={};expected=[]
        for period,indices in groups:
            ix=list(indices);a=ix[0]-1;b=ix[-1]
            f=math.prod(raw[i]/raw[i-1] for i in ix);check(f,raw[b]/raw[a])
            uf=u[b]/u[a];gf=g[b]/g[a];check(f,uf/gf)
            values[period]=f
            expected.append((period,d[a],d[b],len(ix),period in (d[0][:prefix],d[-1][:prefix]),uf,gf,f))
        check(len(c[label]),len(expected));check(math.prod(values.values()),rel)
        for row,(period,a,b,count,bound,uf,gf,f) in zip(c[label],expected):
            check((row['period'],row['start'],row['end'],row['intervals'],row['boundary']),(period,a,b,count,bound))
            near(row['usaReturnPct'],p(uf));near(row['globalReturnPct'],p(gf));near(row['absoluteExcessPP'],100*(uf-gf));near(row['relativeReturnPct'],p(f));near(row['logContributionPct'],m(f))
        counts=Counter('positive' if v>1 else 'negative' if v<1 else 'tie' for v in values.values())
        for k in ('positive','negative','tie'):check(c[k+label.title()],counts[k])
        if prefix==7:
            pos=sum(m(v) for v in values.values() if v>1);neg=sum(m(v) for v in values.values() if v<1)
            near(c['positiveLogPct'],pos);near(c['negativeLogPct'],neg);near(pos+neg,m(rel))
            for s in c['stress']:
                n=s['n'];hi=sorted(values,key=lambda k:(-values[k],k))[:n];lo=sorted(values,key=lambda k:(values[k],k))[:n]
                check(s['bestPeriods'],hi);check(s['worstPeriods'],lo)
                check(len(set(hi)&set(lo)),0)
                for remove,k in [(hi,'Best'),(lo,'Worst'),(hi+lo,'Both')]:
                    factor=math.prod(v for k2,v in values.items() if k2 not in remove)
                    near(s['neutralize'+k+'RelativePct'],p(factor))
                near(s['bestLogContributionPct'],sum(m(values[k]) for k in hi))
                near(s['worstLogContributionPct'],sum(m(values[k]) for k in lo))
                if n==12:
                    near(c['best12ShareOfPositiveLogPct'],s['bestLogContributionPct']/pos*100)
                    near(c['best12ShareOfNetLogPct'],s['bestLogContributionPct']/m(rel)*100)
    for k,curve in [('relativeDrawdown',raw),('usaDrawdown',u),('globalDrawdown',g)]:
        peak=0;worst=F(1);hit=(0,0)
        for i,v in enumerate(curve):
            if v>curve[peak]:peak=i
            f=v/curve[peak]
            if f<worst:worst=f;hit=(peak,i)
            assert f<=1;checks+=1
        a,b=hit;near(c[k]['drawdownPct'],p(worst));check((c[k]['peak'],c[k]['trough']),(d[a],d[b]))
        check(c[k]['recovery'],next((d[i] for i in range(b+1,len(d)) if curve[i]>=curve[a]),None) if worst<1 else d[0])
check({k:v for k,v in r['cohorts'][1].items() if k!='name'},{k:v for k,v in r['cohorts'][2].items() if k!='name'})
print('PASS',checks,'independent checks')
