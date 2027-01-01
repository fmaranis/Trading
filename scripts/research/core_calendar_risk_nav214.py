"""NAV214: retrospective risk, same fixed blocks as NAV213; no orders or optimization."""
import csv, json, hashlib, io, math, sys
from pathlib import Path
from decimal import Decimal as D, getcontext
getcontext().prec=40
source,plan_path,prior_path,out=map(Path,sys.argv[1:])
sha=lambda x: hashlib.sha256(x).hexdigest()
plan=json.loads(plan_path.read_bytes());prior=json.loads(prior_path.read_bytes());data=json.loads(source.read_bytes())
checks=0
def check(c,msg):
 global checks
 if not c:raise AssertionError(msg)
 checks+=1
check(sha(source.read_bytes())==plan['sourceSha256'],'package')
check(sha(prior_path.read_bytes())==plan['priorSha256'],'NAV213')
check(data['format']=='CUSTODIA_CORE_NAV_PACKAGE_V1','format')
maps={}
for v in data['files']:
 expected=next(f['sha256'] for f in plan['files'] if f['name']==v['name'])
 check(sha(v['csv'].encode())==expected==v['sha256'],'CSV checksum')
 rows=list(csv.DictReader(io.StringIO(v['csv'])));dates=[x['date'] for x in rows]
 check(dates==sorted(set(dates)),'dates sorted/unique')
 maps[v['name'][:-4]]={x['date']:D(x['nav_eur']) for x in rows}
 check(all(x>0 for x in maps[v['name'][:-4]].values()),'positive')
check(len(maps)==8,'all files')
g=maps[plan['global']];u=maps[plan['usa']];dates=sorted(g.keys() & u.keys());end={int(d[:4]):d for d in dates}
check(all(end[y][5:7]=='12' for y in range(2014,2026)),'complete calendar end')
def dd(a):
 peak=a[0];worst=D(0)
 for x in a:
  peak=max(peak,x);worst=min(worst,x/peak-1)
 return worst*100
def dd_float(a):
 peak=float(a[0]);worst=0.
 for x in a:
  f=float(x);peak=max(peak,f);worst=min(worst,(f-peak)/peak*100)
 return worst
def roundf(x):return round(float(x),8)
def run():
 blocks=[]
 for b in prior['blocks']:
  if not b['period'].startswith('nav82'):continue
  rows=[]
  for r in b['rows']:
   start,last=end[r['start']-1],end[r['end']];days=[d for d in dates if start<=d<=last]
   check(days[0]==start and days[-1]==last,'same boundaries')
   # actual fixed number of shares, two independent computations
   G=[10000*g[d]/g[start] for d in days];U=[10000*u[d]/u[start] for d in days]
   P=[D('.8')*a+D('.2')*b for a,b in zip(G,U)]
   baseShares=D(8000)/g[start];usaShares=D(2000)/u[start]
   rel=[p/a for p,a in zip(P,G)]
   gainsG=[];gainsP=[];negativeG=[];negativeP=[];duration=longest=0
   prevG=prevP=None
   for i,(d,a,p,q) in enumerate(zip(days,G,P,rel)):
    check(abs(p-baseShares*g[d]-usaShares*u[d])<D('1e-32'),'hold share ledger')
    check(abs(q-(D('.8')+D('.2')*(u[d]/u[start])/(g[d]/g[start])))<D('1e-36'),'relative cross ratio')
    if q<1:duration+=1;longest=max(longest,duration)
    else:duration=0
    if i:
     rg=a/prevG-1;rp=p/prevP-1;gainsG.append(rg);gainsP.append(rp)
     # independent weighted return of yesterday's actual drifted portfolio
     w=usaShares*u[days[i-1]]/prevP
     expected=(1-w)*(g[d]/g[days[i-1]]-1)+w*(u[d]/u[days[i-1]]-1)
     check(abs(rp-expected)<D('1e-36'),'daily return drift')
     if rg<0:negativeG.append(rg);negativeP.append(rp)
    prevG=a;prevP=p
   dG=dd(G);dP=dd(P);dR=dd(rel)
   for a,ddv in [(G,dG),(P,dP),(rel,dR)]:check(abs(float(ddv)-dd_float(a))<1e-9,'independent DD')
   check(abs(float(P[-1]-G[-1])-r['extraEUR20'])<1e-7,'terminal matched NAV213')
   check(abs(float((G[-1]/10000-1)*100)-r['globalPct'])<1e-8,'global matched NAV213')
   check(abs(float((U[-1]/10000-1)*100)-r['usaPct'])<1e-8,'USA matched NAV213')
   # independent contiguous-underwater count based on run lengths
   below=[i for i,q in enumerate(rel) if q<1];groups=[]
   for i in below:
    if groups and groups[-1][-1]==i-1:groups[-1].append(i)
    else:groups.append([i])
   check(max(map(len,groups),default=0)==longest,'underwater duration')
   downcapture=100*sum(negativeP)/sum(negativeG)
   check(len(negativeG)==len(negativeP)>0,'negative sessions')
   check(abs(float(downcapture)-100*math.fsum(map(float,negativeP))/math.fsum(map(float,negativeG)))<1e-9,'independent capture')
   rows.append(dict(start=r['start'],end=r['end'],startDate=start,endDate=last,commonReturns=len(days)-1,globalDownSessions=len(negativeG),globalDDPct=roundf(dG),mixDDPct=roundf(dP),mixMinusGlobalDDPP=roundf(dP-dG),minRelativePct=roundf(100*(min(rel)-1)),relativeDDPct=roundf(dR),belowInitialRelativeMaxLabels=longest,downsideCaptureArithmeticPct=roundf(downcapture),terminalDeltaEUR=roundf(P[-1]-G[-1])))
  check(all(rows[i]['endDate']<=rows[i+1]['startDate'] for i in range(len(rows)-1)),'non-overlap returns')
  blocks.append(dict(blockYears=b['blockYears'],rows=rows,terminalWins=sum(r['terminalDeltaEUR']>0 for r in rows),ddImproved=sum(r['mixMinusGlobalDDPP']>0 for r in rows),jointWins=sum(r['terminalDeltaEUR']>0 and r['mixMinusGlobalDDPP']>0 for r in rows),downCaptureBelow100=sum(r['downsideCaptureArithmeticPct']<100 for r in rows)))
 return blocks
a=run();b=run();check(a==b,'deterministic repeat')
result={'schema':'NAV214_CALENDAR_BLOCK_RISK_RESULT','planSha256':sha(plan_path.read_bytes()),'sourceSha256':plan['sourceSha256'],'checks':checks,'blocks':a,'olderIssuerDailyRisk':'UNAVAILABLE_NOT_SYNTHESIZED','decision':'DESCRIPTIVE_NO_MOTOR_PROMOTION'}
out.write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
