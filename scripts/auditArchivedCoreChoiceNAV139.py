"""Offline diagnostic of the published 2021–22 replay; no new policy or order.
Uses implied mark prices only while the actually purchased fund is continuously held.
"""
from decimal import Decimal as D, localcontext
import argparse, json, hashlib
from pathlib import Path

ESG='FUND_VANGUARD_ESG_DEVELOPED'
GLOBAL='FUND_VANGUARD_GLOBAL'
CORE=(GLOBAL, ESG, 'EUNL', 'VWCE', 'IWDA')
PIN='6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212'

def require(ok,code):
    if not ok: raise ValueError(code)
def dec(x):
    require(not isinstance(x,bool) and isinstance(x,(D,int)), 'NON_NUMERIC')
    v=D(x);require(v.is_finite(),'NON_FINITE');return v
def audit(s):
    with localcontext() as ctx:
        ctx.prec=45
        cap=dec(s['initialCapitalEur']);require(cap>0 and s['initialPortfolioSource']=='ZERO','NOT_ZERO_START')
        require(not s.get('externalCashFlows'),'EXTERNAL_FLOWS')
        benchmark=s['summary']['structuralCoreBenchmark'];require(benchmark['available'] and benchmark['assetId']==GLOBAL,'BENCHMARK')
        path=s['path'];dates=[p['date'] for p in path];require(dates==sorted(set(dates)),'MARK_ORDER')
        tx=sorted([t for t in s['executions'] if t['assetId']==ESG],key=lambda t:t['executionDate'])
        require(len(tx)>0 and all(t['action'] in ('BUY','ADD') and dec(t['unitsDelta'])>0 and dec(t['executionPriceEur'])>0 and dec(t['feeEur'])==0 and dec(t['estimatedTaxEur'])==0 for t in tx),'NOT_CONTINUOUS_ZERO_FEE_FUND')
        start=tx[0]['executionDate'];end=benchmark['endDate']
        require(start==benchmark['startDate'] and end==dates[-1] and start in dates,'DATE_MISMATCH')
        require(len({t['id'] for t in tx})==len(tx) and all(t['executionDate'] in dates and t['signalDate']<t['executionDate'] for t in tx),'EXECUTION_ID_OR_DATE')
        require(all(abs(dec(t['unitsDelta'])*dec(t['executionPriceEur'])-dec(t['notionalEur']))<D('.00001') for t in tx),'FILL_IDENTITY')
        # A mark is not execution price. Divide it by actual cumulative units,
        # then hold the implied price with a fixed fractional share quantity.
        initial_price=dec(tx[0]['executionPriceEur']);units=D(0);peak=cap;dd=D(0);values=[];seen=set()
        for row in path:
            date=row['date']
            if date<start:continue
            for t in tx:
                if t['executionDate']==date:
                    units+=dec(t['unitsDelta']);seen.add(t['id'])
            mark=row.get('assetValuesEur',{}).get(ESG)
            require(mark is not None and dec(mark)>0 and units>0,'MISSING_HELD_MARK')
            value=cap*dec(mark)/(units*initial_price)
            values.append((date,value));peak=max(peak,value);dd=max(dd,(peak-value)/peak*100)
        require(len(seen)==len(tx) and len(values)==len([x for x in dates if x>=start]),'MARK_COVERAGE')
        require(abs(values[0][1]-cap)<D('.00001'),'INITIAL_MARK_NOT_FILL')
        sig0=[r for r in s['signals'] if r['signalDate']==tx[0]['signalDate']]
        esg=[r for r in sig0 if r['assetId']==ESG and r['id']==tx[0]['id']]
        require(len(esg)==1 and esg[0]['executed'] and abs(dec(esg[0]['notionalEur'])-dec(tx[0]['notionalEur']))<D('.00001'),'SIGNAL_LINK')
        reason=tx[0].get('reason','')
        require('[CORE_ARCHITECTURE_V1:CORE_TOP_UP]' in reason and 'DYNAMIC_CORE_SELECTOR_V1' in reason,'CORE_TOP_UP_NOT_RECORDED')
        final=values[-1][1];g=dec(benchmark['finalEur']);hold=dec(s['summary']['exactHoldFinalEur']);motor=dec(s['summary']['engineFinalEur'])
        require(abs((final-g)+(hold-final)+(motor-hold)-(motor-g))<D('1e-30'),'BRIDGE')
        core_signals=[x for x in s['signals'] if x['assetId'] in CORE]
        result={'diagnostic':'OBSERVED_HELD_MARKS_NOT_INDEPENDENT_MARKET_DATA','start':start,'end':end,'marks':len(values),
                'firstCohortSignalCount':len(sig0),'firstCohortBuyCount':sum(x['action']=='BUY' for x in sig0),
                'firstCoreSignalFields':[dict((k,x.get(k)) for k in ('assetId','ticker','action','timingState','timingScore','consensusScore','targetWeight','recommendedAmountEur','executed')) for x in sig0 if x['assetId'] in CORE],
                'coreFillCount':len(tx),'esgFirstCapitalPct':dec(tx[0]['notionalEur'])/cap*100,
                'structuralTransferMarkers':sum('STRUCTURAL_TRANSFER' in x.get('reason','') for x in core_signals),
                'otherCoreExecutedCount':sum(x['executed'] for x in core_signals if x['assetId']!=ESG),
                'firstMark':values[0][1],'esgImpliedFinalEur':final,'esgImpliedReturnPct':(final/cap-1)*100,
                'esgImpliedMaxDrawdownPct':dd,'globalReportedFinalEur':g,'globalReportedMaxDrawdownPct':dec(benchmark['maxDrawdownPct']),
                'initialCohortReportedFinalEur':hold,'motorReportedFinalEur':motor,'esgMinusGlobalEur':final-g,
                'cohortMinusEsgEur':hold-final,'motorMinusCohortEur':motor-hold,'motorMinusGlobalEur':motor-g,
                'fractionInitialCohortGapExplainedByEsgProxy':(final-g)/(hold-g) if hold!=g else None,
                'selectorRanking':'NOT_EXPORTED','noPolicyChange':True,'notIndependentEvidence':True}
        return result

def main():
    p=argparse.ArgumentParser();p.add_argument('archive',type=Path);args=p.parse_args()
    b=args.archive.read_bytes();require(hashlib.sha256(b).hexdigest()==PIN,'ARCHIVE_IDENTITY')
    a=json.loads(b,parse_float=D);r=audit(a['session'])
    print(json.dumps(r,default=str,indent=2))
if __name__=='__main__':main()
