"""NAV87 retrospective label study; no trading or web access. Run on exact NAV82 private CSV."""
from pathlib import Path
import csv,json,hashlib,datetime as dt,sys,collections,decimal
from fractions import Fraction as Q
D=decimal.Decimal;decimal.getcontext().prec=60
src=Path(sys.argv[1]);plan=Path(sys.argv[2]);op=Path(sys.argv[3])
P=json.loads(plan.read_text());assert hashlib.sha256(src.read_bytes()).hexdigest()==P['sourceCommonSha256']
with src.open(newline='') as f:
 rows=list(csv.reader(f))
isins=rows[0][1:];assert isins==P['universe']
dates=[dt.date.fromisoformat(r[0]) for r in rows[1:]]
assert len(dates)==1689 and all(a<b for a,b in zip(dates,dates[1:]))
vals=[[int(D(r[j])*10000) for j in range(1,len(isins)+1)] for r in rows[1:]]
assert all(min(r)>0 for r in vals)
n=len(isins);global_idx=isins.index('IE00B03HD191')
half=lambda d:f'{d.year}H{1 if d.month<=6 else 2}'
def unique(x,small=False):
 best=(min if small else max)(x);matches=[i for i,v in enumerate(x) if v==best];return matches[0] if len(matches)==1 else None
returns=[[Q(b,a)-1 for a,b in zip(vals[t],vals[t+1])] for t in range(len(dates)-1)]
target=[unique(r) for r in returns]
lag=P['labelLags'];mom=P['momentumLabels'];window=P['volatilityLabels']
def m(t,h):return unique([Q(a,b) for a,b in zip(vals[t],vals[t-h])])
def var(t):
 x=[list(r) for r in zip(*returns[t-window:t])]
 return unique([window*sum(v*v for v in a)-sum(a)**2 for a in x],True)
def de(q):return D(q.numerator)/D(q.denominator)
blocks=collections.defaultdict(list);cross=0;ties=0
for t in range(65,len(dates)-1):
 if dates[t]<dt.date.fromisoformat(P['evaluationStart']) or dates[t+1]>dt.date.fromisoformat(P['evaluationEnd']):continue
 if half(dates[t])!=half(dates[t+1]):cross+=1;continue
 if target[t] is None:ties+=1;continue
 blocks[half(dates[t])].append(t)
assert len(blocks)==10
pred=[];major={}
for block,ts in blocks.items():
 # Use first target start of entire block, whether/ not target tie.
 begin=next(t for t,d in enumerate(dates) if half(d)==block)
 eligible=[target[t] for t in range(begin-20) if target[t] is not None] # end <= begin-20
 count=[eligible.count(i) for i in range(n)];major[block]={'before':dates[begin-20].isoformat(),'trainUnique':len(eligible),'counts':count,'choice':unique(count)}
 for t in ts:
  choices={f'fixed_{i}':i for i in range(n)}
  choices['majority_prior']=unique(count)
  for l in lag:
   end=t-l
   assert end<t and end-max(mom)>=0
   for h in mom:choices[f'mom{h}_lag{l}']=m(end,h)
   choices[f'lowvol{window}_lag{l}']=var(end)
  pred.append({'t':t,'block':block,'target':target[t],'choices':choices})
assert len(pred)>1000
def summarize(records,rule):
 correct=0;abstain=0;neg=0;visits=collections.Counter();hits=collections.Counter();excess=D(0);regret=D(0);negative=D(0);changes=0;prev=None;gaps=collections.Counter()
 for row in records:
  t=row['t'];y=row['target'];visits[y]+=1;p=row['choices'][rule]
  abstain+=p is None
  if p==y:correct+=1;hits[y]+=1
  chosen=global_idx if p is None else p
  r=returns[t];e=de(r[chosen]-r[global_idx])*10000;excess+=e;regret+=de(r[y]-r[chosen])*10000
  if r[global_idx]<0:negative+=e;neg+=1
  if prev and prev[0]==t-1 and prev[1]==row['block']:changes+=chosen!=prev[2]
  prev=(t,row['block'],chosen)
 total=len(records)
 def out(v):return str(v.quantize(D('0.000001')))
 return {'n':total,'hits':correct,'hitPct':out(D(correct)*100/total),'abstentions':abstain,'balancedPct':out(sum(D(hits[i])/visits[i] for i in visits)*100/len(visits)),'targetClasses':len(visits),'excessBp':out(excess/total),'oracleGapBp':out(regret/total),'negativeGlobalN':neg,'negativeGlobalExcessBp':out(negative/neg) if neg else None,'labelChanges':changes}
rules=list(pred[0]['choices']);res={'scope':P['scope'],'sourceSha256':P['sourceCommonSha256'],'planSha256':hashlib.sha256(plan.read_bytes()).hexdigest(),'isins':isins,'evaluationIntervals':len(pred),'targetTiesExcluded':ties,'crossBlockExcluded':cross,'first':dates[pred[0]['t']].isoformat(),'last':dates[pred[-1]['t']+1].isoformat(),'lagCalendarDays':{str(l):[min((dates[r['t']]-dates[r['t']-l]).days for r in pred),max((dates[r['t']]-dates[r['t']-l]).days for r in pred)] for l in lag},'winnerCounts':dict(collections.Counter(isins[x['target']] for x in pred)),'majorityTraining':major,'overall':{r:summarize(pred,r) for r in rules},'byBlock':{b:{r:summarize([x for x in pred if x['block']==b],r) for r in rules} for b in blocks}}
op.mkdir(exist_ok=True,parents=True);(op/'summary.json').write_text(json.dumps(res,indent=2,sort_keys=True)+'\n');(op/'calls.json').write_text(json.dumps(pred,separators=(',',':'))+'\n')
print(json.dumps({k:res[k] for k in ('evaluationIntervals','first','last','targetTiesExcluded','crossBlockExcluded','winnerCounts','lagCalendarDays')},indent=2));print('rules',len(rules))
