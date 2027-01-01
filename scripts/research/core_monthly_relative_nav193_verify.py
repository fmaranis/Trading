"""Independent Fraction segment verification and prefix tests for NAV193."""
import pathlib,sys,json,hashlib,copy,tempfile
from fractions import Fraction as F
from decimal import Decimal as D, localcontext
import core_monthly_relative_nav193 as m
N=0
def check(x):
    global N
    if not x:raise RuntimeError('independent check '+str(N))
    N+=1
def near(f,d,tol=1e-10):check(abs(float(f)-float(d))<=tol*max(1,abs(float(f))))
def independent(dates,pr,p,sc,cut=None):
    n=len(dates) if cut is None else cut
    dates=dates[:n];prices={k:list(map(F,v[:n])) for k,v in pr.items()};fee=F(sc['feeBpPerLeg'],10000)
    start=129; held=m.GLOBAL; last=start; next_free=start; trips=[];traces=[]
    # No daily loop: review dates first, and schedule complete or open segments.
    for i in [i for i in range(start+1,n) if dates[i][:7]!=dates[i-1][:7]]:
        if i<next_free or i-last<p['minHoldLabels']:continue
        obs=i-3; past=obs-126
        rates={k:v[obs]/v[past] for k,v in prices.items()}
        leader=min(rates,key=lambda k:(-rates[k],k)); margin=F(p['marginPP'],100)
        target=held
        if p['mode']=='defensive' and rates[m.GLOBAL]>=1: target=m.GLOBAL
        elif rates[leader]>1 and rates[leader]-rates[held]>margin and (p['mode']!='defensive' or rates[leader]-rates[m.GLOBAL]>margin):target=leader
        traces.append((i,held,target,obs))
        if target==held:continue
        sell=i+1;buy=sell+sc['cashLabels'];trips.append((held,target,sell,buy,i));held=target;last=buy;next_free=buy+1
    # Value each segment by explicit principal × NAV ratio, not shares/day loop.
    wealth=F(10000);pos=m.GLOBAL;anchor=start;fees=F(0);marks=[];events=[]
    for src,dst,sell,buy,i in trips:
        check(src==pos and sell==i+1 and buy-sell==sc['cashLabels'] and i>=anchor)
        marks.extend(wealth*prices[src][j]/prices[src][anchor] for j in range(anchor,min(sell,n)))
        if sell>=n:anchor=n;break
        gross=wealth*prices[src][sell]/prices[src][anchor];f=gross*fee;fees+=f;wealth=gross-f;events.append(('SELL',sell,i))
        marks.extend(wealth for j in range(sell,min(buy,n)))
        if buy>=n:anchor=n;break
        f=wealth*fee;fees+=f;wealth-=f;events.append(('BUY',buy,i));pos=dst;anchor=buy
    marks.extend(wealth*prices[pos][j]/prices[pos][anchor] for j in range(anchor,n))
    check(len(marks)==n-start)
    peak=marks[0];low=F(0)
    for v in marks:peak=max(peak,v);low=min(low,v/peak-1)
    return marks,events,fees,traces,low
def main(path,result):
    with localcontext() as ctx:
        ctx.prec=50;data=m.load(path);keys=sorted(data);d8,p8=m.common(data,keys);d7,p7=m.common(data,[x for x in keys if x!=m.SHORT]);same={k:[data[k][d] for d in d8] for k in p7}
        r=json.loads(pathlib.Path(result).read_text());check(r['planSha256']==m.sha((m.ROOT/'core_monthly_relative_nav193_plan.json').read_bytes()))
        for name,dates,pr in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            c=next(x for x in r['cohorts'] if x['name']==name)
            for p in m.PLAN['policies']:
                for sc in m.PLAN['executionScenarios']:
                    row=next(x for x in c['rows'] if x['policy']==p['name'] and x['scenario']==sc['name'])
                    marks,events,fees,traces,low=independent(dates,pr,p,sc)
                    v=m.simulate(dates,pr,p,sc)
                    check(traces==v['trail']);check(events==[(e['type'],e['i'],e['signal']) for e in v['events']])
                    for f,d in zip(marks,v['curve']):near(f,d)
                    near(fees,v['fees']);near(low*100,m.dd(v['curve']))
                    near(marks[-1],row['endEUR'],1e-7);near(low*100,row['drawdownPct'],1e-6)
                    check(row['completedSwitches']==sum(x[0]=='BUY' for x in events));check(sum(row['exposureLabels'].values())==len(marks))
                    check(row['cashLabels']==sum(min(len(dates),i+sc['cashLabels'])-i for typ,i,_ in events if typ=='SELL'))
                    # Prefix invariance: use actual input truncated at three dates, including an open transition.
                    for end in [len(dates)//2,len(dates)-37,*[i+1 for typ,i,_ in events if typ=='SELL'][:1]]:
                        short=m.simulate(dates[:end],{k:v[:end] for k,v in pr.items()},p,sc)
                        check(short['curve']==v['curve'][:end-129]);check(short['trail']==[t for t in v['trail'] if t[0]<end]);check(short['events']==[e for e in v['events'] if e['i']<end])
        # Exact source mutation must fail; no fabricated data.
        with tempfile.TemporaryDirectory() as d:
            f=pathlib.Path(d)/'mutated.json';f.write_bytes(pathlib.Path(path).read_bytes()+b'\n')
            try:m.load(f)
            except ValueError:check(True)
            else:check(False)
        print(N,'independent checks PASS (48 arms, exact Fraction marks and chronology, causal prefixes)')
if __name__=='__main__':main(*sys.argv[1:])
