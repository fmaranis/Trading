from pathlib import Path
import csv,datetime as dt,hashlib,json,sys,statistics,math,itertools,re,openpyxl
from fractions import Fraction as F
from decimal import Decimal as D
from bisect import bisect_left
root=Path(sys.argv[1]);plan=Path(sys.argv[2]);out=Path(sys.argv[3])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=json.load(open(plan));assert p['sourceCommonSha256']==sha(root/'core_nav82_common.csv')
rows=list(csv.reader(open(root/'core_nav82_common.csv',newline='')));isins=rows[0][1:];dates=[dt.date.fromisoformat(r[0]) for r in rows[1:]]
vals=[[F(v) for v in r[1:]] for r in rows[1:]]
assert len(vals)==1689 and len(isins)==8
blocks={}
for i,d in enumerate(dates):
 if d.year>=2022:blocks.setdefault(f'{d.year}H{1 if d.month<=6 else 2}',[]).append(i)
assert len(blocks)==10
fmt=lambda x:round(float(x),8)
from functools import lru_cache
@lru_cache(maxsize=None)
def ret(a,b):return [vals[b][j]/vals[a][j]-1 for j in range(8)]
horizons={}
for h in p['horizons']:
 counts=[0]*8;ties=0;returns=[[] for _ in isins];spreads=[];n=0;gaps=[];byblock={}
 for k,inds in blocks.items():
  local=[0]*8;localn=0
  for a,b in zip(inds[::h],inds[h::h]):
   assert b-a==h
   r=ret(a,b);w=[j for j,v in enumerate(r) if v==max(r)]
   if len(w)>1:ties+=1
   else:counts[w[0]]+=1;local[w[0]]+=1
   for j,v in enumerate(r):returns[j].append(v)
   spreads.append((max(r)-min(r))*10000/h);n+=1;localn+=1;gaps.append((dates[b]-dates[a]).days)
  byblock[k]={'n':localn,'wins':local,'discardedTail':(len(inds)-1)%h}
 horizons[str(h)]={'n':n,'wins':dict(zip(isins,counts)),'ties':ties,'meanBpPerInterval':dict(zip(isins,[fmt(sum(v)*10000/n) for v in returns])),'meanSpreadBpPerCommonLabel':fmt(sum(spreads)/n),'calendarDays':[min(gaps),statistics.median(gaps),max(gaps)],'byBlock':byblock}
def corr(x,y):
 assert len(x)==len(y)>1
 x=[float(v) for v in x];y=[float(v) for v in y]
 return round(statistics.correlation(x,y),8)
# Target interval ending at i; adjacent intervals must stay inside same block.
corrs={}
for j,k in itertools.combinations(range(8),2):
 pair={}
 for lag in (-1,0,1):
  a=[];b=[];by={}
  for block,inds in blocks.items():
   anchors=inds[2:-1];x=[ret(i-1,i)[j] for i in anchors];y=[ret(i+lag-1,i+lag)[k] for i in anchors]
   assert len(x)==len(y)
   a+=x;b+=y;by[block]={'n':len(x),'r':corr(x,y)}
  pair[str(lag)]={'n':len(a),'r':corr(a,b),'byBlock':by}
 corrs[isins[j]+'|'+isins[k]]=pair
gaps={}
for label,test in [('1day',lambda d:d==1),('2plus',lambda d:d>=2)]:
 rr=[ret(i-1,i) for inds in blocks.values() for i in inds[1:] if test((dates[i]-dates[i-1]).days)]
 wins=[0]*8;ties=0
 for r in rr:
  w=[j for j,v in enumerate(r) if v==max(r)]
  if len(w)==1:wins[w[0]]+=1
  else:ties+=1
 gaps[label]={'n':len(rr),'wins':dict(zip(isins,wins)),'ties':ties}
manifest=json.load(open(root/'manifest.json'))
months={'jan':1,'feb':2,'mär':3,'märz':3,'mar':3,'apr':4,'mai':5,'may':5,'juni':6,'jun':6,'juli':7,'jul':7,'aug':8,'sept':9,'sep':9,'okt':10,'oct':10,'nov':11,'dez':12,'dec':12}
calendar={}
for m in manifest['manifest']:
 f=root/m['file'];assert sha(f)==m['sha256'];ws=openpyxl.load_workbook(f,read_only=True,data_only=True).active
 dd=[]
 for a,*_ in list(ws.values)[9:]:
  z=re.fullmatch(r'(\d{1,2})\.?\s+([A-Za-zÄä]+)\.?\s+(\d{4})',a.strip());assert z
  dd.append(dt.date(int(z[3]),months[z[2].lower()],int(z[1])))
 dd=sorted(dd);assert len(dd)==m['count'] and len(dd)==len(set(dd))
 n=intervening=missing=0;gapmax=0
 for inds in blocks.values():
  for i in inds[1:]:
   a,b=dates[i-1],dates[i];l=bisect_left(dd,a);r=bisect_left(dd,b);assert dd[l]==a and dd[r]==b
   n+=1;extra=r-l-1
   if extra:missing+=1;intervening+=extra;gapmax=max(gapmax,(dd[r-1]-a).days)
 calendar[m['isin']]={'n':n,'differentPreviousActualLabel':missing,'interveningLabels':intervening,'maxDaysBetweenCommonAndActualStart':gapmax}
res={'scope':p['scope'],'planSha256':sha(plan),'sourceSha256':sha(root/'core_nav82_common.csv'),'horizons':horizons,'correlations':corrs,'gapGroups':gaps,'calendar':calendar}
out.write_text(json.dumps(res,indent=2,sort_keys=True)+'\n')
print(json.dumps({'horizons':{h:{k:v for k,v in x.items() if k!='byBlock'} for h,x in horizons.items()},'gapGroups':gaps,'calendar':calendar,'selectedPairs':{k:{l:x['r'] for l,x in v.items()} for k,v in corrs.items() if 'IE0007286036' in k and ('IE0032126645' in k or 'IE00B03HD191' in k or 'IE0007987708' in k)}},indent=2))
