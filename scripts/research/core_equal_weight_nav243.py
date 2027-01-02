"""NAV243: predeclared equal allocations, no hindsight selection, no order execution."""
import sys, pathlib, json, calendar, hashlib, datetime as dt, bisect
import numpy as np
from decimal import Decimal as D, localcontext
from collections import Counter
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from core_monthly_relative_nav193 import load, GLOBAL, SHORT
NAMES={GLOBAL:'Global MSCI World','IE0032126645':'USA 500','IE0007987708':'Europa','IE0008248803':'Eurozona','IE0007286036':'Japón','IE0031786696':'Emergentes','IE00B5456744':'ESG desarrollado','IE00BKV0W243':'ESG emergentes'}
def dd(v):return 100*float(np.min(v/np.maximum.accumulate(v)-1))
def metrics(v):return dict(finalEUR=round(float(v[-1]),2),returnPct=round((float(v[-1])/10000-1)*100,4),drawdownPct=round(dd(v),4))
def portfolio(p,dates,fee=0,rebal=False):
    n=p.shape[1]; s=10000/n/p[0]; out=[10000.]; fees=0; turnover=0; trades=0
    for i in range(1,len(p)):
        v=s*p[i]; total=sum(v)
        if rebal and dates[i][:4]!=dates[i-1][:4]:
            # Fee is charged on both actual sold and bought amounts; bisection ensures self financing.
            lo=0.;hi=total
            for _ in range(48):
                m=(lo+hi)/2
                if m+fee*np.sum(np.abs(m/n-v))>total:hi=m
                else:lo=m
            net=(lo+hi)/2; traded=float(np.sum(np.abs(net/n-v))); f=fee*traded
            assert abs(net+f-total)<1e-8
            s=np.ones(n)*net/n/p[i];fees+=f;turnover+=traded;trades+=1;total=net
        out.append(total)
    return np.array(out),fees,turnover,trades
def direct_decimal(p,dates,fee,rebal):
    with localcontext() as ctx:
        ctx.prec=45
        n=len(p[0]); shares=[D(10000)/n/x for x in p[0]]; out=[D(10000)]
        for i in range(1,len(p)):
            v=[a*b for a,b in zip(shares,p[i])]; total=sum(v)
            if rebal and dates[i][:4]!=dates[i-1][:4]:
                f=D(str(fee)); net=total
                for _ in range(32):net=total-f*sum(abs(net/n-x) for x in v)
                shares=[net/n/x for x in p[i]];total=net
            out.append(total)
        return np.array([float(x) for x in out])
def addmonths(d,m):
    year=d.year+(d.month-1+m)//12; month=(d.month-1+m)%12+1
    return dt.date(year,month,min(d.day,calendar.monthrange(year,month)[1]))
def compute(data,keys,label):
    dates=sorted(set.intersection(*(set(data[k]) for k in keys)))
    pd=[[data[k][d] for k in keys] for d in dates];p=np.array(pd,dtype=float); fixed=10000*p/p[0]
    curves={NAMES[k]:fixed[:,i] for i,k in enumerate(keys)}; results={}; checks=0
    for name,rebal,fee in [('Equiponderada sin rebalancear',False,0),('Equiponderada anual sin coste',True,0),('Equiponderada anual 25 pb por pata',True,.0025)]:
        v,f,t,n=portfolio(p,dates,fee,rebal); d=direct_decimal(pd,dates,fee,rebal)
        assert np.max(abs(v-d))<1e-7;checks+=len(v)
        curves[name]=v;results[name]={**metrics(v),'feesEUR':round(f,2),'grossTradedEUR':round(t,2),'rebalances':n}
    for i,k in enumerate(keys):results[NAMES[k]]=metrics(fixed[:,i])
    # cohorts start every observed month and run exactly until first common observed session at or after anniversary.
    starts=[0]+[i for i in range(1,len(dates)) if dates[i][:7]!=dates[i-1][:7]]
    cohorts={}
    for m in (12,36,60):
        rows=[]
        for i in starts:
            end=addmonths(dt.date.fromisoformat(dates[i]),m).isoformat();j=bisect.bisect_left(dates,end)
            if j>=len(dates):continue
            pp=p[i:j+1];single=10000*pp/pp[0];g=single[:,keys.index(GLOBAL)]
            row={'start':dates[i],'end':dates[j],'individualEUR':{NAMES[k]:round(float(single[-1,l]),2) for l,k in enumerate(keys)},'globalEUR':float(g[-1]),'globalDD':dd(g)}
            for name,rebal,fee in [('hold',False,0),('annual',True,.0025)]:
                v,f,t,n=portfolio(pp,dates[i:j+1],fee,rebal);r=float(v[-1]);rank=1+int(np.sum(single[-1]>r+1e-8));win=int(np.sum(single[-1]<r-1e-8))
                row[name]=dict(endEUR=r,dd=dd(v),rank=rank,beatIndividual=win,deltaGlobal=r-float(g[-1]),fees=f)
            assert abs(row['hold']['endEUR']-float(np.mean(single[-1])))<1e-7;checks+=1
            rows.append(row)
        non=[];last=''
        for r in rows:
            if r['start']>=last:non.append(r);last=r['end']
        def summary(rs):
            return {k:{'n':len(rs),'beatsGlobal':sum(r[k]['deltaGlobal']>1e-8 for r in rs),'medianDeltaGlobalEUR':round(float(np.median([r[k]['deltaGlobal'] for r in rs])),2),'medianDDChangePP':round(float(np.median([r[k]['dd']-r['globalDD'] for r in rs])),3),'beatsIndividualComparisons':sum(r[k]['beatIndividual'] for r in rs),'individualComparisons':len(rs)*len(keys),'medianRank':float(np.median([r[k]['rank'] for r in rs]))} for k in ('hold','annual')} if rs else {}
        cohorts[str(m)]={'all':summary(rows),'nonoverlap':summary(non),'rows':rows}
    cor=np.corrcoef(np.diff(np.log(p),axis=0).T);checks+=len(dates)
    return dict(label=label,dates=dates,keys=keys,metrics=results,cohorts=cohorts,curves={k:v.round(6).tolist() for k,v in curves.items()},corr=np.round(cor,4).tolist(),checks=checks)
if __name__=='__main__':
    data=load(sys.argv[1]);keys=list(NAMES)
    result={'plan':'Fixed equally weighted initial allocations; annual calendar first common date; zero or 25bp one-way friction on actual legs; no taxes or broker transfer lag; historical descriptive only. Common dates, no forward fill or optimizing winners.','series':[compute(data,keys,'8 fondos activos'),compute(data,[k for k in keys if k!=SHORT],'7 fondos — histórico ampliado')]}
    pathlib.Path(sys.argv[2]).write_text(json.dumps(result,sort_keys=True,indent=2,ensure_ascii=False)+'\n')
    for s in result['series']:
        print(s['label'],s['dates'][0],s['dates'][-1],len(s['dates']),s['checks'])
        for k,v in s['metrics'].items():print(k,v)
        for k,v in s['cohorts'].items():print(k,v['all'],v['nonoverlap'])
