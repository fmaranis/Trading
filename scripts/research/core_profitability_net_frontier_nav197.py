"""NAV197: exact archived gross signal reconciliation, economic friction frontier.
No market fetch, no future sealed outcome, no strategy admission.
"""
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2];PLAN=Path(__file__).with_name('core_profitability_net_frontier_nav197_plan.json')
P=json.loads(PLAN.read_text())
def req(x,m):
    if not x: raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(n):
    b=(ROOT/'validation-runs/diagnostics'/n).read_bytes();req(sha(b)==P['sources'][n],n);return json.loads(b,parse_float=D)
def d(f):return D(f.numerator)/D(f.denominator) if isinstance(f,F) else D(f)
def product(seq):
    w=F(1)
    for x in seq:w*=1+F(x)/100
    return w
def annual(w,n):return d(w)**(D(1)/n)-1
def q(x):return float(d(x).quantize(D('0.000000001')))
def main(out):
    with localcontext() as ctx:
        ctx.prec=55
        inp=load('core-outperformance-profitability-v1-input.json');gross=load('core-outperformance-profitability-v1-result.json')
        archived=load('core-outperformance-profitability-sleeve-economics-v1.json');pit=load('core-outperformance-profitability-pit-r2-result.json')
        direct=load('core-outperformance-profitability-direct-stock-implementation-2026-09-27.json');live=load('core-outperformance-profitability-live-implementation-evidence-2026-09-27.json')
        weights={x['label']:D(x['sleevePct'])/100 for x in archived['cases'] if x['label'] in ('MEDIUM_BINDING_MIN','MEDIUM_BINDING_MAX','REFERENCE_10')}
        result={'schema':'NAV197_PROFITABILITY_NET_FRONTIER_RESULT','scope':P['scope'],'planSha256':sha(PLAN.read_bytes()),'sourceSha256':P['sources'],'windows':[]}
        for name in ['diagnostic','confirmation']:
            row=inp[name]; keys=sorted(row['candidateMonthlyPct']);req(len(keys)==72 and keys==sorted(row['usParentMonthlyPct']), 'coverage')
            C=product(row['candidateMonthlyPct'][k] for k in keys);U=product(row['usParentMonthlyPct'][k] for k in keys)
            if name=='diagnostic':
                g=row['globalProxy'];G=F(g['adjustedCloseEnd'])/F(g['adjustedCloseStart'])
            else:
                req(keys==sorted(row['developedGlobalMonthlyPct']),'global coverage');G=product(row['developedGlobalMonthlyPct'][k] for k in keys)
            c,u,g=map(lambda x:annual(x,D(6)),[C,U,G])
            req(abs(c*100-gross[name]['candidate']['cagrPct'])<D('1e-8'),'candidate archival')
            req(abs(u*100-gross[name]['usParent']['cagrPct'])<D('1e-8'),'parent archival')
            footprint={'candidate':q(C),'usParent':q(U),'globalProxy':q(G),'candidateCagrPct':q(c*100),'usCagrPct':q(u*100),'globalCagrPct':q(g*100),'totalExcessCagrPP':q((c-g)*100),'regionalCagrPP':q((u-g)*100),'withinRegionCagrPP':q((c-u)*100)}
            relative={'candidateOverUS':q(C/U),'usOverGlobal':q(U/G),'candidateOverGlobal':q(C/G),'withinRegionShareOfLogExcessPct':q((d(C/U).ln()/d(C/G).ln())*100),
               'terminalEURScale13000Region':q(D(13000)*d(U-G)),'terminalEURScale13000WithinRegion':q(D(13000)*d(C-U))}
            break_even=[]
            for b,B in [('US_PARENT',U),('GLOBAL_PROXY',G)]:
                for total in (0,50,100):
                    rt=(1-D(total)/20000)**2
                    fmax=1-(d(B)/(d(C)*rt))**(D(1)/6)
                    break_even.append({'benchmark':b,'roundtripTotalBP':total,'maxAnnualExtraDragBP':q(fmax*10000),'maxOneSidedTurnoverPctAtPerTradeBP':{str(k):q(max(D(0),fmax)*D(10000)/(2*k)*100) for k in (20,50,100)}})
            arms=[]
            for label,w in sorted(weights.items()):
                for drag in (0,10,25,50,100):
                    for total in (0,50,100):
                        cost=(1-D(drag)/10000)**6*(1-D(total)/20000)**2
                        net_c=d(C)*cost
                        blend=(1-w)*d(U)+w*net_c
                        net_cagr=annual(blend,D(6)); target=(1+u+D('.02'))**6
                        required=(target-(1-w)*d(U))/w/cost
                        arms.append({'sleeve':label,'sleevePct':q(w*100),'dragBP':drag,'roundtripTotalBP':total,'portfolioCagrPct':q(net_cagr*100),'excessVsUSPP':q((net_cagr-u)*100),'terminalExcessEURScale13000':q(D(13000)*(blend-d(U))),'requiredGrossSleeveCagrFor2ppPortfolioPct':q(annual(required,D(6))*100)})
            result['windows'].append({'name':name,'window':row['window'],'gross':footprint,'attribution':relative,'breakEven':break_even,'arms':arms})
        periods=pit['periodResults'];req(len(periods)==5,'pit periods')
        C,U,G=(product([x[k] for x in periods]) for k in ['portfolioReturnPct','spyReturnPct','urthReturnPct'])
        cg,ug,gg=map(lambda x:annual(x,D(5)),[C,U,G])
        for k,x in [('candidateCagrPct',cg),('spyCagrPct',ug),('urthCagrPct',gg)]:req(abs(x*100-pit['metrics'][k])<D('1e-8'),'pit result')
        result['pitR2']={'verdict':pit['verdict'],'candidateCagrPct':q(cg*100),'usCagrPct':q(ug*100),'globalCagrPct':q(gg*100),'excessVsUsPP':q((cg-ug)*100),'excessVsGlobalPP':q((cg-gg)*100),'winningVsUs':sum(x['portfolioReturnPct']>x['spyReturnPct'] for x in periods),'winningVsGlobal':sum(x['portfolioReturnPct']>x['urthReturnPct'] for x in periods),'maxExtraDragToMatchUsBP':q((1-(d(U)/d(C))**(D(1)/5))*10000),'nextAction':pit['nextAction']}
        result['directArchive']={'asOf':direct['recordedAt'],'minimumExactReplicationEur':q(direct['exactReplication']['allPositionsAtLeastOneShareMinimumCapitalEur']),'positions':direct['exactReplication']['selectedCount'],'scenarios':[{k:q(x[k]) if isinstance(x[k],D) else x[k] for k in ['capitalEur','executablePositions','selectedWeightRepresentedPct','buyExplicitCostPctOfCapital']} for x in direct['scenarios'] if x['capitalEur'] in (1000,2000,3000,10000,30000)],'status':direct['status']}
        result['liveArchive']=[{'ticker':x['ticker'],'asOf':x['asOf'],'sinceInceptionExcessBeforeTaxPP':q(x['excessBeforeTaxPctPoints']['sinceInception'])} for x in live['evidence'] if 'sinceInception' in x.get('excessBeforeTaxPctPoints',{})]
        Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':main(sys.argv[1])
