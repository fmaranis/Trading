import sys,json,pathlib,numpy as np
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from core_monthly_relative_nav193 import load,GLOBAL
from core_equal_weight_nav243 import NAMES
data=load(sys.argv[1]);r=json.load(open(sys.argv[2]));a=r['runs'][0];keys=a['keys'];days=a['dates'];p=np.array([[float(data[k][d]) for k in keys] for d in days]);report={}
for window in [1,5,20]:
 idx=np.arange(0,len(days),window);rets=p[idx[1:]]/p[idx[:-1]]-1
 c=np.corrcoef(rets.T)[0];m=rets[:,0]<0;u=rets[:,0]>0
 report[str(window)]={'nonoverlapWindows':len(rets),'globalDownWindows':int(m.sum()),'globalUpWindows':int(u.sum()),'correlationGlobal':{NAMES[k]:round(float(v),5) for k,v in zip(keys,c)},'meanReturnOnGlobalDownPct':{NAMES[k]:round(float(rets[m,j].mean()*100),5) for j,k in enumerate(keys)},'meanReturnOnGlobalUpPct':{NAMES[k]:round(float(rets[u,j].mean()*100),5) for j,k in enumerate(keys)}}
 for j,k in enumerate(keys):
  x=rets[:,j];y=rets[:,0];xm=x-x.mean();ym=y-y.mean();manual=float((xm*ym).sum()/np.sqrt((xm*xm).sum()*(ym*ym).sum()))
  assert abs(manual-c[j])<1e-12
print(json.dumps(report,indent=2,ensure_ascii=False))
