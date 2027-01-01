"""Independent exact rational products and power inversion, not importing NAV197 runner."""
from pathlib import Path
from fractions import Fraction as F
import json, hashlib, math, sys
P=Path(__file__).with_name('core_profitability_net_frontier_nav197_plan.json');plan=json.loads(P.read_text())
root=P.resolve().parents[2]/'validation-runs/diagnostics'
N=0
def check(x):
    global N
    assert x
    N+=1
def near(x,y):
    check(abs(float(x)-float(y))<max(2e-8,abs(float(y))*1e-10))
def read(name):
    p=root/name;b=p.read_bytes()
    check(hashlib.sha256(b).hexdigest()==plan['sources'][name]);return json.loads(b,parse_float=F)
def wealth(values):return math.prod([F(1)+x/F(100) for x in values])
def main(path):
    r=json.loads(Path(path).read_text());check(r['planSha256']==hashlib.sha256(P.read_bytes()).hexdigest());check(r['sourceSha256']==plan['sources'])
    inp=read('core-outperformance-profitability-v1-input.json');orig=read('core-outperformance-profitability-v1-result.json');sl=read('core-outperformance-profitability-sleeve-economics-v1.json');pit=read('core-outperformance-profitability-pit-r2-result.json');direct=read('core-outperformance-profitability-direct-stock-implementation-2026-09-27.json');live=read('core-outperformance-profitability-live-implementation-evidence-2026-09-27.json')
    weights={s['label']:s['sleevePct']/100 for s in sl['cases']}
    for row in r['windows']:
        a=inp[row['name']];C=wealth(a['candidateMonthlyPct'].values());U=wealth(a['usParentMonthlyPct'].values());G=(a['globalProxy']['adjustedCloseEnd']/a['globalProxy']['adjustedCloseStart'] if row['name']=='diagnostic' else wealth(a['developedGlobalMonthlyPct'].values()));check(len(a['candidateMonthlyPct'])==72);check(C/U*U/G==C/G)
        c,u,g=[float(v)**(1/6)-1 for v in (C,U,G)]
        for k,v in [('candidate',C),('usParent',U),('globalProxy',G),('candidateCagrPct',c*100),('usCagrPct',u*100),('globalCagrPct',g*100),('totalExcessCagrPP',(c-g)*100),('withinRegionCagrPP',(c-u)*100),('regionalCagrPP',(u-g)*100)]:near(row['gross'][k],v)
        near(row['attribution']['candidateOverGlobal'],C/G);near(row['attribution']['candidateOverUS'],C/U);near(row['attribution']['usOverGlobal'],U/G);near(row['attribution']['withinRegionShareOfLogExcessPct'],100*math.log(float(C/U))/math.log(float(C/G)));near(row['attribution']['terminalEURScale13000Region'],13000*(U-G));near(row['attribution']['terminalEURScale13000WithinRegion'],13000*(C-U))
        check(len(row['arms'])==45);check(len(row['breakEven'])==6)
        for t in row['breakEven']:
            B=U if t['benchmark']=='US_PARENT' else G
            rt=(1-F(t['roundtripTotalBP'],20000))**2;f=F(str(t['maxAnnualExtraDragBP']))/10000
            # Verify equality in wealth rather than computing the same sixth root.
            near(C*rt*(1-f)**6,B)
            for k,v in t['maxOneSidedTurnoverPctAtPerTradeBP'].items():near(F(str(v))/100*2*F(k)/10000,f)
        for s in row['arms']:
            w=weights[s['sleeve']];near(s['sleevePct'],w*100)
            rate=F(s['dragBP'],10000);rt=(1-F(s['roundtripTotalBP'],20000))**2
            net=(1-rate)**6*rt*C
            terminal=(1-w)*U+w*net
            near(s['terminalExcessEURScale13000'],13000*(terminal-U));near(s['portfolioCagrPct'],100*(float(terminal)**(1/6)-1));near(s['excessVsUSPP'],s['portfolioCagrPct']-u*100)
            # Invert the reported gross required sleeve CAGR.
            reqgross=F(str(s['requiredGrossSleeveCagrFor2ppPortfolioPct']))/100+1
            near((1-w)*U+w*reqgross**6*(1-rate)**6*rt,(1+u+.02)**6)
        for label in ('REFERENCE_10','MEDIUM_BINDING_MIN','MEDIUM_BINDING_MAX'):
            records=[s for s in row['arms'] if s['sleeve']==label and s['roundtripTotalBP']==100]
            check(all(records[i]['terminalExcessEURScale13000']>records[i+1]['terminalExcessEURScale13000'] for i in range(len(records)-1)))
    C,U,G=(wealth(x[k] for x in pit['periodResults']) for k in ('portfolioReturnPct','spyReturnPct','urthReturnPct'))
    b=r['pitR2'];near(b['candidateCagrPct'],(float(C)**.2-1)*100);near(b['usCagrPct'],(float(U)**.2-1)*100);near(b['globalCagrPct'],(float(G)**.2-1)*100);near(C*(1-F(str(b['maxExtraDragToMatchUsBP']))/10000)**5,U);check(b['verdict']=='FAIL_ACTIONABLE_TRANSLATION');check(b['winningVsUs']==0 and b['winningVsGlobal']==1)
    near(r['directArchive']['minimumExactReplicationEur'],direct['exactReplication']['allPositionsAtLeastOneShareMinimumCapitalEur']);check(r['directArchive']['positions']==46)
    for s in r['directArchive']['scenarios']:
        orig=next(x for x in direct['scenarios'] if x['capitalEur']==s['capitalEur'])
        check(orig['executablePositions']==s['executablePositions']);near(s['selectedWeightRepresentedPct'],orig['selectedWeightRepresentedPct']);near(s['buyExplicitCostPctOfCapital'],orig['buyExplicitCostPctOfCapital'])
    for s in r['liveArchive']:
        orig=next(x for x in live['evidence'] if x['ticker']==s['ticker']);near(s['sinceInceptionExcessBeforeTaxPP'],orig['excessBeforeTaxPctPoints']['sinceInception'])
    print(N,'independent exact rational/economic inversion checks PASS')
if __name__=='__main__':main(sys.argv[1])
