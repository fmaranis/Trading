"""NAV210: deterministic synthesis of already-open historical reports only.
No price data, network, reserved outcomes, engine changes or trades.
"""
import csv, hashlib, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
DOC=ROOT/'docs'
sources={}
checks=0
def read(n,pattern=None):
    global checks
    files=list(DOC.glob(pattern or f'*NAV{n}_RESULT.json'))
    assert len(files)==1,(n,files)
    p=files[0]; b=p.read_bytes()
    sources[str(p.relative_to(ROOT))]=hashlib.sha256(b).hexdigest()
    checks+=1
    return list(csv.DictReader(b.decode().splitlines())) if p.suffix=='.csv' else json.loads(b)
def pick(row,keys):return {k:row[k] for k in keys.split()}
def eq(a,b,tol=0.00001):
    global checks
    assert abs(a-b)<=tol,(a,b);checks+=1
def one(rows,**kw):
    global checks
    a=[r for r in rows if all(r.get(k)==v for k,v in kw.items())]
    assert len(a)==1,(kw,len(a)); checks+=1;return a[0]
def window(c):
    return {'cohort':c['name'],'start':c.get('start',c.get('from',c.get('investStart'))),'end':c['end']}
series={}
a=read(193);series['193']=[]
for c in a['cohorts']:
    for pol in ['MOMENTUM_5_60','DEFENSIVE_5_60']:
        r=one(c['rows'],policy=pol,scenario='BASE')
        eq(r['endEUR']-r['benchmarkEndEUR'],r['deltaPP']*100,.001)
        eq(r['drawdownPct']-r['benchmarkDDPct'],r['ddDeltaPP'])
        series['193'].append(window(c)|pick(r,'policy scenario endEUR benchmarkEndEUR deltaPP drawdownPct benchmarkDDPct completedSwitches cashLabels feesEUR'))
a=read(194);series['194']=[]
for c in a['cohorts']:
    r=one(c['scenarios'],scenario='BASE'); b=r['bridgeEUR']
    eq(sum(b[k] for k in ['selectionNoWaitNoCost','cashDelayWithFixedDecisions','feesWithFixedDecisions','changedFutureDecisionsResidual']),b['actualNAV193VsGlobal'],.00002)
    eq(r['endEUR']-c['benchmark']['endEUR'],b['actualNAV193VsGlobal'],.00002)
    series['194'].append(window(c)|{'bridgeEUR':b,'neutralizeOneWaitFactor':r['neutralizeOneWaitFactor'],'maxDDPct':r['maxDDPct']})
a=read(195);series['195']=[]
for c in a['cohorts']:
    for pol in ['SLOW_RAW_5','SLOW_DOWNSIDE_5','GLOBAL_ONLY_DOWNSIDE_3']:
        r=one(c['rows'],policy=pol,scenario='BASE')
        series['195'].append(window(c)|pick(r,'policy scenario deltaPP ddDeltaPP ddPct completedSwitches feesEUR'))
a=read(196,'*NAV196_AGGREGATE.csv')
series['196']=[{k:(float(v) if k in ['meanAnnualDeltaPP','medianDDDeltaPP','winPct','n'] else v) for k,v in pick(r,'cohort months scenario policy window meanAnnualDeltaPP medianDDDeltaPP winPct n').items()} for r in a if r['scenario']=='BASE' and r['cohort'] in ['8_COMMON','7_EXTENDED'] and r['policy'] in ['ENTRY_STRENGTH_ALL','ENTRY_LOW_DD_ALL','ENTRY_STRENGTH_GLOBAL_ESG','ENTRY_LOW_DD_GLOBAL_ESG','FIXED_IE0032126645']]
assert len(series['196'])==60;checks+=1
a=read(197);series['197']={'windows':[], 'pitR2':a['pitR2']}
for w in a['windows']:
    r=one(w['breakEven'],benchmark='US_PARENT',roundtripTotalBP=100)
    arm=[x for x in w['arms'] if x['sleevePct']==10 and x['roundtripTotalBP']==100 and x['dragBP']==25]
    assert len(arm)==1;checks+=1
    eq(w['gross']['candidateCagrPct']-w['gross']['usCagrPct'],w['gross']['withinRegionCagrPP'])
    series['197']['windows'].append({'window':w['window'],'gross':w['gross'],'withinRegionShareOfLogExcessPct':w['attribution']['withinRegionShareOfLogExcessPct'],'maxAnnualExtraDragBP100Roundtrip':r['maxAnnualExtraDragBP'],'10pctSleeve100bpRoundtrip25bpAnnual':arm[0]})
p=ROOT/'validation-runs/diagnostics/core-outperformance-profitability-pit-r2-result.json';b=p.read_bytes();sources[str(p.relative_to(ROOT))]=hashlib.sha256(b).hexdigest();r=json.loads(b);checks+=1
assert r['verdict']==a['pitR2']['verdict']=='FAIL_ACTIONABLE_TRANSLATION';checks+=1
for k,l in [('candidateCagrPct','candidateCagrPct'),('usCagrPct','spyCagrPct'),('globalCagrPct','urthCagrPct'),('winningVsUs','periodsBeatingSpy'),('winningVsGlobal','periodsBeatingUrth')]:eq(a['pitR2'][k],r['metrics'][l])
series['197']['independentArchivedPITMetrics']=r['metrics']
a=read(198,'*NAV198_SUMMARY.json');series['198']=[]
for c in a['cohorts']:
    eq((100+c['usaReturnPct'])/(100+c['globalReturnPct'])*100-100,c['relativeReturnPct'],.00001)
    series['198'].append(window(c)|pick(c,'globalReturnPct usaReturnPct relativeReturnPct globalDrawdown usaDrawdown best12ShareOfNetLogPct stress'))
a=read(199);series['199']=a['windows']
for c in a['windows']:eq((100+c['usaReturnPct'])/(100+c['globalReturnPct'])*100-100,c['relativeReturnPct'])
a=read(200);series['200']=[]
for c in a['cohorts']:
    for pol in ['buy_hold','annual_atomic_25bp']:
        r=one(c['rows'],weightUSAExtraPct=20,policy=pol)
        eq(r['endEUR']-c['benchmark']['endEUR'],r['deltaEUR'])
        series['200'].append(window(c)|pick(r,'policy weightUSAExtraPct deltaEUR cagrDeltaPP markDrawdownPct feeEUR')|{'globalDrawdownPct':c['benchmark']['markDrawdownPct']})
a=read(201);series['201']={'shared2007_2013':a['threeAvailableCommonWindow']}
a=read(202);series['202']=[]
for c in a['cohorts']:
    r=one(c['rows'],regionalSleevePct=20,policy='annual_rebalance_25bp')
    eq(r['endEUR']-c['benchmark']['endEUR'],r['deltaEUR'])
    series['202'].append(window(c)|pick(r,'policy regionalSleevePct deltaEUR markDrawdownPct feeEUR')|{'globalDrawdownPct':c['benchmark']['markDrawdownPct']})
for n in [203,204]:
    a=read(n); e=read(n,f'*NAV{n}_EXPOSURE*.json');series[str(n)]=[]
    source_path=next(k for k in sources if k.endswith(f'NAV{n}_RESULT.json'))
    assert e['inputReportSha256']==sources[source_path];checks+=1
    for c in a['cohorts']:
        r=one(c['rows'],method='dynamic',executionLagLabels=3,feeBpPerLeg=25,cashYieldPct=0)
        q=one(e['rows'],cohort=c['name'],delayDynamic=3,feeBpDynamic=25,hypotheticalYieldPct=0)
        eq(r['endEUR']-c['benchmark']['endEUR'],r['deltaEUR'])
        eq(r['endEUR']-q['staticEndEUR'],q['dynamicMinusMatchedEUR'])
        series[str(n)].append(window(c)|pick(r,'deltaEUR markDrawdownPct feesEUR events averageExposurePct')|{'globalDrawdownPct':c['benchmark']['markDrawdownPct'],'matched':q})
a=read(205);series['205']=[]
for c in a['cohorts']:
    r=one(c['rows'],weightEM=20,method='ANNUAL_REBALANCE',feeBpPerLeg=25)
    eq(r['endEUR']-c['globalEndEUR'],r['deltaEUR'])
    series['205'].append(window(c)|pick(r,'deltaEUR drawdownPct drawdownDeltaPP feesEUR')|{'globalDrawdownPct':c['globalDrawdownPct']})
a=read(206);series['206']=[]
for c in a['cohorts']:
    G=one(c['rows'],method='SINGLE_FUND',ids=['IE00B03HD191'],feeBpPerLeg=25)
    for r in c['rows']:
        if r['feeBpPerLeg']==25 and (r['method']!='SINGLE_FUND' or r['ids'][0] in ['IE00B03HD191','IE0032126645','IE0007286036']):
            eq(r['terminalEUR']-G['terminalEUR'],r['deltaVsGlobalEUR'])
            eq(r['timeWeightedDrawdownPct']-G['timeWeightedDrawdownPct'],r['ddDeltaPP'],.00002)
            series['206'].append(window(c)|pick(r,'method ids contributedEUR terminalEUR deltaVsGlobalEUR timeWeightedDrawdownPct ddDeltaPP moneyWeightedPct feesEUR buyLegs'))
a=read(207);series['207']=[]
for r in a['rows']:
    if r['feeBP']==25:
        G=one(a['rows'],start=r['start'],end=r['end'],feeBP=25,strategy='GLOBAL')
        eq(r['terminalEUR']-G['terminalEUR'],r['differenceVsGlobalEUR'])
        series['207'].append(r)
a=read(208);series['208']={'thresholds':a['windows'],'rows':a['rows']}
for r in a['rows']:
    eq(r['usaEUR']-r['globalEUR'],r['usaDeltaEUR'])
    eq(r['fixed80_20EUR']-r['globalEUR'],r['fixedDeltaEUR'])
    eq(r['fixedDeltaEUR'],.2*r['usaDeltaEUR'])
a=read(209);series['209']=[]
for c in a['cohorts']:
    G=one(c['rows'],method='GLOBAL',bp=25)
    for r in c['rows']:
        if r['bp']!=25:continue
        eq(r['terminalEUR']-G['terminalEUR'],r['deltaGlobalEUR'])
        eq(r['ddPct']-G['ddPct'],r['ddDeltaPP'])
        series['209'].append(window(c)|pick(r,'method terminalEUR totalContribEUR deltaGlobalEUR ddPct ddDeltaPP buys usaTargetGrossEUR feesEUR'))
    M=one(c['rows'],method='MOMENTUM20',bp=25);C=one(c['rows'],method='MATCHED_MOMENTUM_EXPOST',bp=25)
    eq(M['usaTargetGrossEUR'],C['usaTargetGrossEUR']);series['209'].append(window(c)|{'method':'MOMENTUM_MINUS_MATCHED_EXPOST','differenceEUR':M['terminalEUR']-C['terminalEUR']})
assert set(series)==set(map(str,range(193,210)));checks+=1
out={'schema':'CORE_DECISION_MATRIX_NAV210','scope':'RESEARCH_ONLY_NO_PRODUCTION_AUTHORITY','benchmark':'IE00B03HD191','allSamplesPreviouslyOpened':True,'sourceSha256':sources,'checks':checks,'series':series,'disposition':{'causalRotation':'REJECT_TESTED_VARIANTS','defensiveTiming':'REJECT_TESTED_VARIANTS','strategicRegionalTilts':'NO_ROBUST_SELECTION','contributionOnlyMomentum':'NO_MATERIAL_TIMING_ALPHA','profitabilityPIT_R2':'FAIL_NO_RETUNING','globalCore':'RETAIN_REFERENCE_NOT_ORDER'}}
print(json.dumps(out,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False))
