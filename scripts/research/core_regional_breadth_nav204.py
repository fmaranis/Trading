"""NAV204 archive-only regional breadth hysteresis and static exposure controls."""
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import datetime as dt,json,sys,math
import core_monthly_relative_nav193 as prev
from core_strategic_overlay_nav200 import metrics,close,dfrac,q
ROOT=Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_REGIONAL_BREADTH_NAV204_PLAN.json'
req=prev.need;sha=prev.sha
def targets(dates,pr,regions):
    x={};checks=0; target=D(1); trace=[]
    for i in range(66,len(dates)):
        if dates[i][:7]==dates[i-1][:7]:continue
        j=i-3;k=j-63
        req(k>=0 and j<i,'causal lookback')
        signs=[pr[r][j]/pr[r][k]>1 for r in regions]
        indep=[F(pr[r][j])>F(pr[r][k]) for r in regions]
        req(signs==indep,'exact signs');checks+=len(regions)
        n=sum(signs);old=target
        if n<=1:target=D('.75')
        elif n>=3:target=D(1)
        expected=D('.75') if sum(indep)<2 else D(1) if sum(indep)>2 else old
        req(target==expected,'exact hysteresis');checks+=1
        x[i]=(target,n,target!=old)
        trace.append({'review':dates[i],'knownThrough':dates[j],'lookback':dates[k],'positive':n,'targetPct':q(target*100),'changed':target!=old})
    return x,checks,trace
def sim(dates,p,signals,fee_bp,lag,rate,mode,static=None):
    f=D(fee_bp)/10000;rate=D(rate)/100;initial=D(1) if mode in ('dynamic','benchmark') else static
    s=10000*initial/p[0];cash=10000*(1-initial);fi=float(s);fc=float(cash);curve=[];weights=[];events=[];checks=0;pending=None;fees=D(0);turn=D(0);review=0
    for i,px in enumerate(p):
        if i:
            days=(dt.date.fromisoformat(dates[i])-dt.date.fromisoformat(dates[i-1])).days;req(days>0,'calendar');g=1+rate*days/365;cash*=g;fc*=float(g)
        I=s*px;V=I+cash
        if mode!='benchmark' and i in signals:
            review+=1;target=signals[i][0] if mode=='dynamic' else static
            if ((mode=='dynamic' and signals[i][2]) or abs(target-I/V)>=D('.10')) and i+lag<len(p):
                req(pending is None,'no overlapping orders');pending=(i+lag,target,i)
        if pending and i==pending[0]:
            _,w,signal=pending;req(signal<=i and signal in signals,'prior signal');gap=w*V-I
            if gap>0:
                amount=gap/(1+w*f);delta=amount;fee=amount*f
                exact=(F(w)*(F(I)+F(cash))-F(I))/(1+F(w)*F(f))
            elif gap<0:
                amount=-gap/(1-w*f);delta=-amount;fee=amount*f
                exact=(F(I)-F(w)*(F(I)+F(cash)))/(1-F(w)*F(f))
            else:amount=delta=fee=D(0);exact=F(0)
            req(close(amount,dfrac(exact)),'rational trade equation');checks+=1
            if amount>D('1e-35'):
                s+=delta/px;cash-=delta+fee;fees+=fee;turn+=amount
                # Independently solve float ledger using same previously selected target.
                fI=fi*float(px);fV=fI+fc;fg=float(w)*fV-fI
                independent_delta=fg/(1+float(w*f)) if fg>0 else fg/(1-float(w*f))
                fi+=independent_delta/float(px);fc-=independent_delta+abs(independent_delta)*float(f)
                post=s*px+cash;req(close(V,post+fee) and close(s*px,w*post),'cash ledger and exact target');checks+=2
                events.append({'signalIndex':signal,'i':i,'direction':'BUY' if delta>0 else 'SELL','targetPct':q(w*100),'notionalEUR':q(amount),'feeEUR':q(fee)})
            pending=None
        v=s*px+cash;req(v>0 and s>=0 and cash>=D('-1e-39'),'long only self-financing');checks+=1
        req(abs(float(v)-(fi*float(px)+fc))<=1e-8*max(1,float(v)),'independent full floating replay');checks+=1
        curve.append(v);weights.append(s*px/v)
    req(pending is None,'no abandoned execution');return dict(curve=curve,mean=sum(weights)/len(weights),events=events,fees=fees,turn=turn,checks=checks,reviews=review,low=min(weights),high=max(weights))
def main(source,out):
 with localcontext() as ctx:
    ctx.prec=55;pl=json.loads(PLAN.read_bytes());data=prev.load(source);cohorts=[];checks=0
    for name,ids,n in [('NAV82_EXTENDED',[k for k in data if k!=prev.SHORT],3121),('NAV82_RECENT',list(data),1689)]:
        dates,pr=prev.common(data,ids);req(len(dates)==n,'calendar coverage');p=pr[prev.GLOBAL];signal,c,trace=targets(dates,pr,pl["regional"]);checks+=c;bench=[D(10000)*a/p[0] for a in p];rows=[]
        ref=sim(dates,p,signal,0,0,0,'benchmark');req(all(close(a,b) for a,b in zip(ref['curve'],bench)),'benchmark');checks+=ref['checks']+len(dates)
        for rate in pl['cashYieldPct']:
            for fee in pl['feesBp']:
                for lag in pl['executionLagLabels']:
                    dyn=sim(dates,p,signal,fee,lag,rate,'dynamic')
                    static=sim(dates,p,signal,fee,lag,rate,'static75',D('.75'))
                    same=sim(dates,p,signal,fee,lag,rate,'staticTargetExPost',dyn['mean'])
                    for method,r,init in [('dynamic',dyn,D(1)),('static75',static,D('.75')),('staticTargetExPost',same,dyn['mean'])]:
                        checks+=r['checks'];row={'method':method,'cashYieldPct':rate,'feeBpPerLeg':fee,'executionLagLabels':lag,'initialWeightPct':q(init*100),'averageExposurePct':q(r['mean']*100),'minMarkedExposurePct':q(r['low']*100),'maxMarkedExposurePct':q(r['high']*100),'events':len(r['events']),'feesEUR':q(r['fees']),'turnoverEUR':q(r['turn']),'reviews':r['reviews'],**metrics(dates,r['curve'],bench,'daily_common')}
                        if method=='dynamic':row['deltaVsStaticTargetExPostEUR']=q(r['curve'][-1]-same['curve'][-1]);row['deltaVsStatic75EUR']=q(r['curve'][-1]-static['curve'][-1]);row['eventTrace']=r['events']
                        rows.append(row)
        cohorts.append({'name':name,'start':dates[0],'end':dates[-1],'marksCount':n,'firstSignal':dates[min(signal)],'signals':len(signal),'signalTrace':trace,'benchmark':metrics(dates,bench,bench,'daily_common'),'rows':rows});print(name,len(rows),'checks',checks,flush=True)
    Path(out).write_text(json.dumps({'schema':'NAV204_CORE_REGIONAL_BREADTH','scope':pl['scope'],'planSha256':sha(PLAN.read_bytes()),'sourceNAV82Sha256':prev.PLAN['sourceSha256'],'checks':checks,'cohorts':cohorts},sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main(*sys.argv[1:])
