"""NAV242 fixed cohorts; descriptive sample, no engine trades."""
import pathlib,json,hashlib,html,csv,re,sys,datetime
from fractions import Fraction as F
from decimal import Decimal as D,localcontext
from statistics import median
import numpy as np
import core_acwi_benchmark_nav241 as nav241
import core_monthly_relative_nav193 as prev
ROOT=pathlib.Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_ACWI_HOLDING_WINDOWS_NAV242_PLAN.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
checks=0
def ck(v,m):
 global checks
 if not v:raise AssertionError(m)
 checks+=1
def q(v):return float((D(v.numerator)/D(v.denominator) if isinstance(v,F) else D(v)).quantize(D('0.000001')))
def main(base,out):
 p=pathlib.Path(base);plan=json.loads(PLAN.read_bytes());old=p/'evidence/result.json';archive=p/'Custodia_8_indexados_NAV82_historico.json'
 ck(sha(old)==plan['source_nav241_result_sha'] and sha(archive)==plan['source_nav82_sha'],'source pins')
 orig=json.loads(old.read_bytes());pins=orig['inputs'];src=p/'evidence/sources'
 for n,f in [('ishares_html','ishares.html'),('ecb_csv','ecb_usdeur.csv'),('ecb_xml','ecb_hist.xml')]:ck(sha(src/f)==pins[n],n)
 text=html.unescape((src/'ishares.html').read_text());nav=nav241.load_obj(text,'navData');idx=nav241.load_obj(text,'benchmarkData')
 fx={x['TIME_PERIOD']:F(x['OBS_VALUE']) for x in csv.DictReader((src/'ecb_usdeur.csv').open())}
 data=prev.load(archive);g={d:F(v) for d,v in data['IE00B03HD191'].items()};em={d:F(v) for d,v in data['IE0031786696'].items()}
 days=sorted(set(g)&set(em)&set(nav)&set(idx)&set(fx))
 ext=next(w for w in orig['windows'] if w['window']=='extended');ck(days==ext['dates'],'same date universe')
 series={'global':[g[d] for d in days],'em':[em[d] for d in days],'acwi_net_index':[idx[d]/fx[d] for d in days],'acwi_etf':[nav[d]/fx[d] for d in days]}
 # Verify initial full sample strategy endpoints independently against NAV241.
 for k,x in series.items():
  if k=='em':continue
  ck(abs(q(10000*x[-1]/x[0])-ext['metrics'][k]['endEUR'])<=.000001,k+' NAV241 parity')
 ck(abs(q(9000*series['global'][-1]/series['global'][0]+1000*series['em'][-1]/series['em'][0])-ext['metrics']['blend90_10']['endEUR'])<=.000001,'blend parity')
 months={}
 for i,d in enumerate(days):
  m=d[:7]
  if plan['start_month']<=m<=plan['end_month'] and m not in months:months[m]=i
 mkeys=list(months);ck(len(mkeys)==145 and mkeys[0]=='2014-12' and mkeys[-1]=='2026-12','full monthly sequence')
 for a,b in zip(mkeys,mkeys[1:]):
  y,n=map(int,a.split('-'));ck((f'{y+1:04d}-01' if n==12 else f'{y:04d}-{n+1:02d}')==b,'month adjacency')
 # Decimal and vectorized float independent; exact Fraction endpoint.
 with localcontext() as c:
  c.prec=40
  ds={k:[D(x.numerator)/D(x.denominator) for x in v] for k,v in series.items()}
  fs={k:np.array([float(x) for x in v]) for k,v in series.items()}
  results=[]
  for h in plan['holding_months']:
   cohorts=[]
   for m in range(len(mkeys)-h):
    i,j=months[mkeys[m]],months[mkeys[m+h]];ck(j>i,'chronology')
    curves={k:[10000*ds[k][d]/ds[k][i] for d in range(i,j+1)] for k in ('global','acwi_net_index','acwi_etf')}
    curves['blend90_10']=[9000*ds['global'][d]/ds['global'][i]+1000*ds['em'][d]/ds['em'][i] for d in range(i,j+1)]
    indep={k:10000*fs[k][i:j+1]/fs[k][i] for k in ('global','acwi_net_index','acwi_etf')}
    indep['blend90_10']=9000*fs['global'][i:j+1]/fs['global'][i]+1000*fs['em'][i:j+1]/fs['em'][i]
    exact={k:10000*series[k][j]/series[k][i] for k in ('global','acwi_net_index','acwi_etf')}
    exact['blend90_10']=9000*series['global'][j]/series['global'][i]+1000*series['em'][j]/series['em'][i]
    met={}
    for k in plan['strategies']:
     x=curves[k];peak=x[0];dd=D(0)
     for v in x:peak=max(peak,v);dd=min(dd,v/peak-1)
     r=indep[k];ind_dd=np.min(r/np.maximum.accumulate(r)-1)
     ck(x[0]==10000 and abs(x[-1]-D(exact[k].numerator)/D(exact[k].denominator))<D('1e-30'),k+' endpoint')
     ck(np.max(np.abs(np.array([float(v) for v in x])-r))<1e-8 and abs(float(dd)-ind_dd)<1e-11,k+' every mark and dd parity')
     met[k]={'endEUR':q(exact[k]),'deltaVsGlobalEUR':q(exact[k]-exact['global']),'drawdownPct':q(-dd*100)}
    for k in met:met[k]['drawdownDeltaPP']=q(D(str(met[k]['drawdownPct']))-D(str(met['global']['drawdownPct'])))
    cohorts.append({'start':days[i],'end':days[j],'nonoverlap':m%h==0,'metrics':met})
   summary={}
   for sample,group in [('rolling',cohorts),('nonoverlap',[r for r in cohorts if r['nonoverlap']])]:
    summary[sample]={}
    for k in plan['strategies'][1:]:
     v=[r['metrics'][k]['deltaVsGlobalEUR'] for r in group];dd=[r['metrics'][k]['drawdownDeltaPP'] for r in group]
     summary[sample][k]={'count':len(v),'wins':sum(x>0 for x in v),'ties':sum(x==0 for x in v),'medianDeltaEUR':median(v),'minDeltaEUR':min(v),'maxDeltaEUR':max(v),'medianDrawdownDeltaPP':median(dd),'lessDrawdown':sum(x<0 for x in dd),'winAndLessDrawdown':sum(a>0 and b<0 for a,b in zip(v,dd))}
   results.append({'months':h,'cohorts':cohorts,'summary':summary})
   print(h,summary)
  res={'schema':'NAV242_CORE_HOLDING_WINDOWS','planSha256':sha(PLAN),'checks':checks,'windows':results,'motorRunAvailable':False,'productionAdmitted':False}
  pathlib.Path(out).write_text(json.dumps(res,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':main(*sys.argv[1:])
