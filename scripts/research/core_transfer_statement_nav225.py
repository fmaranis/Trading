"""Research-only transfer statement arithmetic. All scenarios synthetic."""
import sys,json,hashlib,re,itertools
from pathlib import Path
from fractions import Fraction as F
from decimal import Decimal as D,getcontext
from datetime import date
getcontext().prec=60
def q(v):
 return float(v)
def num(s):
 if not isinstance(s,str) or not re.fullmatch(r'[0-9]{1,14}(?:\.[0-9]{1,12})?',s):raise ValueError('EXPLICIT_NONNEGATIVE_DECIMAL')
 return F(s)
def displayed(v,n):
 scale=10**n;w=v*scale;rounded=(2*w.numerator+w.denominator)//(2*w.denominator)
 return f'{rounded//scale}.{rounded%scale:0{n}d}'
def bounds(s,mode):
 x=num(s);digits=len(s.partition('.')[2]);step=F(1,10**digits)
 if mode=='EXACT':return (x,x)
 if mode!='NEAREST_DOCUMENTED':raise ValueError('ROUNDING_UNKNOWN')
 return max(F(0),x-step/2),x+step/2
def product(shares,nav,mode):
 a,b=bounds(shares,mode);c,d=bounds(nav,mode);return a*c,b*d
def statement(record):
 keys={'scope','status','origin','destination','roundingMode','originDates','destinationDates','originUnits','destinationUnits','originNAV','destinationNAV','documentedFeesEUR','documentedWithholdingEUR','documentedResidualEUR'}
 if set(record)!=keys or record['scope']!='SYNTHETIC_OFFLINE_ONLY' or record['status']!='DEFINITIVE':raise ValueError('DEFINITIVE_SYNTHETIC_ONLY')
 if record['origin']==record['destination'] or any(record[k] not in {'IE00B03HD191','IE0032126645','IE0007987708','IE0008248803','IE0007286036','IE0031786696','IE00B5456744','IE00BKV0W243'} for k in ('origin','destination')):raise ValueError('DISTINCT_ISINS')
 # Labels are preserved; never substitute confirmation/settlement for NAV.
 dates=[]
 for k in ('originDates','destinationDates'):
  z=record[k]
  if not isinstance(z,dict) or set(z)!={'effectiveLabel','titleValueLabel','navLabel','confirmationLabel','settlementLabel'}:raise ValueError('DATE_FIELDS')
  for x in z.values():
   if not isinstance(x,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',x):raise ValueError('DATE_LABEL')
   date.fromisoformat(x)
  dates.append(date.fromisoformat(z['navLabel']))
 m=record['roundingMode']
 a,b=product(record['originUnits'],record['originNAV'],m);c,d=product(record['destinationUnits'],record['destinationNAV'],m)
 # Only documented explicit quantities; unknown is not a zero.
 costs=sum(num(record[k]) for k in ('documentedFeesEUR','documentedWithholdingEUR','documentedResidualEUR'))
 lo,hi=a-d-costs,b-c-costs
 sign='POSITIVE' if lo>0 else 'NEGATIVE' if hi<0 else 'ZERO_EXACT' if lo==hi==0 else 'AMBIGUOUS'
 return {'interval':(lo,hi),'sign':sign,'signedNAVLabelDifferenceDays':(dates[1]-dates[0]).days,'valuationPointSeparationSeconds':None,'outOfMarketSeconds':None,'actualEligibilityProven':False,'actualExecutionProven':False,'decisionAuthority':False}
def fixture(cap,op,dp,nv,nu,delta):
 stamp={'effectiveLabel':'2030-01-08','titleValueLabel':'2030-01-08','navLabel':'2030-01-08','confirmationLabel':'2030-01-09','settlementLabel':'2030-01-10'}
 return {'scope':'SYNTHETIC_OFFLINE_ONLY','status':'DEFINITIVE','origin':'IE00B03HD191','destination':'IE0032126645','roundingMode':'NEAREST_DOCUMENTED','originDates':stamp,'destinationDates':{**stamp,'confirmationLabel':'2030-01-11','settlementLabel':'2030-01-12'},'originUnits':displayed(cap/op,nu),'destinationUnits':displayed((cap-delta)/dp,nu),'originNAV':displayed(op,nv),'destinationNAV':displayed(dp,nv),'documentedFeesEUR':'0','documentedWithholdingEUR':'0','documentedResidualEUR':'0'}
def independent_corners(r):
 def endpoints(s):
  x=D(s);d=len(s.partition('.')[2]);h=D(10)**(-d)/2
  return max(D(0),x-h),x+h
 a,b,c,d=(endpoints(r[k]) for k in ('originUnits','originNAV','destinationUnits','destinationNAV'))
 values=[u*v-w*x for u,v,w,x in itertools.product(a,b,c,d)]
 return min(values),max(values)
def main(planpath,priorpath):
 p=json.load(open(planpath));prior=Path(priorpath)
 assert hashlib.sha256(prior.read_bytes()).hexdigest()==p['priorNAV224ResultSHA256']
 x=json.loads(prior.read_bytes());assert x['totalPairs']==56 and x['actualSwitchEligibilityVerified']==x['actualOrdinaryEligibilityVerified']==0
 checks=2;rows=[]
 for cap,pair,nv,nu,delta in itertools.product(p['capitalEUR'],p['syntheticNAVPairsEUR'],p['displayNAVDecimals'],p['displayUnitsDecimals'],p['syntheticUnexplainedGrossDifferencesEUR']):
  op,dp=map(F,pair);delta=F(delta)
  r=fixture(F(cap),op,dp,nv,nu,delta);z=statement(r);lo,hi=z['interval'];assert lo<=delta<=hi;checks+=1
  c1,c2=independent_corners(r);assert F(c1)==lo and F(c2)==hi;checks+=2
  assert z['sign']==('POSITIVE' if lo>0 else 'NEGATIVE' if hi<0 else 'ZERO_EXACT' if lo==hi==0 else 'AMBIGUOUS');checks+=1
  assert z['signedNAVLabelDifferenceDays']==0 and z['valuationPointSeparationSeconds'] is None and z['outOfMarketSeconds'] is None;checks+=1
  rows.append({'capitalEUR':cap,'originNAV':pair[0],'destinationNAV':pair[1],'navDecimals':nv,'unitsDecimals':nu,'trueSyntheticGrossDifferenceEUR':q(delta),'minUnexplainedEUR':q(lo),'maxUnexplainedEUR':q(hi),'sign':z['sign']})
 # Exact precision example derives fees/withholding/residual only from explicitly documented values.
 r=fixture(F(1000),F(10),F(20),2,3,F(0));r.update(roundingMode='EXACT',originUnits='100',originNAV='10',destinationUnits='49.65',destinationNAV='20',documentedFeesEUR='3',documentedWithholdingEUR='2',documentedResidualEUR='2')
 z=statement(r);assert z['interval']==(F(0),F(0)) and z['sign']=='ZERO_EXACT';checks+=1
 print(json.dumps({'scope':p['scope'],'checks':checks,'scenarios':len(rows),'positive':sum(r['sign']=='POSITIVE' for r in rows),'ambiguous':sum(r['sign']=='AMBIGUOUS' for r in rows),'rows':rows,'exactReconciliationExample':{'sourceGrossEUR':1000,'destinationGrossEUR':993,'explicitFeesWithholdingResidualEUR':7,'unexplainedEUR':0},'actualSwitchEligibilityVerified':0,'actualExecutionProven':False,'decisionAuthority':False},indent=2,sort_keys=True))
if __name__=='__main__':main(*sys.argv[1:])
