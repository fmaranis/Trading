"""NAV198 linked relative wealth attribution, no causal or forward trading rule."""
import json, pathlib, sys
from decimal import Decimal as D, localcontext
from collections import defaultdict
import core_monthly_relative_nav193 as prev
ROOT=pathlib.Path(__file__).parent
PLANPATH=ROOT/'core_relative_concentration_nav198_plan.json'
PLAN=json.loads(PLANPATH.read_text())
G=PLAN['benchmark']; U=PLAN['comparison']
def q(x): return float(x.quantize(D('0.000000001')))
def pct(x): return q((x-1)*100)
def product(seq):
    p=D(1)
    for x in seq:p*=x
    return p
def draw(dates,curve):
    peak=curve[0]; peak_i=0; best=(D(0),0,0)
    for i,x in enumerate(curve):
        if x>peak:peak=x;peak_i=i
        loss=x/peak-1
        if loss<best[0]:best=(loss,peak_i,i)
    loss,p,t=best
    recovery=next((dates[i] for i in range(t+1,len(dates)) if curve[i]>=curve[p]),None) if loss<0 else dates[0]
    return dict(drawdownPct=q(loss*100),peak=dates[p],trough=dates[t],recovery=recovery)
def partition(dates,prefix,u,g):
    groups=defaultdict(list)
    for i in range(1,len(dates)):groups[dates[i][:prefix]].append(i)
    rows=[]
    for key,idx in groups.items():
        a,b=idx[0]-1,idx[-1];uf=u[b]/u[a];gf=g[b]/g[a];f=uf/gf
        rows.append(dict(period=key,start=dates[a],end=dates[b],boundary=key in (dates[0][:prefix],dates[-1][:prefix]),intervals=len(idx),usaReturnPct=pct(uf),globalReturnPct=pct(gf),absoluteExcessPP=q(100*(uf-gf)),relativeReturnPct=pct(f),logContributionPct=q(100*f.ln()),factor=f))
    return rows
def calculate(name,dates,p):
    u,g=p[U],p[G];uf=u[-1]/u[0];gf=g[-1]/g[0];total=uf/gf
    relative=[(a/u[0])/(b/g[0]) for a,b in zip(u,g)]
    months=partition(dates,7,u,g);years=partition(dates,4,u,g)
    ordered=sorted(months,key=lambda x:(x['factor'],x['period']))
    # Distinct top/bottom even if equal factors: stable tie order by date.
    # Ranking descending by factor, then ascending by date, as declared.
    best=sorted(months,key=lambda x:(-x['factor'],x['period']))
    stress=[]
    for n in (1,3,6,12):
        hi=best[:n];lo=ordered[:n]
        prev.need(not set(x['period'] for x in hi)&set(x['period'] for x in lo),'overlap')
        hp=product(x['factor'] for x in hi);lp=product(x['factor'] for x in lo)
        stress.append(dict(n=n,bestPeriods=[x['period'] for x in hi],worstPeriods=[x['period'] for x in lo],bestLogContributionPct=q(100*hp.ln()),worstLogContributionPct=q(100*lp.ln()),neutralizeBestRelativePct=pct(total/hp),neutralizeWorstRelativePct=pct(total/lp),neutralizeBothRelativePct=pct(total/hp/lp)))
    positive=sum((x['factor'].ln() for x in months if x['factor']>1),D(0));negative=sum((x['factor'].ln() for x in months if x['factor']<1),D(0))
    total_log=total.ln()
    prev.need(abs(product(x['factor'] for x in months)-total)<D('1e-40'),'month product')
    prev.need(abs(product(x['factor'] for x in years)-total)<D('1e-40'),'year product')
    return dict(name=name,start=dates[0],end=dates[-1],labels=len(dates),usaReturnPct=pct(uf),globalReturnPct=pct(gf),absoluteExcessPP=q(100*(uf-gf)),relativeReturnPct=pct(total),relativeLogPct=q(100*total_log),positiveMonths=sum(x['factor']>1 for x in months),negativeMonths=sum(x['factor']<1 for x in months),tieMonths=sum(x['factor']==1 for x in months),positiveYears=sum(x['factor']>1 for x in years),negativeYears=sum(x['factor']<1 for x in years),tieYears=sum(x['factor']==1 for x in years),positiveLogPct=q(100*positive),negativeLogPct=q(100*negative),best12ShareOfPositiveLogPct=q(100*sum(x['factor'].ln() for x in best[:12])/positive) if positive else None,best12ShareOfNetLogPct=q(100*sum(x['factor'].ln() for x in best[:12])/total_log) if total_log else None,relativeDrawdown=draw(dates,relative),usaDrawdown=draw(dates,u),globalDrawdown=draw(dates,g),stress=stress,months=[{k:v for k,v in x.items() if k!='factor'} for x in months],years=[{k:v for k,v in x.items() if k!='factor'} for x in years])
def main(path,out):
    with localcontext() as ctx:
        ctx.prec=55
        data=prev.load(path);cohorts=[('8-common',list(data)),('7-extended',[k for k in data if k!=prev.SHORT]),('pair-only',[G,U])]
        result=dict(schema='NAV198_RELATIVE_CONCENTRATION_RESULT',scope=PLAN['scope'],sourceSha256=PLAN['sourceSha256'],planSha256=prev.sha(PLANPATH.read_bytes()),cohorts=[calculate(name,*prev.common(data,keys)) for name,keys in cohorts])
        pathlib.Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':main(*sys.argv[1:])
