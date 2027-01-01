"""Independent Decimal daily holdings/settlement verifier for fixed sequence NAV194."""
from pathlib import Path
from decimal import Decimal as D, localcontext
import json,sys,hashlib
import core_monthly_relative_nav193 as prev
def need(v,m):
    if not v:raise ValueError('NAV194_VERIFY_'+m)
def run(path,report):
    with localcontext() as ctx:
        ctx.prec=55
        d=prev.load(path);r=json.loads(Path(report).read_bytes());count=0
        def eq(x,y,tol=D('0.000002')):
            nonlocal count
            need(abs(D(str(x))-D(str(y)))<=tol,'NUMERIC');count+=1
        keys=sorted(d);d8,p8=prev.common(d,keys);d7,p7=prev.common(d,[k for k in keys if k!=prev.SHORT]);same={k:[d[k][dt] for dt in d8] for k in p7}
        for name,dates,prices in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            c=next(x for x in r['cohorts'] if x['name']==name);start=dates.index(c['start']);need(start==129 and dates[-1]==c['end'],'DATES')
            index={v:i for i,v in enumerate(dates)};events={index[x['sale']]:x for x in c['fixedSchedule']}
            # Independently calculate daily ledger and drawdown on each mark.
            for sc in prev.PLAN['executionScenarios']:
                row=next(x for x in c['scenarios'] if x['scenario']==sc['name']);fee=D(sc['feeBpPerLeg'])/10000;gap=sc['cashLabels'];holding=prev.GLOBAL;units=D(10000)/prices[holding][start];cash=D(0);booked=D(0);pending=None;peak=D(10000);dd=D(0);nolag=0
                for i in range(start,len(dates)):
                    if i in events:
                        e=events[i];need(pending is None and holding==e['source'] and index[e['signal']]+1==i,'SALE');gross=units*prices[holding][i];f=gross*fee;cash=gross-f;booked+=f;units=D(0);holding=None;pending=(e['destination'],i+gap)
                    if pending and i==pending[1]:
                        holding=pending[0];f=cash*fee;booked+=f;units=(cash-f)/prices[holding][i];cash=D(0);pending=None
                    v=units*prices[holding][i] if holding else cash;nolag+=int(holding is None);peak=max(peak,v);dd=min(dd,v/peak-1);need(v>0,'VALUE')
                need(pending is None,'CLOSE')
                eq(v,row['endEUR']);eq((v/10000-1)*100,row['returnPct']);eq(dd*100,row['maxDDPct']);eq(booked,row['feesEUR']);eq(nolag,row['cashLabels'])
                for leg,neutral in zip(row['legs'],row['neutralizeOneWaitFactor'],strict=True):
                    factor=prices[leg['destination']][leg['saleIndex']]/prices[leg['destination']][leg['buyIndex']]
                    eq(factor,leg['waitFactor']);eq(v/factor,neutral['counterfactualEndEUR']);eq(v/factor-D(str(c['benchmark']['endEUR'])),neutral['deltaVsGlobalEUR'])
                eq(sum(D(str(x)) for k,x in row['bridgeEUR'].items() if k!='actualNAV193VsGlobal'),row['bridgeEUR']['actualNAV193VsGlobal'],D('0.000004'))
            for k,stats in c['universe'].items():
                units=D(10000)/prices[k][start];peak=D(10000);dd=D(0)
                for x in prices[k][start:]:v=units*x;peak=max(peak,v);dd=min(dd,v/peak-1)
                eq(v,stats['endEUR']);eq(dd*100,stats['maxDDPct'])
        print(count,'independent daily holdings controls PASS')
if __name__=='__main__':run(*sys.argv[1:])
