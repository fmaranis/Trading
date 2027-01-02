"""NAV245: fixed predeclared risk weighting and lagged state attribution; no trade advice."""
import sys,json,pathlib,math,hashlib
from decimal import Decimal as D,localcontext
import numpy as np
try:
 from core_monthly_relative_nav193 import load,GLOBAL,SHORT
except ImportError:
 sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'Trading-main/scripts/research'))
 from core_monthly_relative_nav193 import load,GLOBAL,SHORT
NAMES={GLOBAL:'Global MSCI World','IE0032126645':'USA 500','IE0007987708':'Europa','IE0008248803':'Eurozona','IE0007286036':'Japón','IE0031786696':'Emergentes','IE00B5456744':'ESG desarrollado','IE00BKV0W243':'ESG emergentes'}
def sha(p):return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def quarter(s):return (s[:4],(int(s[5:7])-1)//3)
def dd(v):return float((v/np.maximum.accumulate(v)-1).min())*100
def metrics(v):return {'finalEUR':round(float(v[-1]),2),'returnPct':round(float((v[-1]/v[0]-1)*100),5),'drawdownPct':round(dd(v),5)}
def target_np(p,i,mode):
 if mode=='Global fixed':return np.array([1.]+[0.]*(p.shape[1]-1))
 if mode!='Inverse volatility quarterly':return np.ones(p.shape[1])/p.shape[1]
 known=i-3;assert known>=63
 r=p[known-62:known+1]/p[known-63:known]-1
 v=1/np.std(r,axis=0,ddof=1);assert np.all(np.isfinite(v)) and np.all(v>0);return v/v.sum()
def target_dec(p,i,mode):
 n=len(p[0])
 if mode=='Global fixed':return [D(1)]+[D(0)]*(n-1)
 if mode!='Inverse volatility quarterly':return [D(1)/n]*n
 k=i-3;assert k>=63
 result=[]
 for col in range(n):
  rr=[p[j][col]/p[j-1][col]-1 for j in range(k-62,k+1)]
  avg=sum(rr)/63;sig=(sum((x-avg)**2 for x in rr)/62).sqrt()
  assert sig>0;result.append(D(1)/sig)
 total=sum(result);return [x/total for x in result]
def simulate_np(p,dates,start,mode,fee,lag):
 n=p.shape[1];t=target_np(p,start,mode);s=10000*t/p[start];curve=[10000.];log=[];cash=0.;weights=[t];schedule=None;pending=None;fees=0.;traded=0.;turns=0;cashdays=0
 for i in range(start+1,len(dates)):
  if schedule and i==schedule[0]:
   _,wt,review=schedule;v=s*p[i];desired=v.sum()*wt;sell=np.maximum(v-desired,0);deficit=np.maximum(desired-v,0)
   assert abs(sell.sum()-deficit.sum())<1e-8
   s-=sell/p[i];sf=float(sell.sum()*fee);cash=float(sell.sum()-sf);fees+=sf;traded+=float(sell.sum());turns+=1
   pending=(i+lag,deficit.copy(),review);log.append({'action':'sale','i':i,'review':review,'fee':sf,'gross':float(sell.sum())});schedule=None
  if pending and i==pending[0]:
   _,deficit,review=pending
   net=cash/(1+fee);buy=net*deficit/deficit.sum() if deficit.sum()>1e-10 else np.zeros(n);bf=float(buy.sum()*fee);s+=buy/p[i];traded+=float(buy.sum());fees+=bf;assert abs(cash-buy.sum()-bf)<1e-8;cash=0.;pending=None
   log.append({'action':'buy','i':i,'review':review,'fee':bf,'gross':float(buy.sum())})
  v=float(np.dot(s,p[i])+cash);assert v>0 and np.min(s)>=-1e-9 and cash>=-1e-9
  curve.append(v);weights.append(s*p[i]/v);cashdays+=int(cash>1e-8)
  if mode.endswith('quarterly') and quarter(dates[i])!=quarter(dates[i-1]) and i+1+lag<len(dates) and not pending and not schedule:
   schedule=(i+1,target_np(p,i,mode),i)
 return np.array(curve),np.array(weights),log,fees,traded,turns,cashdays
def simulate_decimal(p,dates,start,mode,fee,lag):
 n=len(p[0]);f=D(str(fee));w=target_dec(p,start,mode);s=[10000*x/y for x,y in zip(w,p[start])];curve=[D(10000)];cash=D(0);order=None;buy_order=None;fees=D(0);count=0
 for i in range(start+1,len(p)):
  if order and order[0]==i:
   _,target=order;values=[x*y for x,y in zip(s,p[i])];total=sum(values)
   sells=[max(D(0),v-total*w) for v,w in zip(values,target)];deficits=[max(D(0),total*w-v) for v,w in zip(values,target)]
   assert abs(sum(sells)-sum(deficits))<D('1e-30')
   sale=sum(sells);fee_sell=sale*f;fees+=fee_sell;cash=sale-fee_sell;s=[x-y/z for x,y,z in zip(s,sells,p[i])];buy_order=(i+lag,deficits);order=None;count+=1
  if buy_order and buy_order[0]==i:
   _,deficits=buy_order;available=cash/(1+f);totaldef=sum(deficits)
   purchases=[available*x/totaldef if totaldef>D('1e-25') else D(0) for x in deficits];bf=sum(purchases)*f;fees+=bf
   assert abs(cash-sum(purchases)-bf)<D('1e-20');s=[x+y/z for x,y,z in zip(s,purchases,p[i])];cash=D(0);buy_order=None
  val=sum(x*y for x,y in zip(s,p[i]))+cash;assert all(x>=-D('1e-30') for x in s) and val>0
  curve.append(val)
  if mode.endswith('quarterly') and quarter(dates[i])!=quarter(dates[i-1]) and i+1+lag<len(dates) and not order and not buy_order:order=(i+1,target_dec(p,i,mode))
 return np.array([float(v) for v in curve]),float(fees),count
def categories(p,start):
 result=[]
 for i in range(start+1,len(p)):
  k=i-3;g=p[:,0];known=g[k]/max(g[k-62:k+1])-1
  result.append('deep' if known<-.1 else 'moderate' if known<-.05 else 'shallow')
 return np.array(result)
def attribution(curve,g,groups):
 rr=curve[1:]/curve[:-1];gg=g[1:]/g[:-1];log=np.log(rr/gg);rows={}
 for group in sorted(set(groups)):
  m=groups==group;n=int(m.sum());x=log[m]
  cor=float(np.corrcoef(rr[m],gg[m])[0,1]) if n>1 and np.std(rr[m])>1e-14 and np.std(gg[m])>1e-14 else None
  rows[group]={'n':n,'correlationWithGlobal':round(cor,6) if cor is not None else None,'relativeLogPP':round(float(x.sum()*100),8),'meanRelativeLogBp':round(float(x.mean()*10000),5),'meanDailyReturnPct':round(float((rr[m]-1).mean()*100),6),'globalMeanDailyReturnPct':round(float((gg[m]-1).mean()*100),6),'outperformDays':int((rr[m]>gg[m]+1e-12).sum())}
 assert abs(float(log.sum())-math.log((curve[-1]/curve[0])/(g[-1]/g[0])))<1e-10
 assert abs(sum(v['relativeLogPP'] for v in rows.values())-100*math.log((curve[-1]/curve[0])/(g[-1]/g[0])))<1e-6
 return rows
def calculate(data,keys,label,archive=None):
 common=sorted(set.intersection(*(set(data[k]) for k in keys)))
 if archive:
  before=[d for d in common if d<archive['dates'][0]];assert len(before)>=66 and all(d in common for d in archive['dates'])
  dates=before+archive['dates'];start=len(before)
 else:dates=common;start=66
 pd=[[data[k][d] for k in keys] for d in dates];p=np.array(pd,dtype=float);g=10000*p[start:,0]/p[start,0];states=categories(p,start);market=np.where(np.diff(g)>1e-9,'up',np.where(np.diff(g)<-1e-9,'down','flat'))
 scenarios={};checks=0;curves={};modes=['Global fixed','Equal fixed','Equal quarterly','Inverse volatility quarterly']
 for fee,lag,name in [(0,0,'ideal'),(.0025,3,'friction')]:
  result={}
  for mode in modes:
   c,w,log,f,t,n,cd=simulate_np(p,dates,start,mode,fee,lag);dc,df,dn=simulate_decimal(pd,dates,start,mode,fee,lag)
   assert np.max(abs(c-dc))<1e-7 and abs(f-df)<1e-7 and n==dn;checks+=len(c)+2
   assert np.all(w.sum(axis=1)<=1+1e-10);checks+=len(w)
   if mode=='Global fixed':assert np.max(abs(c-g))<1e-7;checks+=len(g)
   if mode=='Equal fixed':assert np.max(abs(c-(10000*p[start:]/p[start]).mean(axis=1)))<1e-7;checks+=len(c)
   # Future-price mutation confirms causality for initial and quarterly decisions.
   if mode=='Inverse volatility quarterly':
    indices=[start]+[x['review'] for x in log if x['action']=='sale']
    for i in indices:
     alt=p.copy();alt[i-2:]*=1.77
     assert np.array_equal(target_np(p,i,mode),target_np(alt,i,mode));checks+=1
   assert all(x['i']>=x['review']+1 for x in log);checks+=len(log)
   result[mode]={**metrics(c),'feesEUR':round(f,2),'cumulativeTradedEUR':round(t,2),'rebalanceSales':n,'cashDays':cd,'meanWeightsPct':{NAMES[k]:round(float(w[:,j].mean()*100),4) for j,k in enumerate(keys)},'states':attribution(c,g,states),'marketDays':attribution(c,g,market)}
   if name=='friction':curves[mode]=c.round(6).tolist()
  scenarios[name]=result
 perFund={}
 for j,k in enumerate(keys):
  c=10000*p[start:,j]/p[start,j];perFund[NAMES[k]]={'states':attribution(c,g,states),'marketDays':attribution(c,g,market)}
  rr=np.diff(p[start:,j])/p[start:-1,j];gr=np.diff(g)/g[:-1]
  perFund[NAMES[k]]['dailyCorrelationGlobal']=round(float(np.corrcoef(rr,gr)[0,1]),5)
 if archive:
  m=np.array(archive['motor']['curveEUR'],dtype=float);assert len(m)==len(g) and abs(g[-1]-archive['benchmark']['endEUR'])<1e-4;checks+=2
  curves['Motor Custodia archivado']=m.tolist();motor={**metrics(m),'postFirstReturnPct':metrics(m)['returnPct'],'returnPct':round(float((m[-1]/10000-1)*100),5),'initialMarkEUR':float(m[0]),'initialGapEUR':round(float(m[0]-10000),2),'startupRelativeLogPP':round(100*math.log(m[0]/10000),8),'states':attribution(m,g,states),'marketDays':attribution(m,g,market),'sameTaxUniverse':False};assert abs(sum(v['relativeLogPP'] for v in motor['states'].values())+motor['startupRelativeLogPP']-100*math.log(m[-1]/g[-1]))<1e-6;checks+=1
 else:motor=None
 return {'label':label,'dates':dates[start:],'warmupLabels':start,'keys':keys,'scenarios':scenarios,'individual':perFund,'motor':motor,'curves':curves,'checks':checks}
def main(source,archive_file,plan_file,out):
 with localcontext() as ctx:
  ctx.prec=50
  plan=json.loads(pathlib.Path(plan_file).read_text());assert sha(source)==plan['sourceSHA256'] and sha(archive_file)==plan['archiveSHA256']
  data=load(source);keys=list(NAMES);archive=json.loads(pathlib.Path(archive_file).read_text())
  runs=[calculate(data,keys,'8 fondos activos'),calculate(data,[k for k in keys if k!=SHORT],'7 fondos historia larga'),calculate(data,keys,'8 fondos ventana motor 2021–22',archive)]
  res={'planSHA256':sha(plan_file),'sourceSHA256':sha(source),'archiveSHA256':sha(archive_file),'scope':plan['scope'],'runs':runs,'checks':sum(r['checks'] for r in runs)}
  pathlib.Path(out).write_text(json.dumps(res,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
  for r in runs:
   print(r['label'],r['dates'][0],r['dates'][-1],len(r['dates']),r['checks'])
   for mode,v in r['scenarios']['friction'].items():print(mode,v['finalEUR'],v['drawdownPct'],v['feesEUR'],v['cashDays'],v['states'])
   if r['motor']:print('Motor',r['motor'])
  print('checks',res['checks'])
if __name__=='__main__':main(*sys.argv[1:])
