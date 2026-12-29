"""Audit the archived 2021–22 replay only. No prices fetched, no engine decisions.
The July-versus-November comparison is confined to the observed exit price,
not a hypothetical terminal strategy. The original signed amounts are preserved."""
import argparse,hashlib,json
from collections import Counter,defaultdict
from datetime import date
from decimal import Decimal as D
from pathlib import Path
EXPECTED='6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212'
IDS=('FUND_VANGUARD_EMERGING','IS3N')
CORE='FUND_VANGUARD_ESG_DEVELOPED'
EPS=D('0.00001')
def close(a,b):
    if abs(a-b)>EPS: raise ValueError(f'accounting mismatch {a} {b}')
def audit(raw):
    if hashlib.sha256(raw).hexdigest()!=EXPECTED:raise ValueError('wrong source archive')
    a=json.loads(raw,parse_float=D);s=a['session'];p=s['path'];sigs=s['signals'];es=s['executions'];pos={x['assetId']:x for x in s['positions']}
    assert s['startDate']=='2021-01-01' and s['summary']['endDate']=='2022-12-30' and len(p)==516 and len(sigs)==558 and len(es)==10
    assert a['metadata']['exportedAt']=='2026-12-24T09:50:20.560Z' and a['metadata']['publishedAt']=='2026-12-24T09:50:21.379Z'
    dates=[x['date'] for x in p];assert dates==sorted(set(dates))
    by={x['date']:x for x in p};sig={x['id']:x for x in sigs};assert len(sig)==len(sigs)
    byexec=defaultdict(list);checks=0
    for e in es:
        q=sig[e['id']];assert q['executed'] is True
        for k in ('signalDate','executionDate','ticker','action','unitsDelta','notionalEur','feeEur','estimatedTaxEur','realizedGainEur','executionPriceEur','reason'):assert e[k]==q[k];checks+=1
        close(abs(e['unitsDelta'])*e['executionPriceEur'],e['notionalEur']);checks+=1
        byexec[e['executionDate']].append(e)
    cash_residuals=[];units=defaultdict(lambda:D(0))
    for i,x in enumerate(p):
        values=x['assetValuesEur'];close(sum(values.values()),x['investedEur']);close(x['investedEur']+x['cashEur'],x['equityEur']);checks+=2
        for e in byexec[x['date']]:units[e['assetId']]+=e['unitsDelta']
        for k,val in values.items():
            assert units[k]>=-EPS
            if abs(units[k])<EPS:close(val,D(0))
            else:assert val>0
            checks+=1
        if i:
            moves=sum((e['notionalEur'] if e['unitsDelta']<0 else -e['notionalEur'])-e['feeEur']-e['estimatedTaxEur'] for e in byexec[x['date']])
            prior=p[i-1]['cashEur'];cash_residuals.append((x['date'],x['cashEur']-prior-moves))
    entries=[]
    for k in IDS:
        buy,red,exit=[e for e in es if e['assetId']==k];assert [buy['action'],red['action'],exit['action']]==['BUY','REDUCE','EXIT']
        close(buy['unitsDelta']+red['unitsDelta']+exit['unitsDelta'],D(0))
        gross=red['notionalEur']+exit['notionalEur']-buy['notionalEur']
        fees=sum(e['feeEur'] for e in (buy,red,exit))
        close(gross-fees,pos[k]['finalNetProfitEur']);close(gross,pos[k]['finalGrossProfitEur'])
        assert red['estimatedTaxEur']==exit['estimatedTaxEur']==0 and red['taxDeferredTransferEur']==exit['taxDeferredTransferEur']==0
        # Both event prices are archived executions, avoiding unavailable post-sale prices.
        gross_avoid=-red['unitsDelta']*(red['executionPriceEur']-exit['executionPriceEur'])
        remaining=buy['unitsDelta']+red['unitsDelta']
        mark_diff=by[red['executionDate']]['assetValuesEur'][k]-remaining*red['executionPriceEur']
        # Execution and closing portfolio marks may differ; report rather than equate.
        assert remaining>0 and by[red['executionDate']]['assetValuesEur'][k]>0
        close(by[exit['executionDate']]['assetValuesEur'][k],D(0))
        post=[x for x in p if x['date']>=exit['executionDate']]
        assert all(x['assetValuesEur'][k]==0 for x in post)
        decisions=[]
        for e in (red,exit):
            q=sig[e['id']];assert q['structuralDowntrend']
            decisions.append({key:q[key] for key in ('signalDate','executionDate','action','consensusScore','favorableVotes','unfavorableVotes','structuralDowntrend','positionDeteriorationStreakSessions','targetWeight','currentWeight','recommendedAmountEur','notionalEur','feeEur','executionPriceEur','trendProtectionV1Action','trendProtectionV1SuggestedReductionPct','trendStructureState','reason') if key in q})
        entries.append({'assetId':k,'ticker':buy['ticker'],'cost':buy['notionalEur'],'grossProceeds':red['notionalEur']+exit['notionalEur'],'grossProfit':gross,'fees':fees,'netProfit':gross-fees,'reducedFraction':-red['unitsDelta']/buy['unitsDelta'],'priorJulyMark':by[red['signalDate']]['assetValuesEur'][k],'remainingJulyMark':by[red['executionDate']]['assetValuesEur'][k],'remainingJulyMarkMinusExecutionValue':mark_diff,'priorNovemberMark':by[exit['signalDate']]['assetValuesEur'][k],'grossAvoidedJulyToNovember':gross_avoid,'netAvoidedBeforeCashInterest':gross_avoid-red['feeEur'],'postExitMarks':'NOT_AVAILABLE_ZERO_POSITION','zeroMarkSessionsAfterExit':len(post),'decisions':decisions})
        checks+=10+len(post)
    add=es[-1];assert add['assetId']==CORE and add['action']=='ADD' and add['executionDate']=='2022-12-02'
    q=sig[add['id']];assert q['timingState']=='WAIT' and 'CORE_TOP_UP' in add['reason'] and q['trendStructureState']=='HEALTHY_UPTREND'
    current_units=sum(e['unitsDelta'] for e in es if e['assetId']==CORE)
    price=p[-1]['assetValuesEur'][CORE]/current_units;terminal=add['unitsDelta']*price
    out=[]
    for d in ('2022-07-04','2022-11-02','2022-12-02'):
        i=dates.index(d);prior=p[i-1];now=p[i];moves=sum((e['notionalEur'] if e['unitsDelta']<0 else -e['notionalEur'])-e['feeEur']-e['estimatedTaxEur'] for e in byexec[d])
        resid=now['cashEur']-prior['cashEur']-moves
        out.append({'date':d,'beforeCash':prior['cashEur'],'afterCash':now['cashEur'],'netExecutedCashFlow':moves,'nonTradeCashResidual':resid,'cashWeightBefore':prior['cashEur']/prior['equityEur'],'cashWeightAfter':now['cashEur']/now['equityEur']})
    close(sum(x[1] for x in cash_residuals),D('2.660960')) # identity over archived marks after initial trading session
    return {'scope':'ARCHIVE_DESCRIPTIVE_NO_MOTOR_CHANGE','sourceSha256':EXPECTED,'period':[s['startDate'],s['summary']['endDate']],'pathSessions':len(p),'signalEvents':len(sigs),'executionEvents':len(es),'independentChecks':checks,'emerging':entries,'cashTransitions':out,'julyToNovemberDays':(date.fromisoformat('2022-11-02')-date.fromisoformat('2022-07-04')).days,'novemberToDecemberDays':30,'decCoreAdd':{'cost':add['notionalEur'],'remainingValue':terminal,'netChange':terminal-add['notionalEur'],'timingState':q['timingState'],'consensusScore':q['consensusScore'],'trendStructureState':q['trendStructureState'],'reason':add['reason']},'emergingNetLoss':sum(x['netProfit'] for x in entries),'partialReductionNetAvoidedBeforeInterest':sum(x['netAvoidedBeforeCashInterest'] for x in entries),'postExitReturn':'NOT_IDENTIFIABLE_FROM_ARCHIVE','bridgeMotorMinusHold':s['summary']['engineFinalEur']-s['summary']['exactHoldFinalEur'],'nonTradeCashResidual':sum(x[1] for x in cash_residuals)}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('archive',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    a.output.write_text(json.dumps(audit(a.archive.read_bytes()),default=str,sort_keys=True,indent=2)+'\n')
