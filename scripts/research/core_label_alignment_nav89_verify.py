import openpyxl,csv,json,sys,datetime as dt,hashlib,statistics,re
import numpy as np
from pathlib import Path
from decimal import Decimal as D,getcontext
getcontext().prec=60
root=Path(sys.argv[1]);res=json.load(open(sys.argv[2]));manifest=json.load(open(root/'manifest.json'))
month='jan feb mar apr may jun jul aug sep oct nov dec'.split()
aliases={'mär':'mar','märz':'mar','mai':'may','juni':'jun','juli':'jul','sept':'sep','okt':'oct','dez':'dec'}
allseries={};checks=0
def eq(a,b):
 global checks
 assert a==b,(a,b);checks+=1
def near(a,b):
 global checks
 assert abs(float(a)-float(b))<1e-7,(a,b);checks+=1
for source in manifest['manifest']:
 p=root/source['file'];eq(hashlib.sha256(p.read_bytes()).hexdigest(),source['sha256'])
 ws=openpyxl.load_workbook(p,read_only=True,data_only=True).active
 s={}
 for day,value,*_ in list(ws.values)[9:]:
  d,m,y=re.findall(r'\d+|[^\W\d_]+',day);m=m.lower();m=aliases.get(m,m);date=dt.date(int(y),month.index(m)+1,int(d))
  raw=value.replace('€','').replace('\xa0','').strip()
  val=D(raw.replace('.','').replace(',','.') if ',' in raw else raw)
  s[date]=val
 eq(len(s),source['count']);allseries[source['isin']]=s
isins=sorted(allseries);ds=sorted(set.intersection(*(set(s) for s in allseries.values())))
eq(len(ds),1689)
csvrows=list(csv.reader(open(root/'core_nav82_common.csv')));eq(csvrows[0][1:],isins)
for i,date in enumerate(ds):eq(date.isoformat(),csvrows[i+1][0]);[eq(allseries[k][date],D(csvrows[i+1][j+1])) for j,k in enumerate(isins)]
blocks={}
for d in ds:
 if d.year>=2022:blocks.setdefault(f'{d.year}H{1+(d.month>6)}',[]).append(d)
def rr(a,b):return [allseries[k][b]/allseries[k][a]-1 for k in isins]
for h in (1,5,20):
 n=0;wins=[0]*8;tie=0;tot=[D(0)]*8;sp=D(0);g=[]
 for k,days in blocks.items():
  localwins=[0]*8;ln=0
  for i in range(0,len(days)-h,h):
   r=rr(days[i],days[i+h]);w=[j for j,v in enumerate(r) if v==max(r)]
   if len(w)==1:wins[w[0]]+=1;localwins[w[0]]+=1
   else:tie+=1
   tot=[a+b for a,b in zip(tot,r)];sp+=(max(r)-min(r))*10000/h;n+=1;ln+=1;g.append((days[i+h]-days[i]).days)
  eq(res['horizons'][str(h)]['byBlock'][k],{'n':ln,'wins':localwins,'discardedTail':(len(days)-1)%h})
 v=res['horizons'][str(h)];eq(v['n'],n);eq(v['ties'],tie);eq(v['wins'],dict(zip(isins,wins)));eq(v['calendarDays'],[min(g),statistics.median(g),max(g)]);near(v['meanSpreadBpPerCommonLabel'],sp/n)
 for k,t in zip(isins,tot):near(v['meanBpPerInterval'][k],t*10000/n)
# Independent array slice alignment and np.corrcoef rather than statistics.correlation.
for pair,vs in res['correlations'].items():
 i,j=[isins.index(k) for k in pair.split('|')]
 for lag in (-1,0,1):
  x=[];y=[]
  for k,days in blocks.items():
   r=np.array([[float(v) for v in rr(a,b)] for a,b in zip(days,days[1:])]);a=r[1:-1,i];b=r[1+lag:len(r)-1+lag,j]
   eq(len(a),vs[str(lag)]['byBlock'][k]['n']);near(np.corrcoef(a,b)[0,1],vs[str(lag)]['byBlock'][k]['r']);x.extend(a);y.extend(b)
  eq(len(x),vs[str(lag)]['n']);near(np.corrcoef(x,y)[0,1],vs[str(lag)]['r'])
for k,s in allseries.items():
 dsorted=sorted(s);before={b:a for a,b in zip(dsorted,dsorted[1:])};m=total=n=0;mx=0
 for days in blocks.values():
  for a,b in zip(days,days[1:]):
   n+=1;prev=before[b]
   if prev!=a:m+=1;total+=sum(a<d<b for d in dsorted);mx=max(mx,(prev-a).days)
 eq(res['calendar'][k],{'n':n,'differentPreviousActualLabel':m,'interveningLabels':total,'maxDaysBetweenCommonAndActualStart':mx})
for key in ('1day','2plus'):
 n=ties=0;wins=[0]*8
 for days in blocks.values():
  for a,b in zip(days,days[1:]):
   if ((b-a).days==1)!=(key=='1day'):continue
   n+=1;r=rr(a,b);w=[j for j,v in enumerate(r) if v==max(r)]
   if len(w)==1:wins[w[0]]+=1
   else:ties+=1
 eq(res['gapGroups'][key],{'n':n,'wins':dict(zip(isins,wins)),'ties':ties})
print('PASS independent Decimal XLSX / numpy:',checks,'checks')
