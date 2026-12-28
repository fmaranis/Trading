"""Independent Decimal-based NAV87 verification from eight CSVs, not common source parser."""
import csv,datetime as dt,json,hashlib,sys
from pathlib import Path
from decimal import Decimal as D,getcontext
from collections import Counter
getcontext().prec=60
src=Path(sys.argv[1]);out=Path(sys.argv[2]);manifest=json.loads((src/'manifest.json').read_text());result=json.loads((out/'summary.json').read_text());calls=json.loads((out/'calls.json').read_text());isins=result['isins']
checks=0
def eq(a,b):
 global checks
 assert a==b,(a,b)
 checks+=1
series={}
for item in manifest['files']:
 f=src/(item['isin']+'.csv');eq(hashlib.sha256(f.read_bytes()).hexdigest(),item['sha256'])
 with f.open(newline='') as h:
  rows=list(csv.DictReader(h))
 eq(len(rows),item['count'])
 x={dt.date.fromisoformat(r['date']):D(r['nav_eur']) for r in rows};eq(len(x),item['count'])
 series[item['isin']]=x
eq(sum(map(len,series.values())),23572);eq(set(series),set(isins))
dates=sorted(set.intersection(*(set(x) for x in series.values())));eq(len(dates),1689)
p=[[series[i][d] for i in isins] for d in dates]
half=lambda d:str(d.year)+'H'+str(1 if d.month<=6 else 2)
r=[[p[t+1][j]/p[t][j]-1 for j in range(8)] for t in range(len(dates)-1)]
def unique(values,small=False):
 sorted_values=sorted((v,i) for i,v in enumerate(values));x,y=(sorted_values[0],sorted_values[1]) if small else (sorted_values[-1],sorted_values[-2])
 return None if abs(x[0]-y[0])<D('1e-45') else x[1]
target=[unique(x) for x in r];keys=[i for i in range(len(r)) if dates[i]>=dt.date(2022,1,1) and dates[i+1]<=dt.date(2026,12,24) and half(dates[i])==half(dates[i+1]) and target[i] is not None];eq([x['t'] for x in calls],keys)
counts=Counter(isins[target[k]] for k in keys);eq(dict(counts),result['winnerCounts'])
forecast={}
for x in calls:
 t=x['t'];b=x['block'];eq(target[t],x['target']);eq(half(dates[t]),b)
 k=dates.index(next(q for q in dates if half(q)==b));prev=[target[i] for i in range(k-20) if target[i] is not None];cnt=Counter(prev);choice=unique([D(cnt[j]) for j in range(8)]);eq(x['choices']['majority_prior'],choice);eq(result['majorityTraining'][b],{'before':dates[k-20].isoformat(),'trainUnique':len(prev),'counts':[cnt[j] for j in range(8)],'choice':choice})
 for j in range(8):eq(x['choices'][f'fixed_{j}'],j)
 for lag in (1,3,5):
  end=t-lag
  for h in (1,5,20,60):
   eq(x['choices'][f'mom{h}_lag{lag}'],unique([p[end][j]/p[end-h][j] for j in range(8)]))
  mean=[sum(r[q][j] for q in range(end-20,end))/20 for j in range(8)]
  deviations=[sum((r[q][j]-mean[j])**2 for q in range(end-20,end)) for j in range(8)]
  eq(x['choices'][f'lowvol20_lag{lag}'],unique(deviations,True))
def rounded(x):return str(x.quantize(D('0.000001')))
global_idx=isins.index('IE00B03HD191')
for label,rows in [('overall',calls),*((b,[x for x in calls if x['block']==b]) for b in result['byBlock'])]:
 for name in result['overall']:
  actual=result['overall'][name] if label=='overall' else result['byBlock'][label][name]
  chosen=[(x['choices'][name] if x['choices'][name] is not None else global_idx) for x in rows]
  ts=[x['t'] for x in rows];n=len(ts);hit=[x['choices'][name]==target[t] for x,t in zip(rows,ts)]
  eq(actual['n'],n);eq(actual['hits'],sum(hit));eq(actual['hitPct'],rounded(D(sum(hit))*100/n));eq(actual['abstentions'],sum(x['choices'][name] is None for x in rows))
  count=Counter(target[t] for t in ts);h=Counter(target[t] for t,h in zip(ts,hit) if h)
  eq(actual['balancedPct'],rounded(sum(D(h[i])/count[i] for i in count)*100/len(count)));eq(actual['targetClasses'],len(count))
  excess=[(r[t][j]-r[t][global_idx])*10000 for t,j in zip(ts,chosen)]
  gap=[(r[t][target[t]]-r[t][j])*10000 for t,j in zip(ts,chosen)]
  neg=[e for t,e in zip(ts,excess) if r[t][global_idx]<0]
  eq(actual['excessBp'],rounded(sum(excess)/n));eq(actual['oracleGapBp'],rounded(sum(gap)/n));eq(actual['negativeGlobalN'],len(neg));eq(actual['negativeGlobalExcessBp'],rounded(sum(neg)/len(neg)) if neg else None)
  changes=sum(a!=b for (t1,t2),(a,b),(x,y) in zip(zip(ts,ts[1:]),zip(chosen,chosen[1:]),zip(rows,rows[1:])) if t2==t1+1 and x['block']==y['block'])
  eq(actual['labelChanges'],changes)
print('NAV87 independent checks',checks,'each target/rule/block and metric verified from the 8 exact CSVs')
