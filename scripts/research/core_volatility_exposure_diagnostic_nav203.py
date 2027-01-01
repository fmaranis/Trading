"""Supplemental ex-post comparator, NOT a candidate; match average marked equity allocation."""
import sys,json
from pathlib import Path
from decimal import Decimal as D,localcontext
from core_monthly_relative_nav193 import load,common,GLOBAL,SHORT,need,sha
from core_strategic_overlay_nav200 import metrics,q,close
import datetime as dt
def main(source,report,out):
 with localcontext() as ctx:
  ctx.prec=52;data=load(source);res=json.loads(Path(report).read_bytes());rows=[];checks=0
  for c in res['cohorts']:
   ids=list(data) if c['name']=='NAV82_RECENT' else [k for k in data if k!=SHORT];dates,p=common(data,ids);p=p[GLOBAL];req=p[0];g=[v/req for v in p];bench=[10000*x for x in g]
   for d in c['rows']:
    if d['method']!='dynamic':continue
    target=D(str(d['averageExposurePct']))/100;r=D(str(d['cashYieldPct']))/100;cash=[D(1)]
    for i in range(1,len(dates)):
     days=(dt.date.fromisoformat(dates[i])-dt.date.fromisoformat(dates[i-1])).days;cash.append(cash[-1]*(1+r*days/365))
    def avg(w):return sum(w*a/(w*a+(1-w)*b) for a,b in zip(g,cash))/len(g)
    lo,hi=D(0),D(1)
    for _ in range(66):
     mid=(lo+hi)/2
     if avg(mid)<target:lo=mid
     else:hi=mid
    w=(lo+hi)/2;observed=avg(w);need(abs(observed-target)<=D('1e-16'),'matched rounded average')
    # Independent formula via odds and normalized cash price.
    independent=sum(1/(1+(1-w)/w*b/a) for a,b in zip(g,cash))/len(g);need(close(observed,independent),'independent weight');checks+=2
    curve=[10000*(w*a+(1-w)*b) for a,b in zip(g,cash)];m=metrics(dates,curve,bench,'daily_common')
    rows.append({'cohort':c['name'],'feeBpDynamic':d['feeBpPerLeg'],'delayDynamic':d['executionLagLabels'],'hypotheticalYieldPct':d['cashYieldPct'],'dynamicAveragePctRounded':d['averageExposurePct'],'matchedInitialWeightPct':q(w*100),'matchedAveragePct':q(observed*100),'staticEndEUR':m['endEUR'],'staticDrawdownPct':m['markDrawdownPct'],'dynamicMinusMatchedEUR':q(D(str(d['endEUR']))-curve[-1])})
  Path(out).write_text(json.dumps({'scope':'EX_POST_DIAGNOSTIC_ONLY_NOT_PREDECLARED_NOT_A_STRATEGY','inputReportSha256':sha(Path(report).read_bytes()),'checks':checks,'rows':rows},sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main(*sys.argv[1:])
