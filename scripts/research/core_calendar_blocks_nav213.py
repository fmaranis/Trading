import csv, json, hashlib, sys, math
from decimal import Decimal as D, getcontext
from pathlib import Path
from fractions import Fraction as F
getcontext().prec=40
base=Path(sys.argv[1])
plan=json.loads((base/'plan.json').read_text())
checks=0
def check(c):
    global checks
    assert c
    checks+=1
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for s in plan['sources']:check(digest(base/s['name'])==s['sha256'])
check(digest(base/'issuer.json')==plan['issuerSha256'])
def read(name):
    rows=list(csv.DictReader((base/(name+'.csv')).open()))
    keys=[r['date'] for r in rows]
    check(keys==sorted(set(keys)))
    out={r['date']:D(r['nav_eur']) for r in rows}
    check(all(v>0 for v in out.values()))
    return out
g=read('IE00B03HD191');u=read('IE0032126645')
dates=sorted(g.keys() & u.keys())
end={int(k[:4]):k for k in dates}
check(all(end[y][5:7]=='12' for y in range(2014,2026)))
issuer=json.loads((base/'issuer.json').read_text())['years']
old={}
for r in issuer:
    y=r['year']; a=D(r['worldPct']);b=D(r['usaPct']);e=D(r['roundingHalfPP'])
    old[y]=(1+a/100,1+b/100,1+(a-e)/100,1+(a+e)/100,1+(b-e)/100,1+(b+e)/100)
new={}
for y in range(2015,2026):
    a=g[end[y]]/g[end[y-1]];b=u[end[y]]/u[end[y-1]]
    new[y]=(a,b,a,a,b,b)
def prod(vals):
    p=D(1)
    for v in vals:p*=v
    return p
def run():
    result=[]
    for label,series in [('issuer_2003_2013',old),('nav82_2015_2025',new)]:
        for n in (1,3):
            rows=[]
            for start in range(min(series),max(series)-n+2,n):
                years=list(range(start,start+n))
                a,b,al,ah,bl,bh=[prod(series[y][k] for y in years) for k in range(6)]
                if label.startswith('nav82'):
                    fG=F(g[end[years[-1]]])/F(g[end[start-1]])
                    fU=F(u[end[years[-1]]])/F(u[end[start-1]])
                    check(abs(a-D(fG.numerator)/D(fG.denominator))<D('1e-35'))
                    check(abs(b-D(fU.numerator)/D(fU.denominator))<D('1e-35'))
                else:
                    for col,index in [('worldPct',0),('usaPct',1)]:
                        exact=math.prod(1+F(next(r[col] for r in issuer if r['year']==y))/100 for y in years)
                        check(abs((a,b)[index]-D(exact.numerator)/D(exact.denominator))<D('1e-35'))
                check(al<=a<=ah and bl<=b<=bh)
                diff=(b-a)*2000;low=(bl-ah)*2000;high=(bh-al)*2000
                check(low<=diff<=high)
                # Independent 80/20 share ledger (separate sleeves).
                ledger=8000*a+2000*b-10000*a
                check(abs(ledger-diff)<D('1e-33'))
                rows.append(dict(start=start,end=years[-1],globalPct=float((a-1)*100),usaPct=float((b-1)*100),extraEUR20=float(diff),extraEURbounds=[float(low),float(high)],relativeAnnualPct=float(((b/a)**(D(1)/n)-1)*100),robustWin=low>0,robustLoss=high<0))
            check(len(rows)==len(series)//n)
            check(all(rows[i]['end']<rows[i+1]['start'] for i in range(len(rows)-1)))
            result.append(dict(period=label,blockYears=n,rows=rows,robustWins=sum(r['robustWin'] for r in rows),robustLosses=sum(r['robustLoss'] for r in rows),minimumExtraEUR=min(r['extraEUR20'] for r in rows),maximumExtraEUR=max(r['extraEUR20'] for r in rows),leaveOneBlockOutWinFractionRange=[min(sum(r['robustWin'] for j,r in enumerate(rows) if j!=i)/(len(rows)-1) for i in range(len(rows))),max(sum(r['robustWin'] for j,r in enumerate(rows) if j!=i)/(len(rows)-1) for i in range(len(rows)))],dependence='Nonoverlapping return intervals do not establish independence; no probability or CI claimed.'))
    return result
a=run(); b=run();check(a==b)
out={'schema':'NAV213_FIXED_CALENDAR_BLOCKS_RESULT','planSha256':digest(base/'plan.json'),'checks':checks,'blocks':a,'conclusion':'DESCRIPTIVE_NO_MOTOR_PROMOTION'}
print(json.dumps(out,indent=2,sort_keys=True))
