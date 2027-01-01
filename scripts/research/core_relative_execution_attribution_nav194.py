"""NAV194 fixed causal NAV193 base decisions; retrospective decomposition only."""
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D, localcontext
import json,sys,hashlib
import core_monthly_relative_nav193 as prev
SHA193='f5b5dc0228026cb1128f84f1185c7140655f63b99bc2b7f30f88dbd75dbe9001'
ROOT=Path(__file__).parent
G=prev.GLOBAL;START=129
def need(v,m):
    if not v:raise ValueError('NAV194_'+m)
def q(v):return round(float(v),6)
def pct(v):return q(v*100)
def stats(curve):
    peak=curve[0];dd=F(0)
    for x in curve:peak=max(peak,x);dd=min(dd,x/peak-1)
    return dict(endEUR=q(curve[-1]),returnPct=pct(curve[-1]/curve[0]-1),maxDDPct=pct(dd))
def frozen_schedule(run):
    sell=[e for e in run['events'] if e['type']=='SELL']; buy=[e for e in run['events'] if e['type']=='BUY']
    need(len(sell)==len(buy) and not run['pending'],'OPEN_OR_UNFUNDED_BASE')
    result=[]
    for a,b in zip(sell,buy,strict=True):
        need(a['signal']==b['signal'] and a['to']==b['to'] and a['i']==a['signal']+1 and b['i']==a['i']+3,'IDENTITY')
        result.append((a['signal'],a['i'],a['from'],a['to']))
    return result
def segment(prices,seq,gap,bp):
    """Fixed signals/sales; use exact price ratio, not the strategy's loop."""
    n=len(prices[G]);wealth=F(10000);pos=G;anchor=START;fee=F(bp,10000);curve=[];fees=F(0);legs=[];wait_factor=F(1);fee_factor=F(1);cash_count=0
    for sig,sell,src,dst in seq:
        buy=sell+gap
        need(src==pos and anchor<=sig<sell<=buy<n and sell==sig+1 and src!=dst,'OVERLAP_OR_UNFUNDED')
        curve.extend(wealth*prices[src][i]/prices[src][anchor] for i in range(anchor,sell))
        gross=wealth*prices[src][sell]/prices[src][anchor];f1=gross*fee;cash=gross-f1;fees+=f1
        curve.extend([cash]*gap);cash_count+=gap
        f2=cash*fee;fees+=f2;wealth=cash-f2
        # Relative to immediate destination purchase on same sale day.
        factor=prices[dst][sell]/prices[dst][buy]
        wait_factor*=factor;fee_factor*=(1-fee)**2
        legs.append(dict(signalIndex=sig,saleIndex=sell,buyIndex=buy,source=src,destination=dst,waitFactor=q(factor),waitFactorExact=str(factor),destinationReturnDuringCashPct=pct(1/factor-1),feesEUR=q(f1+f2)))
        pos=dst;anchor=buy
    curve.extend(wealth*prices[pos][i]/prices[pos][anchor] for i in range(anchor,n))
    need(len(curve)==n-START and min(curve)>0,'MARKS')
    return curve,dict(feesEUR=q(fees),cashLabels=cash_count,waitFactor=q(wait_factor),feeFactor=q(fee_factor),legs=legs),wait_factor,fee_factor
def run(path,prior,out):
    need(hashlib.sha256(Path(prior).read_bytes()).hexdigest()==SHA193,'PRIOR_HASH')
    old=json.loads(Path(prior).read_bytes());d=prev.load(path);keys=sorted(d);d8,p8=prev.common(d,keys);d7,p7=prev.common(d,[k for k in keys if k!=prev.SHORT]);same={k:[d[k][dt] for dt in d8] for k in p7}
    rows=[];checks=0
    p=next(x for x in prev.PLAN['policies'] if x['name']=='MOMENTUM_5_60');base_sc=next(x for x in prev.PLAN['executionScenarios'] if x['name']=='BASE')
    with localcontext() as ctx:
        ctx.prec=50
        for name,dates,prices in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            oldrow=next(x for x in old['cohorts'] if x['name']==name)
            base=prev.simulate(dates,prices,p,base_sc);seq=frozen_schedule(base);fpr={k:list(map(F,v)) for k,v in prices.items()}
            hold={k:stats([F(10000)*v[i]/v[START] for i in range(START,len(dates))]) for k,v in fpr.items()}
            bm=[F(10000)*fpr[G][i]/fpr[G][START] for i in range(START,len(dates))]
            ideal,_,_,_=segment(fpr,seq,0,0)
            scenarios=[]
            for sc in prev.PLAN['executionScenarios']:
                gap,bp=sc['cashLabels'],sc['feeBpPerLeg']
                marks,meta,waitfactor,feefactor=segment(fpr,seq,gap,bp)
                zero,_,wf0,ff0=segment(fpr,seq,gap,0)
                need(wf0==waitfactor and ff0==1 and ideal[-1]*waitfactor==zero[-1] and zero[-1]*feefactor==marks[-1],'EXACT_FACTORS');checks+=4
                actual=prev.simulate(dates,prices,p,sc);actual_row=next(x for x in oldrow['rows'] if x['policy']==p['name'] and x['scenario']==sc['name'])
                need(abs(float(actual['curve'][-1])-actual_row['endEUR'])<1e-6,'NAV193_PARITY');checks+=1
                actual_seq=[(e['signal'],e['i'],e['from'],e['to']) for e in actual['events'] if e['type']=='SELL'];need(actual_seq==seq,'FIXED_SEQUENCE_ACTUAL');checks+=1
                if sc['name']=='BASE':
                    need(len(marks)==len(actual['curve']),'BASE_MARK_COUNT')
                    for x,y in zip(marks,actual['curve'],strict=True):need(abs(float(x)-float(y))<1e-9,'BASE_MARK_PARITY');checks+=1
                # Additive bridge in terminal EUR: same initial capital, exact.
                selection=ideal[-1]-bm[-1];delay=zero[-1]-ideal[-1];cost=marks[-1]-zero[-1];adaptive=F(actual['curve'][-1])-marks[-1]
                need(selection+delay+cost+adaptive==F(actual['curve'][-1])-bm[-1],'BRIDGE');checks+=1
                neutral=[dict(signal=dates[e['signalIndex']],destination=e['destination'],counterfactualEndEUR=q(marks[-1]/F(e['waitFactorExact'])),deltaVsGlobalEUR=q(marks[-1]/F(e['waitFactorExact'])-bm[-1])) for e in meta['legs']]
                scenarios.append(dict(scenario=sc['name'],**stats(marks),deltaPP=pct((marks[-1]-bm[-1])/10000),**meta,neutralizeOneWaitFactor=neutral,bridgeEUR=dict(selectionNoWaitNoCost=q(selection),cashDelayWithFixedDecisions=q(delay),feesWithFixedDecisions=q(cost),changedFutureDecisionsResidual=q(adaptive),actualNAV193VsGlobal=q(selection+delay+cost+adaptive)),actualNAV193EndEUR=actual_row['endEUR']))
            rows.append(dict(name=name,start=dates[START],end=dates[-1],universe=hold,benchmark=stats(bm),fixedSchedule=[dict(signal=dates[s],sale=dates[i],source=src,destination=dst) for s,i,src,dst in seq],scenarios=scenarios))
    result=dict(schema='NAV194_FIXED_DECISION_EXECUTION_ATTRIBUTION',scope='RETROSPECTIVE_CONSUMED_SAMPLE_NO_ADMISSION',sourceSha256=prev.PLAN['sourceSha256'],prior193Sha256=SHA193,checks=checks,cohorts=rows)
    Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n');print(checks,'exact checks PASS')
if __name__=='__main__':run(*sys.argv[1:])
