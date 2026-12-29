"""Descriptive audit of exact archived replay. No rerun or destination inference."""
import hashlib,json,sys
from decimal import Decimal
from pathlib import Path
from collections import Counter

PIN='6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212'
SALE={'REDUCE','EXIT'}
BUY={'BUY','ADD'}
FIELDS=('id','signalDate','executionDate','assetId','ticker','action','unitsDelta','notionalEur','feeEur','realizedGainEur','estimatedTaxEur','taxDeferredTransferEur','executionPriceEur','reason')
def require(condition,code):
    if not condition: raise ValueError(code)
def audit(s):
    signals=s['signals']; fills=s['executions']
    require(len({x['id'] for x in signals})==len(signals),'DUP_SIGNAL')
    require(len({x['id'] for x in fills})==len(fills),'DUP_FILL')
    byid={x['id']:x for x in signals}
    require({x['id'] for x in signals if x['executed']}=={x['id'] for x in fills},'FILL_COVERAGE')
    for f in fills:
        r=byid[f['id']]
        require(all(r[k]==f[k] for k in FIELDS),'FILL_MISMATCH')
        require(f['signalDate']<f['executionDate'],'FILL_CAUSAL_DATE')
    ext=[x['auditExtensions'] for x in signals if 'auditExtensions' in x]
    require(len(ext)==1,'AUDIT_CARRIER')
    entries=ext[0]['coreSelectionAudit']
    require(len({e['decisionDate'] for e in entries})==len(entries),'DUP_CORE_CONTEXT')
    ctx={e['decisionDate']:e for e in entries}
    dates=sorted({x['signalDate'] for x in signals})
    rows=[]
    for date in dates:
        same=[x for x in signals if x['signalDate']==date]
        sales=[x for x in same if x['action'] in SALE]
        if len(sales)<2:continue
        acquisitions=[x for x in same if x['action'] in BUY]
        matched=ctx.get(date)
        rows.append(dict(signalDate=date,distinctSaleAssets=len({x['assetId'] for x in sales}),
            saleSignalCount=len(sales),executedSaleCount=sum(x['executed'] for x in sales),
            acquisitionSignalCount=len(acquisitions),executedAcquisitions=sum(x['executed'] for x in acquisitions),
            executedSaleDates=sorted({x['executionDate'] for x in sales if x['executed']}),
            archivedCoreContextExactDate=None if matched is None else {k:matched[k] for k in ('decisionDate','selectedAssetId','selectedTicker','incumbentState','reason')},
            explicitReturnToCoreReasonCount=sum('[CORE_ARCHITECTURE_V1:RETURN_TO_CORE]' in x['reason'] for x in sales),
            destinationIdentity='NOT_EXPORTED',sharedDestinationEffect='NOT_DETERMINABLE'))
    return dict(archiveIdentity='SHA256_PINNED',signals=len(signals),fills=len(fills),
        exactFillFieldComparisons=len(fills)*len(FIELDS),decisionSignalDates=len(dates),
        actions=dict(sorted(Counter(x['action'] for x in signals).items())),
        coreContextEntries=len(entries),coreContextDateSemantics='LEGACY_DATE_LABEL_NOT_ACTUAL_DECISION_BINDING',
        multiSaleDates=rows,explicitSharedDestinationGroups='NOT_EXPORTED',
        historicalFinancialImpact='NOT_DETERMINABLE',noPolicyChange=True)

def main(path):
    raw=Path(path).read_bytes()
    require(hashlib.sha256(raw).hexdigest()==PIN,'ARCHIVE_IDENTITY')
    doc=json.loads(raw,parse_float=Decimal)
    result=audit(doc['session'])
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main(sys.argv[1])
