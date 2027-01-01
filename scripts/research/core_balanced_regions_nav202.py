"""Prespecified geographic allocation, archive-only arithmetic, not trading."""
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from itertools import product
import json,sys
import core_monthly_relative_nav193 as prev
from core_strategic_overlay_nav200 import metrics,marks,close,dfrac,q
ROOT=Path(__file__).resolve().parents[2]
PLAN=ROOT/'docs/CORE_BALANCED_REGIONS_NAV202_PLAN.json'
OLD=ROOT/'docs/CORE_PRE2014_NAV199_RESULT.json'
REG=ROOT/'docs/CORE_REGIONAL_PRE2014_NAV201_RESULT.json'
O_SHA='0bd1941fa88a373d0e82ea7c0c18f3bda6e2b0cc27e218575cae6cf8858b1b0e'
R_SHA='0dc8f9261dc7c325f6c8efe668d60c6f94a47274e9b0f2d7b8fa3174846d529b'
ASSETS=(prev.GLOBAL,'IE0032126645','IE0007987708','IE0007286036')
req=prev.need;sha=prev.sha
def dates_prices(source):
    req(sha(OLD.read_bytes())==O_SHA and sha(REG.read_bytes())==R_SHA,'issuer archive hashes')
    old=json.loads(OLD.read_bytes());reg=json.loads(REG.read_bytes());a={v['year']:v for v in old['years']};r={f['isin']:{v['year']:F(v['fundPct']) for v in f['years']} for f in reg['funds'] if 'years' in f}
    dates=['2006-12-31'];p=[[D(1)] for k in ASSETS]
    for year in range(2007,2014):
        dates.append(f'{year}-12-31');rs=[F(a[year]['worldPct']),F(a[year]['usaPct']),r[ASSETS[2]][year],r[ASSETS[3]][year]]
        for k,b in enumerate(rs):p[k].append(p[k][-1]*(1+dfrac(b)/100))
    req(len(dates)==8 and all(len(x)==8 for x in p),'exact old overlap')
    yield 'ISSUER_2007_2013','annual',dates,p
    data=prev.load(source)
    for name,ids,n in [('NAV82_EXTENDED',[k for k in data if k!=prev.SHORT],3121),('NAV82_RECENT',list(data),1689)]:
        ds,prices=prev.common(data,ids);req(len(ds)==n and set(ASSETS)<=set(prices),'common dates and region IDs')
        yield name,'daily_common',ds,[prices[k] for k in ASSETS]
def independently_target(values,weights,f):
    # Piecewise-linear exact rational solution for posttrade wealth, no iteration.
    total=sum(values);solutions=set()
    for signs in product((-1,1),repeat=4):
        cand=(total-f*sum(s*x for s,x in zip(signs,values)))/(1-f*sum(s*w for s,w in zip(signs,weights)))
        if all(s*(x-w*cand)>=0 for s,x,w in zip(signs,values,weights)):solutions.add(cand)
    req(len(solutions)==1,'unique exact self-financing allocation')
    return solutions.pop()
def sim(dates,p,kind,wp,policy):
    weights=[F(100-wp,100)]+[F(wp,300)]*3;ws=list(map(dfrac,weights));f=F(policy[1],10000);fee=dfrac(f)
    # Independent Fraction valuation uses original prices converted exactly; initial positions exact.
    pp=[list(map(F,x)) for x in p];stocks=[10000*ws[k]/p[k][0] for k in range(4)];ind=[10000*weights[k]/pp[k][0] for k in range(4)]
    rebs=marks(dates,kind) if policy[0]!='buy_hold' else set();curve=[];fees=D(0);turn=D(0);checks=0;n=0;legs=0
    for i in range(len(dates)):
        v=[stocks[k]*p[k][i] for k in range(4)];vi=[ind[k]*pp[k][i] for k in range(4)];total=sum(v)
        req(all(close(a,dfrac(b)) for a,b in zip(v,vi)),'independent position values');checks+=4
        if i in rebs:
            # Scalar fixed point; exact sign-enumeration comparison independent.
            t=total
            for _ in range(50):
                nt=total-fee*sum(abs(x-w*t) for x,w in zip(v,ws))
                if close(nt,t):t=nt;break
                t=nt
            else:raise ValueError('nonconvergence')
            exact=independently_target(vi,weights,f);req(close(t,dfrac(exact)),'unique rational target');checks+=1
            targets=[w*t for w in ws];targeti=[w*exact for w in weights]
            delta=[a-b for a,b in zip(targets,v)];sold=sum(-x for x in delta if x<0);bought=sum(x for x in delta if x>0);fee_amt=fee*(sold+bought)
            req(close(sold*(1-fee),bought*(1+fee)) and close(total,t+fee_amt),'cash balance including both legs');checks+=2
            req(close(fee_amt,dfrac(f*sum(abs(a-b) for a,b in zip(targeti,vi)))),'independent fee total');checks+=1
            if sold+bought>D('1e-32'):
                n+=1;legs+=sum(abs(x)>D('1e-32') for x in delta);turn+=sold+bought;fees+=fee_amt
            stocks=[x/p[k][i] for k,x in enumerate(targets)];ind=[x/pp[k][i] for k,x in enumerate(targeti)]
        result=sum(stocks[k]*p[k][i] for k in range(4));exactv=sum(ind[k]*pp[k][i] for k in range(4));req(result>0 and min(stocks)>=0 and close(result,dfrac(exactv)),'value and no short');checks+=1;curve.append(result)
    if policy[0]=='buy_hold':
        fixed=sum(10000*weights[k]*pp[k][-1]/pp[k][0] for k in range(4));req(close(curve[-1],dfrac(fixed)) and n==0 and fees==0,'independent terminal identity');checks+=1
    return curve,fees,turn,n,legs,checks
def main(source,out):
    with localcontext() as ctx:
        ctx.prec=55;pl=json.loads(PLAN.read_bytes());req(pl['assets']==list(ASSETS),'plan classes')
        cohorts=[];checks=0
        for name,kind,ds,p in dates_prices(source):
            bench=[D(10000)*a/p[0][0] for a in p[0]];rows=[]
            for w in pl['sleeveWeightsPct']:
                for policy in [('buy_hold',0),('annual_rebalance_0bp',0),('annual_rebalance_25bp',25)]:
                    curve,fees,turn,n,legs,c=sim(ds,p,kind,w,policy);checks+=c
                    if w==0:req(all(close(a,b) for a,b in zip(bench,curve)) and n==0 and fees==0,'global identical');checks+=len(ds)
                    rows.append({'regionalSleevePct':w,'policy':policy[0],'feeEUR':q(fees),'turnoverNotionalEUR':q(turn),'rebalances':n,'legs':legs,**metrics(ds,curve,bench,kind)})
            cohorts.append({'name':name,'marks':kind,'start':ds[0],'end':ds[-1],'marksCount':len(ds),'benchmark':metrics(ds,bench,bench,kind),'rows':rows})
            print(name,len(rows),'checks',checks,flush=True)
        Path(out).write_text(json.dumps({'schema':'NAV202_BALANCED_GEOGRAPHIC_SLEEVE','scope':pl['scope'],'planSha256':sha(PLAN.read_bytes()),'sourceNAV199Sha256':O_SHA,'sourceNAV201Sha256':R_SHA,'sourceNAV82Sha256':prev.PLAN['sourceSha256'],'checks':checks,'cohorts':cohorts},sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main(*sys.argv[1:])
