"""Fixed strategic overlay sensitivity, no broker, market or engine access."""
from pathlib import Path
from decimal import Decimal as D,localcontext
from fractions import Fraction as F
import datetime as dt, json, hashlib, sys
import core_monthly_relative_nav193 as prev
ROOT=Path(__file__).resolve().parents[2]; PLAN=ROOT/'docs/CORE_STRATEGIC_OVERLAY_NAV200_PLAN.json';OLD=ROOT/'docs/CORE_PRE2014_NAV199_RESULT.json';OLD_SHA='0bd1941fa88a373d0e82ea7c0c18f3bda6e2b0cc27e218575cae6cf8858b1b0e'
req=prev.need;sha=prev.sha

def q(x):return float(x.quantize(D('0.000001')))
def dfrac(x):return D(x.numerator)/D(x.denominator)
def close(a,b):return abs(a-b)<=D('1e-38')*max(D(1),abs(a),abs(b))
def inputs(path):
    req(sha(OLD.read_bytes())==OLD_SHA,'issuer data hash');old=json.loads(OLD.read_bytes())['years']; dates=['2002-12-31'];g=[D(1)];u=[D(1)]
    for r in old:
        dates.append(f"{r['year']}-12-31");g.append(g[-1]*(1+D(r['worldPct'])/100));u.append(u[-1]*(1+D(r['usaPct'])/100))
    data=prev.load(path);d8,p8=prev.common(data,list(data));d7,p7=prev.common(data,[k for k in data if k!=prev.SHORT]);d2,p2=prev.common(data,[prev.GLOBAL,'IE0032126645']);req(d2==d7 and len(d7)==3121 and len(d8)==1689,'common price calendars')
    return [('ISSUER_2003_2013','annual',dates,g,u),('NAV82_EXTENDED','daily_common',d7,p7[prev.GLOBAL],p7['IE0032126645']),('NAV82_RECENT','daily_common',d8,p8[prev.GLOBAL],p8['IE0032126645'])]

def marks(dates,kind):
    if kind=='annual':return set(range(1,len(dates)-1))
    return {i for i in range(1,len(dates)) if dates[i][:4]!=dates[i-1][:4]}

def simulate(dates,g,u,kind,w,policy):
    f=D(policy['feeBpPerLeg'])/10000;lag=policy['buyLagLabels']; reb=marks(dates,kind) if policy['name']!='buy_hold' else set();cash=D(0);s=[D(10000)*(1-w)/g[0],D(10000)*w/u[0]];fees=D(0);pending=None;turn=D(0);curve=[];events=[];checks=0
    for i,(pg,pu) in enumerate(zip(g,u,strict=True)):
        p=[pg,pu];pre=s[0]*pg+s[1]*pu+cash
        if pending and i==pending[0]:
            target=pending[1];gross=cash;fee=gross*f/(1+f);notional=gross-fee;s[target]+=notional/p[target]; cash=D(0);fees+=fee;turn+=notional;events.append({'i':i,'leg':'BUY','asset':target,'gross':gross,'notional':notional,'fee':fee});pending=None
            req(close(pre,s[0]*pg+s[1]*pu+fee),'buy ledger');checks+=1
        if i in reb and i+lag<len(dates):
            req(pending is None and cash==0,'no overlapping rebalance');a=s[0]*pg;b=s[1]*pu;total=a+b;delta=b-w*total
            if abs(delta)>D('1e-40'):
                origin=1 if delta>0 else 0;target=1-origin;origin_weight=w if origin==1 else 1-w
                # sale x and buy x(1-f)/(1+f); final origin weight fixed at same trade NAV after costs.
                x=abs(delta)/(1-origin_weight*2*f/(1+f));req(x>=0 and x<=s[origin]*p[origin]+D('1e-38'),'sell bound');fee=x*f;s[origin]-=x/p[origin];cash=x-fee;fees+=fee;turn+=x;events.append({'i':i,'leg':'SELL','asset':origin,'gross':x,'notional':x,'fee':fee});checks+=1
                req(close(total,s[0]*pg+s[1]*pu+cash+fee),'sell ledger')
                if lag:pending=(i+lag,target)
                else:
                    ff=cash*f/(1+f);n=cash-ff;s[target]+=n/p[target];turn+=n;fees+=ff;events.append({'i':i,'leg':'BUY','asset':target,'gross':cash,'notional':n,'fee':ff});cash=D(0)
                    post=s[0]*pg+s[1]*pu;req(close(s[1]*pu,w*post) and close(total,post+fee+ff),'atomic rebalance');checks+=2
        v=s[0]*pg+s[1]*pu+cash;req(v>0 and min(s)>=D('-1e-36') and cash>=0,'positive account');checks+=1;curve.append(v)
    req(pending is None and cash==0,'no final pending');return curve,events,fees,turn,checks

def independent(dates,g,u,kind,w,policy,curve,events):
    # Fraction replay of ledger with independent cash/quantity identities; original decimal NAVs converted exactly.
    f=F(policy['feeBpPerLeg'],10000);w=F(w);g=list(map(F,g));u=list(map(F,u));positions=[10000*(1-w)/g[0],10000*w/u[0]];cash=F(0);checks=0;by={}
    for e in events:by.setdefault(e['i'],[]).append(e)
    for i,(pg,pu) in enumerate(zip(g,u,strict=True)):
        p=[pg,pu]
        for e in by.get(i,[]):
            k=e['asset'];v=positions[0]*pg+positions[1]*pu+cash
            if e['leg']=='SELL':
                # Independently solve the posttrade origin constraint in terms of actual share values.
                target=w if k==1 else 1-w;before=positions[k]*p[k];desired=target*v;sale=(before-desired)*(1+f)/(1+f-2*f*target);fee=sale*f;positions[k]-=sale/p[k];cash+=sale-fee
            else:
                sale=cash/(1+f);fee=cash-sale;positions[k]+=sale/p[k];cash=F(0)
            req(close(dfrac(sale),e['notional']) and close(dfrac(fee),e['fee']),'fraction ledger');checks+=2
        actual=positions[0]*pg+positions[1]*pu+cash;req(close(dfrac(actual),curve[i]),'fraction value');checks+=1
    if policy['name']=='buy_hold':req(close(curve[-1],D(10000)*((1-D(w.numerator)/w.denominator)*dfrac(g[-1]/g[0])+D(w.numerator)/w.denominator*dfrac(u[-1]/u[0]))),'fixed identity');checks+=1
    return checks

def metrics(dates,curve,bench,kind):
    annual=[];i=0
    for j in range(1,len(dates)):
        if j==len(dates)-1 or dates[j+1][:4]!=dates[j][:4]:
            annual.append({'year':dates[j][:4],'start':dates[i],'end':dates[j],'deltaPP':q(100*(curve[j]/curve[i]-bench[j]/bench[i]))});i=j
    if kind=='annual':years=D(len(dates)-1)
    else:years=D((dt.date.fromisoformat(dates[-1])-dt.date.fromisoformat(dates[0])).days)/D('365.2425')
    cagr=lambda vals:(vals[-1]/vals[0])**(1/years)-1
    ratio=[a/b for a,b in zip(curve,bench)];return {'endEUR':q(curve[-1]),'returnPct':q(100*(curve[-1]/curve[0]-1)),'cagrPct':q(100*cagr(curve)),'cagrDeltaPP':q(100*(cagr(curve)-cagr(bench))),'deltaEUR':q(curve[-1]-bench[-1]),'relativePct':q(100*(ratio[-1]/ratio[0]-1)),'markDrawdownPct':q(prev.dd(curve)),'relativeMarkDrawdownPct':q(prev.dd(ratio)),'worstCalendarDeltaPP':min(x['deltaPP'] for x in annual),'bestCalendarDeltaPP':max(x['deltaPP'] for x in annual),'positiveCalendarPeriods':sum(x['deltaPP']>0 for x in annual),'calendarPeriods':annual}

def main(path,out):
    with localcontext() as ctx:
        ctx.prec=55;plan=json.loads(PLAN.read_bytes());cohorts=[];checks=0
        for name,kind,dates,g,u in inputs(path):
            bench=[D(10000)*v/g[0] for v in g];rows=[]
            for wp in plan['weightsPct']:
                w=D(wp)/100
                for policy in plan['policies']:
                    if kind=='annual' and policy['buyLagLabels']:continue
                    curve,ev,fees,turn,cc=simulate(dates,g,u,kind,w,policy);checks+=cc+independent(dates,g,u,kind,w,policy,curve,ev)
                    if wp in (0,100):req(not ev and fees==0,'pure fund no rebalance');checks+=1
                    if wp==0:req(all(close(a,b) for a,b in zip(curve,bench)),'benchmark');checks+=len(curve)
                    rows.append({'weightUSAExtraPct':wp,'policy':policy['name'],'feeEUR':q(fees),'turnoverNotionalEUR':q(turn),'rebalances':sum(e['leg']=='SELL' for e in ev),**metrics(dates,curve,bench,kind)})
            cohorts.append({'name':name,'marks':kind,'start':dates[0],'end':dates[-1],'marksCount':len(dates),'benchmark':metrics(dates,bench,bench,kind),'rows':rows});print(name,len(rows),'checks',checks,flush=True)
        Path(out).write_text(json.dumps({'schema':'NAV200_STATIC_CORE_OVERLAY','scope':plan['scope'],'planSha256':sha(PLAN.read_bytes()),'sourceNAV199Sha256':OLD_SHA,'sourceNAV82Sha256':prev.PLAN['sourceSha256'],'checks':checks,'cohorts':cohorts},sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main(*sys.argv[1:])
