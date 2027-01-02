"""NAV246: exact accounting decomposition, not causal investment policy."""
import json,sys,hashlib,math
from pathlib import Path
from decimal import Decimal as D, localcontext
from collections import defaultdict
import numpy as np
import core_monthly_relative_nav193 as nav
ROOT=Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_ARCHIVED_SLEEVE_ATTRIBUTION_NAV246_PLAN.json';PIN='15c01cb4be1f308d57f2f4ab41fae8f1b5ddf96bafba070535467b4fb4103d61';sha=lambda b:hashlib.sha256(b).hexdigest();Z=D(0)
def run(arch,navpath,matched):
 c=0
 def ck(ok,msg):
  nonlocal c
  if not ok:raise ValueError(msg)
  c+=1
 def near(a,b,tol=D('0.00001')):return abs(a-b)<=tol
 p_raw=PLAN.read_bytes();ck(sha(p_raw)==PIN,'plan');p=json.loads(p_raw);a=Path(arch).read_bytes();m=Path(matched).read_bytes();ck(sha(a)==p['archiveSha256'],'archive');ck(sha(m)==p['matchedPrivateSha256'],'matched');ck(sha(Path(navpath).read_bytes())==p['nav82Sha256'],'nav package');s=json.loads(a,parse_float=D)['session'];m=json.loads(m,parse_float=D);data=nav.load(navpath)
 b=s['summary']['structuralCoreBenchmark'];ck(s['initialPortfolioSource']=='ZERO' and s['initialCapitalEur']==10000 and not s.get('externalCashFlows') and s['simulationMode']=='CUSTODIA_ENGINE','scope');ck(b['ticker']==nav.GLOBAL and b['startDate']==p['start'] and b['endDate']==p['end'],'benchmark dates')
 assets=[x['assetId'] for x in s['positions']];ck(len(assets)==len(set(assets))==4,'assets');cols=assets+['CASH','FEES','TAX'];names={x['assetId']:x['ticker'] for x in s['positions']};names.update(CASH='Efectivo',FEES='Comisiones',TAX='Impuestos');marks=s['path'];lookup={x['date']:x for x in marks};all_dates=[x['date'] for x in marks];ck(len(marks)==516 and all_dates==sorted(set(all_dates)),'marks');common,_=nav.common(data,list(data));dates=sorted(set(common)&set(lookup)&{d for d in common if p['start']<=d<=p['end']});ck(len(dates)==512 and dates==m['dates'],'matched calendar');ck(marks[0]['equityEur']==marks[0]['cashEur']==10000 and not marks[0]['assetValuesEur'],'initial')
 price=[data[nav.GLOBAL][d] for d in dates];base=[D(10000)*v/price[0] for v in price];ck(near(base[-1],b['finalEur'],D('.001')),'published benchmark');tx=s['executions'];ids={x['id']:x for x in s['signals']};ck(len(tx)==10 and len(set(x['id'] for x in tx))==10,'fill count');ck(len(ids)==len(s['signals'])==558,'signals');by=defaultdict(list)
 for e in tx:
  ck(e['executionDate'] in lookup and e['signalDate']<e['executionDate'] and e['assetId'] in assets,'fill identity');q=ids[e['id']];ck(q['executed'] and all(q[k]==e[k] for k in ['executionDate','assetId','notionalEur','unitsDelta','feeEur','estimatedTaxEur','executionPriceEur']),'signal/fill fields');ck(near(abs(e['unitsDelta'])*e['executionPriceEur'],e['notionalEur']),'notional');ck(e['feeEur']>=0 and e['estimatedTaxEur']>=0,'costs');by[e['executionDate']].append(e)
 units=defaultdict(lambda:Z)
 for row in marks:
  v=row['assetValuesEur'];ck(set(v)<=set(assets) and near(sum(v.values(),Z),row['investedEur']) and near(row['investedEur']+row['cashEur'],row['equityEur']),'mark identity');
  for e in by[row['date']]:units[e['assetId']]+=e['unitsDelta']
  for k in assets:
   ck(units[k]>=D('-0.00000001') and (near(v.get(k,Z),Z) if abs(units[k])<D('0.00000001') else v.get(k,Z)>0),'units to mark')
 def vec(row):return [row['assetValuesEur'].get(k,Z) for k in assets]+[row['cashEur'],Z,Z]
 prev=marks[0];prev_b=D(10000);tot=[Z]*len(cols);groups={k:[Z]*len(cols) for k in ('initial','up','down','flat','trade','noTrade')};counts=defaultdict(int);rows=[];seen=set();raw_profit=[Z]*len(cols)
 for i,d in enumerate(dates):
  cur=lookup[d];end_b=base[i];rate=end_b/prev_b-1;old=vec(prev);new=vec(cur);fits=[e for e in tx if prev['date']<e['executionDate']<=d];signed=[Z]*4;fee=tax=Z
  for e in fits:
   ck(e['id'] not in seen,'duplicate execution');seen.add(e['id']);j=assets.index(e['assetId']);signed[j]+=e['notionalEur'] if e['unitsDelta']>0 else -e['notionalEur'];fee+=e['feeEur'];tax+=e['estimatedTaxEur']
  flow=[-x for x in signed]+[sum(signed,Z)+fee+tax,-fee,-tax];pl=[n-o+f for n,o,f in zip(new,old,flow)];a=[g-o*rate for g,o in zip(pl,old)];factor=base[-1]/end_b;terminal=[v*factor for v in a];
  # Independent float vector from raw fills aggregated by dates; not derived from Decimal formula output.
  float_flow=np.zeros(len(cols));
  for t in fits:
   n=math.copysign(float(t['notionalEur']),float(t['unitsDelta']));j=assets.index(t['assetId']);float_flow[j]-=n;float_flow[4]+=n+float(t['feeEur'])+float(t['estimatedTaxEur']);float_flow[5]-=float(t['feeEur']);float_flow[6]-=float(t['estimatedTaxEur'])
  ff=(np.array(new,float)-np.array(old,float)+float_flow-np.array(old,float)*(float(end_b)/float(prev_b)-1))*float(base[-1]/end_b);ck(np.max(abs(ff-np.array(terminal,float)))<1e-8,'independent endpoint attribution');ck(near(sum(pl,Z),cur['equityEur']-prev['equityEur']) and near(sum(a,Z),cur['equityEur']-prev['equityEur']*(1+rate)),'daily accounting');ck(near(cur['equityEur'],m['motor']['curveEUR'][i]) and near(end_b,m['benchmark']['curveEUR'][i]),'independent matched marks')
  sign='initial' if i==0 else 'up' if rate>0 else 'down' if rate<0 else 'flat';trade='trade' if fits else 'noTrade';counts[sign]+=1;counts[trade]+=1
  for j in range(len(cols)):tot[j]+=terminal[j];groups[sign][j]+=terminal[j];groups[trade][j]+=terminal[j];raw_profit[j]+=pl[j]
  # Audit telescoping at every prefix rather than only terminal.
  ck(near(sum(tot,Z),(cur['equityEur']-end_b)*base[-1]/end_b,D('.0001')),'prefix telescoping');rows.append(dict(date=d,benchmarkEUR=float(end_b),motorEUR=float(cur['equityEur']),benchmarkReturn=float(rate),transactions=len(fits),terminalContribution=dict(zip(cols,map(float,terminal))),cumulativeTerminalGap=float(sum(tot,Z))))
  prev=cur;prev_b=end_b
 ck(len(seen)==10 and counts['initial']==1 and counts['up']+counts['down']+counts['flat']==511,'coverage');gap=prev['equityEur']-base[-1];ck(near(sum(tot,Z),gap,D('.0001')),'final');ck(near(sum(raw_profit,Z),prev['equityEur']-10000),'total P&L');ck(near(-raw_profit[-2],s['summary']['engineFeesEur']) and near(-raw_profit[-1],s['summary']['engineTaxEur']),'fee and tax reconciliation');
 for j in range(len(cols)):ck(near(sum(groups[k][j] for k in ('initial','up','down','flat')),tot[j]) and near(groups['trade'][j]+groups['noTrade'][j],tot[j]),'direction and trade sum')
 result=dict(schema='NAV246_ARCHIVED_SLEEVE_ATTRIBUTION',scope=p['scope'],planSha256=PIN,checks=c,start=dates[0],end=dates[-1],initialEUR=10000,actualMotorEUR=float(prev['equityEur']),globalEUR=float(base[-1]),gapEUR=float(gap),initialGapEUR=float(lookup[dates[0]]['equityEur']-10000),intervalCounts=dict(counts),fills=len(seen),sleeves=[dict(id=k,label=names[k],absoluteProfitEUR=float(raw_profit[j]),terminalRelativeEUR=float(tot[j]),byDirection={g:float(groups[g][j]) for g in ('initial','up','down','flat')},byTrade={g:float(groups[g][j]) for g in ('trade','noTrade')}) for j,k in enumerate(cols)],directionTotals={k:float(sum(v,Z)) for k,v in groups.items()},productionAdmitted=False,causalDecisionRankingAvailable=False,actualHistoricalReplayRerun=False,archiveSha256=p['archiveSha256'],nav82Sha256=p['nav82Sha256'],matchedPrivateSha256=p['matchedPrivateSha256']);return result,rows
if __name__=='__main__':
 with localcontext() as ctx:
  ctx.prec=50;r,rows=run(*sys.argv[1:4]);Path(sys.argv[4]).write_text(json.dumps(r,sort_keys=True,indent=2)+'\n');Path(sys.argv[5]).write_text(json.dumps(rows,sort_keys=True,indent=2)+'\n');print(json.dumps(r,indent=2))
