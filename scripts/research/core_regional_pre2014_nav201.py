"""NAV201: published rounded annual fund returns, no market or brokerage access."""
from pathlib import Path
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from itertools import combinations
import hashlib,json,sys,math
ROOT=Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_REGIONAL_PRE2014_NAV201_PLAN.json';INPUT=ROOT/'docs/CORE_REGIONAL_PRE2014_NAV201_INPUT.json';GLOBAL=ROOT/'docs/CORE_PRE2014_NAV199_RESULT.json';GLOBAL_HASH='0bd1941fa88a373d0e82ea7c0c18f3bda6e2b0cc27e218575cae6cf8858b1b0e'
def req(x,msg):
 if not x:raise ValueError(msg)
def read(x):return json.loads(x.read_bytes())
def sha(x):return hashlib.sha256(x.read_bytes()).hexdigest()
def q(x):return round(float(x),6)
def prod(a):return math.prod(a,start=F(1))
def compute(yr,f,g):
 x=[f[y] for y in yr];z=[g[y] for y in yr];a=prod(1+v[0]/100 for v in x);b=prod(1+v[0]/100 for v in z);al=prod(1+(v[0]-v[1])/100 for v in x);ah=prod(1+(v[0]+v[1])/100 for v in x);bl=prod(1+(v[0]-v[1])/100 for v in z);bh=prod(1+(v[0]+v[1])/100 for v in z);mixed=(4*b+a)/5
 with localcontext() as c:
  c.prec=45;da=math.prod((1+D(v[0].numerator)/D(v[0].denominator)/100 for v in x),start=D(1));db=math.prod((1+D(v[0].numerator)/D(v[0].denominator)/100 for v in z),start=D(1));req(abs(da-D(a.numerator)/D(a.denominator))<D('1e-40') and abs(db-D(b.numerator)/D(b.denominator))<D('1e-40'),'independent decimal wealth')
 return {'actual':[yr[0],yr[-1]],'years':len(yr),'globalReturnPct':q(100*(b-1)),'fundReturnPct':q(100*(a-1)),'fundVsGlobalRelativePct':q(100*(a/b-1)),'relativeRoundingBoundPct':[q(100*(al/bh-1)),q(100*(ah/bl-1))],'deltaPP':q(100*(a-b)),'globalCagrPct':q(100*(float(b)**(1/len(yr))-1)),'fundCagrPct':q(100*(float(a)**(1/len(yr))-1)),'sleeve20PctTerminalDeltaEUR':q(10000*(mixed-b)),'positiveRelativeYears':sum(f[y][0]>g[y][0] for y in yr)}
def main(out):
 req(sha(GLOBAL)==GLOBAL_HASH,'benchmark pinned');plan=read(PLAN);source=read(INPUT);g={x['year']:(F(x['worldPct']),F(x['roundingHalfPP'])) for x in read(GLOBAL)['years']};req(list(g)==list(range(2003,2014)),'calendar');checks=0;rows=[];series={}
 for fund in source['funds']:
  isin=fund['isin'];req(isin in {x['isin'] for x in plan['candidates']},'class');first=int(fund['launch'][:4])+1
  if 'reports' not in fund:
   req(first>2013,'inception');rows.append({'isin':isin,'label':fund['label'],'launch':fund['launch'],'status':'NO_COMMON_YEAR','reason':fund['reason']});checks+=1;continue
  maps=[]
  for report in fund['reports']:
   half=F(1,2*10**report['precision']);maps.append({report['start']+i:(F(v),half) for i,v in enumerate(report['values'])})
  f={}
  for y in sorted(set().union(*maps)):
   values=[m[y] for m in maps if y in m];req(2003<=y<=2013 and y>=first,'complete year')
   for a,b in combinations(values,2):req(abs(a[0]-b[0])<=a[1]+b[1],'reprint rounding');checks+=1
   f[y]=min(values,key=lambda x:x[1]);checks+=1
  yr=sorted(set(f)&set(g));req(yr==list(range(max(first,2003),2014)),'contiguous intersection');series[isin]=f
  windows=[]
  for lo,hi in plan['subperiods']+[plan['requestedYears']]:
   years=[y for y in yr if lo<=y<=hi]
   if years:windows.append({'requested':[lo,hi],**compute(years,f,g)});checks+=2
  d=[]
  for y in yr:
   if g[y][0]>=0:continue
   rr={'year':y,'globalPct':q(g[y][0]),'fundPct':q(f[y][0]),'defenseDeltaPP':q(f[y][0]-g[y][0]),'after':None};checks+=1
   if y+1 in yr:
    pair=compute([y,y+1],f,g);rr['after']={'year':y+1,'globalPct':q(g[y+1][0]),'fundPct':q(f[y+1][0]),'reboundDeltaPP':q(f[y+1][0]-g[y+1][0]),'twoYearFundVsGlobalRelativePct':pair['fundVsGlobalRelativePct'],'twoYearFundReturnPct':pair['fundReturnPct'],'twoYearGlobalReturnPct':pair['globalReturnPct']};checks+=2
   d.append(rr)
  rows.append({'isin':isin,'label':fund['label'],'launch':fund['launch'],'status':'EXACT_CLASS_ANNUAL','years':[{ 'year':y,'fundPct':str(f[y][0]),'roundingHalfPP':str(f[y][1])} for y in yr],'windows':windows,'downYears':d})
 common=sorted(set.intersection(*(set(f) for f in series.values()))&set(g));req(common==list(range(2007,2014)),'all available regional common dates');comparables=[{'isin':k,**compute(common,f,g)} for k,f in series.items()];checks+=2*len(comparables)
 out=Path(out);out.write_text(json.dumps({'schema':'NAV201_REGIONAL_ISSUER_HISTORY','scope':plan['scope'],'planSha256':sha(PLAN),'inputSha256':sha(INPUT),'globalSha256':sha(GLOBAL),'checks':checks,'funds':rows,'threeAvailableCommonWindow':comparables},sort_keys=True,indent=2)+'\n');print('checks',checks, 'years',common)
if __name__=='__main__':main(sys.argv[1])
