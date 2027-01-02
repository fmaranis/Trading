"""NAV239: compare archived motor marks with published NAV82, same historical labels.
Research only. No account, order, engine invocation, or fresh validation.
"""
import json,sys,hashlib
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import core_monthly_relative_nav193 as nav
import core_volatility_target_nav203 as vol
import core_regional_breadth_nav204 as breadth
from core_strategic_overlay_nav200 import close,dfrac
ROOT=Path(__file__).resolve().parents[2]
PLAN=ROOT/'docs/CORE_MATCHED_ARCHIVE_NAV239_PLAN.json'
PLAN_SHA='7701bc4840ab0b3c4cfe5d2019b8f8b85a6271ff21765666b13a7b5419173ffb'
def req(b,msg):
    if not b: raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def q(x):return float(x.quantize(D('0.000001')))
def stats(curve):
    peak=curve[0];dd=D(0)
    for v in curve:peak=max(peak,v);dd=min(dd,v/peak-1)
    fcurve=list(map(F,curve));exact=min(v/max(fcurve[:i+1])-1 for i,v in enumerate(fcurve))
    req(close(dd,dfrac(exact)),'independent drawdown');
    return dict(endEUR=q(curve[-1]),returnPct=q((curve[-1]/10000-1)*100),maxDrawdownPct=q(-dd*100))
def sim(dates,p,cash_index,targets,fee_bp,kind):
    """Same NAV203/204 trade formulas and signals, realized cash-index accrual."""
    fee=D(fee_bp)/10000;s=D(10000)/p[0];c=D(0);fx=F(10000)/F(p[0]);fc=F(0);curve=[];pending=None;events=[];cost=D(0);checks=0
    # Fraction replay is independently solved, with finite precision of observed weights fixed by target functions.
    for i,px in enumerate(p):
        if i:
            g=D(cash_index[i])/D(cash_index[i-1]);c*=g;fc*=F(cash_index[i])/F(cash_index[i-1])
        value=s*px+c;invest=s*px
        if i in targets:
            w=targets[i][0]
            trigger=abs(w-invest/value)>=D('.10') or (kind=='breadth' and targets[i][2])
            rational_trigger=abs(F(w)-fx*F(px)/(fx*F(px)+fc))>=F(1,10) or (kind=='breadth' and targets[i][2])
            req(trigger==rational_trigger,'independent trigger');checks+=1
            if trigger and i+3<len(p):
                req(pending is None,'no overlap');pending=(i+3,w,i)
        if pending and i==pending[0]:
            _,w,signal=pending;gap=w*value-invest
            delta=gap/(1+w*fee) if gap>0 else gap/(1-w*fee)
            fxv=fx*F(px)+fc;fgap=F(w)*fxv-fx*F(px)
            fdelta=fgap/(1+F(w)*F(fee)) if fgap>0 else fgap/(1-F(w)*F(fee))
            req(close(delta,dfrac(fdelta)),'independent exact trade');checks+=1
            if abs(delta)>D('1e-35'):
                s+=delta/px;c-=delta+abs(delta)*fee;cost+=abs(delta)*fee
                fx+=fdelta/F(px);fc-=fdelta+abs(fdelta)*F(fee)
                post=s*px+c;req(close(post+abs(delta)*fee,value) and close(s*px,w*post),'self-financing');checks+=2
                events.append(dict(signal=dates[signal],execution=dates[i],direction='BUY' if delta>0 else 'SELL',notionalEUR=q(abs(delta)),feeEUR=q(abs(delta)*fee),targetPct=q(w*100)))
            pending=None
        v=s*px+c;req(s>=0 and c>=D('-1e-40') and v>0 and close(v,dfrac(fx*F(px)+fc)),'independent ledger');checks+=1;curve.append(v)
    req(pending is None,'no pending end')
    return curve,events,cost,checks
def main(raw_path,nav_path,out_path):
    with localcontext() as ctx:
        ctx.prec=55
        planraw=PLAN.read_bytes();req(sha(planraw)==PLAN_SHA,'fixed plan hash');plan=json.loads(planraw)
        raw=Path(raw_path).read_bytes();req(sha(raw)==plan['archiveSHA256'],'archive identity');archive=json.loads(raw,parse_float=D);s=archive['session'];b=s['summary']['structuralCoreBenchmark'];data=nav.load(nav_path)
        req(s['simulationMode']=='CUSTODIA_ENGINE' and s['initialPortfolioSource']=='ZERO' and s['initialCapitalEur']==10000 and s['frequency']=='MONTHLY' and b['ticker']==nav.GLOBAL and not s.get('externalCashFlows') and s['summary']['endDate']==b['endDate']==plan['lastMark'] and b['startDate']==plan['firstInvestment'],'archive scope')
        marks={x['date']:x for x in s['path']};req(len(marks)==len(s['path'])==516 and list(marks)==sorted(marks),'archive unique marks')
        all_dates,pr=nav.common(data,list(data));window=[d for d in all_dates if b['startDate']<=d<=b['endDate']];archive_dates=[d for d in marks if b['startDate']<=d<=b['endDate']];dates=sorted(set(window)&set(archive_dates));req(len(dates)==512 and len(window)==514 and len(archive_dates)==515 and dates[0]==b['startDate'] and dates[-1]==b['endDate'],'calendar reconciliation')
        prices={k:[v[d] for d in dates] for k,v in data.items()};p=prices[nav.GLOBAL];base=[10000*x/p[0] for x in p];full_base=[10000*data[nav.GLOBAL][d]/p[0] for d in window];benchmark=stats(base);full=stats(full_base)
        req(abs(D(str(full['endEUR']))-b['finalEur'])<D('.001') and abs(D(str(full['maxDrawdownPct']))-b['maxDrawdownPct'])<D('.00001'),'benchmark independently reconciled')
        motor=[marks[d]['equityEur'] for d in dates];actual_full=[x['equityEur'] for x in s['path']];ms=stats(motor);mf=stats(actual_full)
        req(abs(D(str(mf['endEUR']))-s['summary']['engineFinalEur'])<D('.001') and abs(D(str(mf['maxDrawdownPct']))-s['summary']['engineMaxDrawdownPct'])<D('.00001'),'motor archive totals')
        cash_index=[D(marks[d]['cashBenchmarkEur']) for d in dates];req(all(x>=y for x,y in zip(cash_index[1:],cash_index)) and cash_index[0]==10000,'cash index')
        # Reconstruct NAV from held units, confirm prior-observation dates explicitly.
        parity={};checks=8
        for asset,ticker in [('FUND_VANGUARD_ESG_DEVELOPED','IE00B5456744'),('FUND_VANGUARD_EMERGING','IE0031786696')]:
            u=D(0);same=[];previous=[];mismatches=[];navmap=data[ticker];seq=sorted(navmap);ix={d:i for i,d in enumerate(seq)}
            for d,x in marks.items():
                u+=sum(e['unitsDelta'] for e in s['executions'] if e['ticker']==ticker and e['executionDate']==d)
                if d not in navmap or u<=D('1e-8') or asset not in x['assetValuesEur']:continue
                implied=x['assetValuesEur'][asset]/u;v=navmap[d];prev=seq[ix[d]-1]
                if abs(implied-v)<=D('.00006'):same.append(d)
                elif abs(implied-navmap[prev])<=D('.00006'):previous.append({'markDate':d,'priorNAVDate':prev,'priceErrorVsSamePct':q(100*(implied/v-1))})
                else:mismatches.append(d)
                checks+=1
            req(not mismatches and len(same)+len(previous)>0,'held fund price lineage');parity[ticker]={'sameDate':len(same),'previousDate':previous,'unmatched':mismatches}
        vol_targets,cv=vol.targets(dates,p);regional_targets,cr,_=breadth.targets(dates,prices,['IE0032126645','IE0007987708','IE0007286036','IE0031786696']);checks+=cv+cr
        candidates={}
        for name,targets,module,kind in [('volatility',vol_targets,vol,'volatility'),('breadth',regional_targets,breadth,'breadth')]:
            candidates[name]={}
            for fee in (0,25):
                curve,events,cost,n=sim(dates,p,cash_index,targets,fee,kind);checks+=n
                # Exact prior sim parity with no cash remuneration; separate from realized proxy.
                zero_curve,_,_,n=sim(dates,p,[D(10000)]*len(dates),targets,fee,kind);checks+=n
                known=module.sim(dates,p,targets,fee,3,0,'dynamic')
                req(len(known['curve'])==len(zero_curve) and all(close(a,b) for a,b in zip(known['curve'],zero_curve)),'original NAV203/204 no-yield parity');checks+=len(zero_curve)+known['checks']
                candidates[name][str(fee)]={**stats(curve),'feesEUR':q(cost),'events':events,'deltaVsGlobalEUR':q(curve[-1]-base[-1]),'deltaVsArchivedMotorEUR':q(curve[-1]-motor[-1]),'curveEUR':[q(x) for x in curve]}
        fixed={k:stats([10000*x/v[0] for x in v]) for k,v in prices.items()}
        result={'schema':'NAV239_MATCHED_ARCHIVE','scope':plan['scope'],'planSha256':PLAN_SHA,'archiveSha256':plan['archiveSHA256'],'nav82Sha256':plan['nav82SHA256'],'checks':checks,'start':dates[0],'end':dates[-1],'initialEUR':10000,'dates':dates,'archiveOnlyDates':sorted(set(archive_dates)-set(window)),'navOnlyDates':sorted(set(window)-set(archive_dates)),'benchmarkPublishedEUR':q(b['finalEur']),'benchmarkPublishedDrawdownPct':q(b['maxDrawdownPct']),'benchmark':{**benchmark,'curveEUR':[q(x) for x in base]},'motor':{**ms,'curveEUR':[q(x) for x in motor],'fullArchiveDrawdownPct':mf['maxDrawdownPct'],'publishedEndEUR':q(s['summary']['engineFinalEur']),'reportedFeesEUR':q(D(s['summary']['engineFeesEur'])),'reportedTaxEUR':q(D(s['summary']['engineTaxEur']))},'heldFundParity':parity,'cashBenchmarkFinalEUR':q(cash_index[-1]),'fixedFunds':fixed,'candidates':candidates,'fullEngineReplayPossible':False,'notSameTaxOrUniverse':True,'productionAdmitted':False}
        Path(out_path).write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
        print('checks',checks,'motor',ms,'benchmark',benchmark,'candidates',[(k,f,v['endEUR'],v['maxDrawdownPct'],len(v['events'])) for k,vs in candidates.items() for f,v in vs.items()])
if __name__=='__main__':main(*sys.argv[1:])
