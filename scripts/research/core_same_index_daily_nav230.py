"""Issuer XML spreadsheets: exact share classes, common-date historical comparison only."""
import datetime as dt, hashlib, json, pathlib, sys, xml.etree.ElementTree as ET
from fractions import Fraction as F
from decimal import Decimal as D
from math import sqrt
base=pathlib.Path(sys.argv[1]); source=pathlib.Path(sys.argv[2])
cutoff='2026-12-24'
pins={'S':'cc4b5e106b4a7fd54950998307f43472f0cf1e1b3aa3dfa72e1dc32deabd5341','D':'cd1f4d6a0d91f8e23b69be91cc777435b81e9f070265bde8da22d5f87dd089e7'}
checks=0
def ck(q,msg):
 global checks
 if not q:raise ValueError(msg)
 checks+=1
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def date(s):return dt.datetime.strptime(s.replace('Sept','Sep'),'%d/%b/%Y').date().isoformat()
def read(k,isin,launch):
 p=base/(k.lower()+'.download');ck(sha(p)==pins[k],k+' hash')
 n={'s':'urn:schemas-microsoft-com:office:spreadsheet'}
 sheets={sh.attrib['{'+n['s']+'}Name']:[[d.text for d in row.findall('s:Cell/s:Data',n)] for row in sh.findall('s:Table/s:Row',n)] for sh in ET.parse(p).getroot().findall('s:Worksheet',n)}
 facts={r[0]:r[1] for r in sheets['Key Facts'] if len(r)>=2}
 for name,v in [('ISIN',isin),('Share Class Currency','EUR'),('Use of Income','Accumulating'),('Benchmark Index','MSCI World Index Net (EUR)'),('Share Class launch date',launch)]:ck(facts[name]==v,name)
 raw=[(date(r[0]), F(r[1])) for r in sheets['Historical NAVs'] if len(r)==2]
 ck(all(a[0]>b[0] for a,b in zip(raw,raw[1:])),k+' chronology')
 ck(raw[-1][0]==date(launch) and all(v>0 for _,v in raw),k+' launch positivity')
 monthly={}
 for r in sheets['Growth of Hypothetical 10,000'][1:]:
  if len(r)!=3:continue
  t=dt.datetime.strptime(r[0].replace('Sept','Sep'),'%a, %d %b %Y').date().isoformat()
  if t<=cutoff:monthly[t]=[F(v.replace(',','')) for v in r[1:]]
 return {d:v for d,v in raw if d<=cutoff},monthly
s,sm=read('S','IE000ZYRH0Q7','21/Aug/2025'); d,dm=read('D','IE00BD0NCM55','11/May/2017')
ck(sha(source)=='7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5','NAV82 hash')
raw=json.loads(source.read_text());gfile=next(x for x in raw['files'] if x['name']=='IE00B03HD191.csv')
ck(hashlib.sha256(gfile['csv'].encode()).hexdigest()==gfile['sha256'],'global csv')
g={r.split(',')[0]:F(r.split(',')[1]) for r in gfile['csv'].strip().splitlines()[1:]}
maps={'S':s,'D':d,'Global':g}
dates=sorted(set(s)&set(d)&set(g));ck(dates[0]=='2025-08-21' and dates[-1]<=cutoff and len(dates)>250,'common date scope')
def num(v):return round(float(v),10)
def ret_metrics(rows,e):
 first,last=rows[0],rows[-1]
 ret=last/first-1; lo=(last-e)/(first+e)-1;hi=(last+e)/(first-e)-1
 # minimum over all distinct peak/trough ratios; include zero self-drawdown.
 dd=min([F(0)]+[b/a-1 for i,a in enumerate(rows) for b in rows[i+1:]])
 dlo=min([F(0)]+[(b-e)/(a+e)-1 for i,a in enumerate(rows) for b in rows[i+1:]])
 dhi=min([F(0)]+[(b+e)/(a-e)-1 for i,a in enumerate(rows) for b in rows[i+1:]])
 peak=rows[0];ind=F(0)
 for v in rows:peak=max(peak,v);ind=min(ind,v/peak-1)
 ck(ind==dd and dlo<=dd<=dhi and lo<=ret<=hi,'independent drawdown sweep')
 return ret,lo,hi,dd,dlo,dhi
metrics={};exact={}
for k,m in maps.items():
 e=F('0.005') if k!='Global' else F('0.00005')
 a=[m[t] for t in dates];r,lo,hi,dd,dlo,dhi=ret_metrics(a,e);exact[k]=(r,lo,hi)
 metrics[k]={'common_return_pct':num(100*r),'return_rounding_bounds_pct':[num(100*lo),num(100*hi)],'common_drawdown_pct':num(100*dd),'drawdown_rounding_bounds_pct':[num(100*dlo),num(100*dhi)],'own_dates_in_overlap':sum(dates[0]<=t<=dates[-1] for t in m),'dates_missing_from_common':sum(dates[0]<=t<=dates[-1] and t not in dates for t in m)}
diff={}
for k in ['D','Global']:
 a,al,ah=exact['S'];b,bl,bh=exact[k]
 diff[k]={'S_minus_pp':num(100*(a-b)),'rounding_bounds_pp':[num(100*(al-bh)),num(100*(ah-bl))]}
# Separately, issuer-reported monthly growth index (not daily). Reconcile one year.
mstart='2025-11-30';mend='2026-11-30'; monthly={}
for k,series in [('S',sm),('D',dm)]:
 f0,b0=series[mstart];f1,b1=series[mend]
 rr=f1/f0-1; br=b1/b0-1
 monthly[k]={'fund_return_pct':num(100*rr),'benchmark_return_pct':num(100*br),'fund_minus_benchmark_pp':num(100*(rr-br))}
 ck(abs(float(100*rr)-(15.54 if k=='S' else 15.50))<=.01,'NAV229 same-year fund reconciliation')
 ck(abs(float(100*br)-15.52)<=.01,'NAV229 same-year index reconciliation')
result={'scope':'RETROSPECTIVE_SAME_INDEX_DIAGNOSTIC_NOT_SELECTION','cutoff':cutoff,'daily_start':dates[0],'daily_end':dates[-1],'common_count':len(dates),'raw_counts_to_cutoff':{k:len(m) for k,m in maps.items()},'daily_metrics':metrics,'S_comparison':diff,'monthly_issuer_one_year':monthly,'bench_daily_available':False,'rounding_assumption':'half displayed decimal unit, not proof of actual issuer rounding','checks':checks,'sources_sha256':{**pins,'NAV82':sha(source)},'personal_eligibility_verified':False,'production_admitted':False}
print(json.dumps(result,indent=2))
