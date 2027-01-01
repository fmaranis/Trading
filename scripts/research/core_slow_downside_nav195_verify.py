"""Independent exact rational choice and segment valuation for all NAV195 arms."""
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D,localcontext
from functools import lru_cache
import json,sys,hashlib
import core_slow_downside_nav195 as m
prev=m.prev
N=0
def check(v):
    global N
    if not v:raise RuntimeError('NAV195_VERIFY_'+str(N))
    N+=1
def near(f,d,tol=1e-10):check(abs(float(f)-float(d))<=tol*max(1,abs(float(f))))
def independent(dates,raw,p,sc):
    prices={k:list(map(F,v)) for k,v in raw.items()};fee=F(sc['feeBpPerLeg'],10000);start=m.START;held=m.G;last=start;next_free=start;n=len(dates);trips=[];traces=[]
    for i in [i for i in range(start+1,n) if dates[i][:7]!=dates[i-1][:7]]:
        if i<next_free or i-last<m.PLAN['minHoldLabels']:continue
        obs=i-3;pa=obs-252;en=obs-21;keys=sorted(prices) if p['universe']=='ALL_RESEARCH' else [m.G,m.ESG]
        ret={k:prices[k][en]/prices[k][pa]-1 for k in keys};scores={}
        for k,r in ret.items():
            if r<=0:continue
            if p['ranking']=='RAW':scores[k]=r;continue
            v=prices[k];risk=sum((min(F(0),v[j]/v[j-1]-1)**2 for j in range(pa+1,en+1)),F(0))/(en-pa)
            if risk>0:scores[k]=r*r/risk
        target=held
        if scores:
            best=min(scores,key=lambda k:(-scores[k],k))
            if (held not in scores or scores[best]>scores[held]) and ret[best]-ret[held]>F(p['marginPP'],100):target=best
        traces.append((i,held,target,pa,en,obs))
        if target!=held:
            sell=i+1;buy=sell+sc['cashLabels'];trips.append((held,target,sell,buy,i));held=target;last=buy;next_free=buy+1
    wealth=F(10000);pos=m.G;anchor=start;fees=F(0);marks=[];events=[]
    for src,dst,sell,buy,i in trips:
        check(src==pos and sell==i+1 and buy-sell==sc['cashLabels'] and i>=anchor)
        marks.extend(wealth*prices[src][j]/prices[src][anchor] for j in range(anchor,min(sell,n)))
        if sell>=n:anchor=n;break
        gross=wealth*prices[src][sell]/prices[src][anchor];f=gross*fee;fees+=f;wealth=gross-f;events.append(('SELL',sell,src,dst,i))
        marks.extend(wealth for j in range(sell,min(buy,n)))
        if buy>=n:anchor=n;break
        f=wealth*fee;fees+=f;wealth-=f;events.append(('BUY',buy,dst,i));pos=dst;anchor=buy
    marks.extend(wealth*prices[pos][j]/prices[pos][anchor] for j in range(anchor,n))
    check(len(marks)==n-start)
    peak=marks[0];low=F(0)
    for v in marks:peak=max(peak,v);low=min(low,v/peak-1)
    return marks,events,fees,traces,low
def main(path,report):
    with localcontext() as ctx:
        ctx.prec=50;data=prev.load(path);keys=sorted(data);d8,p8=prev.common(data,keys);d7,p7=prev.common(data,[x for x in keys if x!=prev.SHORT]);same={k:[data[k][d] for d in d8] for k in p7};r=json.loads(Path(report).read_bytes());check(r['planSha256']==hashlib.sha256((m.ROOT/'core_slow_downside_nav195_plan.json').read_bytes()).hexdigest())
        for name,dates,prices in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            c=next(x for x in r['cohorts'] if x['name']==name)
            for p in m.PLAN['policies']:
                for sc in m.PLAN['scenarios']:
                    row=next(x for x in c['rows'] if x['policy']==p['name'] and x['scenario']==sc['name']);marks,events,fees,traces,low=independent(dates,prices,p,sc);actual=m.simulate(dates,prices,p,sc)
                    check(traces==actual['trace']);check(events==actual['events'])
                    for f,d in zip(marks,actual['marks'],strict=True):near(f,d)
                    near(fees,actual['fees']);near(low*100,prev.dd(actual['marks']))
                    near(marks[-1],row['endEUR'],1e-7);near(low*100,row['ddPct'],1e-6);check(row['completedSwitches']==sum(x[0]=='BUY' for x in events));check(sum(row['exposureLabels'].values())==len(marks))
                    for end in [len(dates)//2,len(dates)-37,*[x[1]+1 for x in events if x[0]=='SELL'][:1]]:
                        short=m.simulate(dates[:end],{k:v[:end] for k,v in prices.items()},p,sc)
                        check(short['marks']==actual['marks'][:end-m.START]);check(short['trace']==[t for t in actual['trace'] if t[0]<end]);check(short['events']==[e for e in actual['events'] if e[1]<end])
            # All static holds independent exact marks.
            for k,row in c['universe'].items():
                pr=list(map(F,prices[k]));v=[10000*x/pr[m.START] for x in pr[m.START:]];peak=v[0];dd=F(0)
                for x in v:peak=max(peak,x);dd=min(dd,x/peak-1)
                near(v[-1],row['endEUR'],1e-7);near(dd*100,row['ddPct'],1e-6)
        # Exact prefix: newer labels in the skipped 21 and future cannot change choice.
        p=m.PLAN['policies'][1];i=300;target,clock=m.choose(p8,i,m.G,p);revised={k:v.copy() for k,v in p8.items()}
        for k,v in revised.items():
            for j in range(clock[1]+1,len(v)):v[j]*=10 if k!=m.G else D('0.01')
        check(m.choose(revised,i,m.G,p)==(target,clock))
        print(N,'independent controls PASS; 36 arms and all static holds')
if __name__=='__main__':main(*sys.argv[1:])
