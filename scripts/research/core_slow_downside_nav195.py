"""NAV195: slow 12-1 ranking and positive downside-risk score; research only."""
from pathlib import Path
from decimal import Decimal as D, localcontext
from collections import Counter
import json,sys,hashlib
import core_monthly_relative_nav193 as prev
ROOT=Path(__file__).parent
PLAN=json.loads((ROOT/'core_slow_downside_nav195_plan.json').read_text())
G=PLAN['benchmark'];START=255;ESG='IE00B5456744'
def need(v,m):
    if not v:raise ValueError('NAV195_'+m)
def signals(prices,i,p):
    observed=i-PLAN['knowledgeLagLabels'];past=observed-PLAN['lookbackLabels'];end=observed-PLAN['skipMostRecentLabels'];need(past>=0 and end>past,'WARMUP')
    keys=sorted(prices) if p['universe']=='ALL_RESEARCH' else [G,ESG]
    ret={};score={}
    for k in keys:
        v=prices[k];r=v[end]/v[past]-1;ret[k]=r
        if r<=0:continue
        if p['ranking']=='RAW':score[k]=r;continue
        risk=sum(min(D(0),v[j]/v[j-1]-1)**2 for j in range(past+1,end+1))/D(end-past)
        if risk>0:score[k]=r*r/risk
    return ret,score,(past,end,observed)
def choose(prices,i,current,p):
    ret,score,clock=signals(prices,i,p)
    need(current in ret,'INCUMBENT')
    if not score:return current,clock
    rank=sorted(score,key=lambda k:(-score[k],k));best=rank[0]
    if current in score and score[current]>=score[best]:return current,clock
    if ret[best]-ret[current]<=D(p['marginPP'])/100:return current,clock
    return best,clock
def simulate(dates,prices,p,sc):
    fee=D(sc['feeBpPerLeg'])/10000;gap=sc['cashLabels'];holding=G;units=D(10000)/prices[G][START];cash=D(0);last=START;pending=None;fees=D(0);marks=[];events=[];trace=[];exposure=Counter();reviews=0;skips=0
    for i in range(START,len(dates)):
        if pending and i==pending['sale']:
            need(holding is not None,'UNFUNDED_SALE');gross=units*prices[holding][i];f=gross*fee;cash=gross-f;fees+=f;units=D(0)
            events.append(('SELL',i,holding,pending['to'],pending['signal']));holding=None
        if pending and i==pending['buy']:
            need(holding is None and cash>0,'UNFUNDED_BUY');holding=pending['to'];f=cash*fee;fees+=f;units=(cash-f)/prices[holding][i];cash=D(0);last=i
            events.append(('BUY',i,holding,pending['signal']));pending=None
        v=units*prices[holding][i] if holding else cash;need(v>0,'MARK');marks.append(v);exposure[holding or 'CASH']+=1
        if i==START or dates[i][:7]==dates[i-1][:7]:continue
        reviews+=1
        if pending or i-last<PLAN['minHoldLabels']:skips+=1;continue
        target,clock=choose(prices,i,holding,p);trace.append((i,holding,target,*clock))
        if target!=holding:pending={'signal':i,'sale':i+1,'buy':i+1+gap,'to':target}
    return dict(marks=marks,events=events,trace=trace,exposure=dict(exposure),fees=fees,reviews=reviews,skips=skips,pending=bool(pending))
def q(v):return round(float(v),6)
def stat(m):
    return {'endEUR':q(m[-1]),'returnPct':q((m[-1]/m[0]-1)*100),'ddPct':q(prev.dd(m))}
def report(dates,prices,p,sc,bench):
    run=simulate(dates,prices,p,sc);marks=run['marks'];ys={};a=0
    for j in range(1,len(marks)):
        if j==len(marks)-1 or dates[START+j+1][:4]!=dates[START+j][:4]:
            ys[dates[START+j][:4]]=q(100*(marks[j]/marks[a]-bench[j]/bench[a]));a=j
    buys=sum(e[0]=='BUY' for e in run['events']);sales=sum(e[0]=='SELL' for e in run['events'])
    return dict(policy=p['name'],scenario=sc['name'],**stat(marks),deltaPP=q((marks[-1]-bench[-1])/100),ddDeltaPP=q(prev.dd(marks)-prev.dd(bench)),completedSwitches=buys,sales=sales,cashLabels=run['exposure'].get('CASH',0),feesEUR=q(run['fees']),exposureLabels=run['exposure'],reviews=run['reviews'],skipped=run['skips'],pendingAtEnd=run['pending'],yearRelativePP=ys)
def run(path,prior,out):
    need(hashlib.sha256(Path(prior).read_bytes()).hexdigest()==PLAN['prior194Sha256'],'PRIOR_HASH')
    data=prev.load(path);keys=sorted(data);d8,p8=prev.common(data,keys);d7,p7=prev.common(data,[x for x in keys if x!=prev.SHORT]);same={k:[data[k][d] for d in d8] for k in p7};rows=[]
    with localcontext() as ctx:
        ctx.prec=50
        for name,dates,prices in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            holds={k:[D(10000)*v[i]/v[START] for i in range(START,len(dates))] for k,v in prices.items()};bench=holds[G]
            rows.append(dict(name=name,commonLabels=len(dates),start=dates[START],end=dates[-1],universe={k:stat(v) for k,v in holds.items()},rows=[report(dates,prices,p,s,bench) for p in PLAN['policies'] for s in PLAN['scenarios']]))
    result=dict(schema='NAV195_SLOW_DOWNSIDE_SELECTION',scope=PLAN['scope'],sourceSha256=PLAN['sourceSha256'],prior194Sha256=PLAN['prior194Sha256'],planSha256=hashlib.sha256((ROOT/'core_slow_downside_nav195_plan.json').read_bytes()).hexdigest(),cohorts=rows)
    Path(out).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
if __name__=='__main__':run(*sys.argv[1:])
