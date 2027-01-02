import json, csv, io, hashlib, sys
from pathlib import Path
from decimal import Decimal as D, getcontext
getcontext().prec=55
root=Path(sys.argv[1])
raw=root/'Custodia_8_indexados_NAV82_historico.json'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(raw)=='7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5'
data=json.loads(raw.read_text())
maps={}
checks=1
def ck(ok,msg):
 global checks
 assert ok,msg
 checks+=1
for f in data['files']:
 ck(hashlib.sha256(f['csv'].encode()).hexdigest()==f['sha256'],'source hash')
 pairs=list(csv.DictReader(io.StringIO(f['csv'])))
 ck(all(x['date']<y['date'] for x,y in zip(pairs,pairs[1:])),'order')
 maps[f['name'][:-4]]={x['date']:D(x['nav_eur']) for x in pairs}
ck(len(maps)==8,'8 sources')
g=maps['IE00B03HD191']; rows=[]
def q(x):return float(x.quantize(D('0.000001')))
for name in ['203','204']:
 path=next(root.glob('*NAV'+name+'_RESULT.json'))
 ck(sha(path)=={'203':'d7a82a07c573f5e4433ce265f521363185e3c51c68dc8fff08da69d1a399bc9c','204':'9e378c8d8d557d25a5777f8270250fb7a86250119462ca03a237b06d43a705eb'}[name],'archived trace hash')
 src=json.loads(path.read_text(),parse_float=D)
 for c in src['cohorts']:
  exclude='IE00BKV0W243' if c['name']=='NAV82_EXTENDED' else None
  dates=[d for d in g if c['start']<=d<=c['end'] and all(d in m for k,m in maps.items() if k!=exclude)]
  ck(len(dates)==c['marksCount'],'dates')
  p=[g[d] for d in dates]
  r=next(r for r in c['rows'] if r['method']=='dynamic' and r['executionLagLabels']==3 and r['feeBpPerLeg']==25 and r['cashYieldPct']==0)
  lots=[]; closed=[]; shares=D(10000)/p[0]; cash=D(0); prev=-1
  for e in r['eventTrace']:
   i=e['i']; n=e['notionalEUR']; fee=e['feeEUR']; ck(i>prev and i-e['signalIndex']==3 and abs(n*D('.0025')-fee)<D('.000001'),'trace'); prev=i
   if e['direction']=='SELL':
    net=n-fee; shares-=n/p[i];cash+=net
    lots.append([i,net,n/net])
   else:
    cost=n+fee; shares+=n/p[i];cash-=cost; remain=cost
    while remain>D('0.000000000001') and lots:
     j,avail,ratio=lots[0]; use=min(remain,avail)
     gross=use*ratio; buy=use*n/cost
     delta=(buy/p[i]-gross/p[j])*p[-1]
     closed.append({'sale':dates[j],'purchase':dates[i],'sessions':i-j,'cashEUR':q(use),'benchmarkPct':q((p[i]/p[j]-1)*100),'terminalDeltaEUR':q(delta),'gainNet':delta>0})
     remain-=use; lots[0][1]-=use
     if lots[0][1]<=D('0.000000000001'):lots.pop(0)
    # Archived six-decimal rounding may make cash negative by a few millionths.
    ck(remain<D('.0001'),'cash lot shortfall')
    if remain>0:closed.append({'sale':None,'purchase':dates[i],'sessions':0,'cashEUR':q(remain),'benchmarkPct':None,'terminalDeltaEUR':q(remain*n/cost/p[i]*p[-1]-remain),'gainNet':False})
   ck(abs(cash-sum((l[1] for l in lots),D(0)))<D('.0001'),'cash reconciliation')
  openlots=[{'sale':dates[j],'sessions':len(p)-1-j,'cashEUR':q(a),'terminalDeltaEUR':q(a-a*ratio/p[j]*p[-1])} for j,a,ratio in lots]
  actual=shares*p[-1]+cash; benchmark=D(10000)*p[-1]/p[0]
  attributed=sum((D(str(l['terminalDeltaEUR'])) for l in closed+openlots),D(0))
  ck(abs(actual-r['endEUR'])<D('.0002'),'prior end')
  ck(abs(actual-benchmark-attributed)<D('.0002'),'attribution bridge')
  real=[l for l in closed if l['sale'] is not None]
  rows.append({'strategy':'NAV'+name,'cohort':c['name'],'closedCount':len(real),'netPositiveCount':sum(l['gainNet'] for l in real),'netNegativeCount':sum(not l['gainNet'] for l in real),'closedTerminalDeltaEUR':q(sum(D(str(l['terminalDeltaEUR'])) for l in closed)),'openTerminalDeltaEUR':q(sum(D(str(l['terminalDeltaEUR'])) for l in openlots)),'totalDeltaEUR':q(actual-benchmark),'archivedDeltaEUR':float(r['deltaEUR']),'reconcileErrorEUR':q(actual-benchmark-attributed),'closed':closed,'open':openlots})
out={'schema':'CORE_CASH_PARCELS_NAV223_V1','scope':'Historical attribution, previously consumed NAV82; not independent or live','sourceSHA256':sha(raw),'checks':checks,'rows':rows}
print(json.dumps(out,indent=2,ensure_ascii=False)+'',end='\n')
