"""NAV193 retrospective only; reads exact authorized NAV82 package, never market or account."""
import csv, datetime as dt, hashlib, io, json, pathlib, sys
from decimal import Decimal as D, localcontext
from collections import Counter
ROOT=pathlib.Path(__file__).parent
PLAN=json.loads((ROOT/'core_monthly_relative_nav193_plan.json').read_text())
GLOBAL=PLAN['benchmark']; SHORT='IE00BKV0W243'
EXPECTED={'IE0031786696':('2f9c2848bc438d19f729b8754e3c3c65f3ca6e12c1914eb4cb426742f842d110',3133),'IE00B5456744':('8c3f66a92a055507777a0ed911710f80e949bbbf97471d4a01396476625489c0',3133),'IE00BKV0W243':('cf7b44fde738474263978cef46e601c15a469dafed8d0eee268965e802e538fc',1689),'IE0007987708':('50349b1e0d95b8caeb5c4f3bf87901b899befe9368be1724177ea65343915bfd',3121),'IE0008248803':('7106e78323e79cfa3f479d9cead015bc426bc898c57c3e250bc7d164f219b800',3121),GLOBAL:('6f5bf81e25625de5ef5746f0ac5afcd98ceffe49a0ae27e6e527639fedd83bf2',3121),'IE0007286036':('d35bdb74736461d41f852af597bf8d270a955b8f094a13bc2f7da0bc91b64eef',3133),'IE0032126645':('9ab00dd961908ca4dcf8ec934ca3a230d92173f16b7270440a2cb75fe0680dfc',3121)}
def need(x,msg):
    if not x: raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(path):
    raw=pathlib.Path(path).read_bytes();need(sha(raw)==PLAN['sourceSha256'],'package hash'); p=json.loads(raw); out={}
    for f in p['files']:
        k=f['name'].removesuffix('.csv');need(k in EXPECTED and k not in out,'identity')
        h,n=EXPECTED[k];need(sha(f['csv'].encode())==h==f['sha256'],'CSV hash')
        reader=csv.DictReader(io.StringIO(f['csv']));need(reader.fieldnames==['date','nav_eur'],'header')
        rows={}
        for row in reader:
            d=row['date']; v=D(row['nav_eur']);need(dt.date.fromisoformat(d).isoformat()==d and v.is_finite() and v>0 and d not in rows,'price or date')
            rows[d]=v
        need(len(rows)==n and list(rows)==sorted(rows) and max(rows)=='2026-12-24','coverage')
        out[k]=rows
    need(set(out)==set(EXPECTED),'universe');return out
def common(data,keys):
    dates=sorted(set.intersection(*(set(data[k]) for k in keys)))
    return dates,{k:[data[k][d] for d in dates] for k in sorted(keys)}
def choice(prices,i,current,p):
    observed=i-PLAN['knowledgeLagLabels'];past=observed-PLAN['lookbackLabels'];need(past>=0,'warmup')
    returns={k:v[observed]/v[past]-1 for k,v in prices.items()}
    ranked=sorted(returns,key=lambda k:(-returns[k],k));best=ranked[0]; margin=D(p['marginPP'])/100
    if p['mode']=='defensive' and returns[GLOBAL]>=0:return GLOBAL
    if returns[best]<=0 or returns[best]-returns[current]<=margin:return current
    if p['mode']=='defensive':
        if returns[best]-returns[GLOBAL]<=margin:return current
    return best
def dd(curve):
    peak=curve[0]; low=D(0)
    for v in curve:
        peak=max(peak,v); low=min(low,v/peak-1)
    return low*100
def simulate(dates,prices,p,sc,start=129):
    fee=D(sc['feeBpPerLeg'])/10000; gap=sc['cashLabels']; capital=D(PLAN['initialCapitalEUR'])
    current=GLOBAL;shares=capital/prices[current][start];cash=D(0);last_buy=start; pending=None
    curve=[]; events=[]; reviews=0; skipped_pending=0; skipped_hold=0;fees=D(0); exposure=Counter(); trail=[]
    for i in range(start,len(dates)):
        if pending and i==pending['sale']:
            cash=shares*prices[current][i];f=cash*fee;cash-=f;fees+=f;shares=D(0)
            events.append({'type':'SELL','i':i,'from':current,'to':pending['to'],'fee':f,'cash':cash,'signal':pending['signal']});current=None
        if pending and i==pending['buy']:
            need(current is None and cash>0,'unfunded buy');current=pending['to'];f=cash*fee;cash-=f;fees+=f;shares=cash/prices[current][i];events.append({'type':'BUY','i':i,'to':current,'fee':f,'shares':shares,'signal':pending['signal']});cash=D(0);last_buy=i;pending=None
        value=cash if current is None else shares*prices[current][i]
        need(value>0 and not (current is None and shares!=0),'accounting')
        curve.append(value);exposure[current or 'CASH']+=1
        if i==start or dates[i][:7]==dates[i-1][:7]:continue
        reviews+=1
        if pending:skipped_pending+=1;continue
        if i-last_buy<p['minHoldLabels']:skipped_hold+=1;continue
        target=choice(prices,i,current,p)
        trail.append((i,current,target,i-PLAN['knowledgeLagLabels']))
        if target!=current:pending={'signal':i,'sale':i+1,'buy':i+1+gap,'to':target}
    return {'curve':curve,'events':events,'reviews':reviews,'skippedPending':skipped_pending,'skippedHold':skipped_hold,'fees':fees,'exposure':dict(exposure),'trail':trail,'pending':pending is not None}
def q(x):return float(x.quantize(D('0.000001')))
def report(dates,prices,p,sc):
    start=129;base=[D(10000)*v/prices[GLOBAL][start] for v in prices[GLOBAL][start:]]
    run=simulate(dates,prices,p,sc,start);curve=run['curve'];last=curve[-1]
    # calendar-year paired returns on same interval; first and last may be partial
    years={};idx=0
    for j in range(1,len(curve)):
        if j==len(curve)-1 or dates[start+j+1][:4]!=dates[start+j][:4]:
            years[dates[start+j][:4]]=q(100*((curve[j]/curve[idx])-(base[j]/base[idx])));idx=j
    buys=sum(e['type']=='BUY' for e in run['events']);sales=sum(e['type']=='SELL' for e in run['events'])
    return {'policy':p['name'],'scenario':sc['name'],'endEUR':q(last),'returnPct':q((last/10000-1)*100),'deltaPP':q((last-base[-1])/100),'drawdownPct':q(dd(curve)),'ddDeltaPP':q(dd(curve)-dd(base)),'feesEUR':q(run['fees']),'completedSwitches':buys,'sales':sales,'cashLabels':run['exposure'].get('CASH',0),'exposureLabels':run['exposure'],'reviews':run['reviews'],'skippedPending':run['skippedPending'],'skippedHold':run['skippedHold'],'pendingAtEnd':run['pending'],'yearRelativePP':years,'benchmarkEndEUR':q(base[-1]),'benchmarkReturnPct':q((base[-1]/10000-1)*100),'benchmarkDDPct':q(dd(base))}
def main(path,out):
    with localcontext() as ctx:
        ctx.prec=50
        data=load(path);allkeys=sorted(data);d8,p8=common(data,allkeys);d7,p7=common(data,[k for k in allkeys if k!=SHORT]);same={k:[data[k][d] for d in d8] for k in p7}
        need((len(d8),len(d7),d8[0],d7[0])==(1689,3121,'2020-06-09','2014-11-18'),'cohort')
        result={'schema':'NAV193_MONTHLY_CORE_RELATIVE_STRENGTH','scope':PLAN['scope'],'sourceSha256':PLAN['sourceSha256'],'planSha256':sha((ROOT/'core_monthly_relative_nav193_plan.json').read_bytes()),'cohorts':[]}
        for name,dates,pr in [('8_COMMON',d8,p8),('7_SAME_DATES',d8,same),('7_EXTENDED',d7,p7)]:
            result['cohorts'].append({'name':name,'universe':list(pr),'commonLabels':len(dates),'start':dates[129],'end':dates[-1],'rows':[report(dates,pr,p,s) for p in PLAN['policies'] for s in PLAN['executionScenarios']]})
        pathlib.Path(out).write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
if __name__=='__main__':main(*sys.argv[1:])
