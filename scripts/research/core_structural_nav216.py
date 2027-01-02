"""Public current structural arithmetic and archived date-label regime audit only. No returns."""
import pathlib,json,hashlib,sys,csv,io,datetime,collections
from decimal import Decimal as D
from fractions import Fraction as F
def sha(x):return hashlib.sha256(x).hexdigest()
inp,pkg,out,universe=map(pathlib.Path,sys.argv[1:]);p=json.loads(inp.read_bytes());raw=pkg.read_bytes();assert sha(raw)==p['historySHA256']
checks=0
def ck(ok,m):
 global checks
 if not ok:raise AssertionError(m)
 checks+=1
def dec(x):return D(str(x))
def txt(x):return format(x,'f')
g,e=p['global'],p['esg'];u=universe.read_text()
for f in [g,e]:ck(u.count(f"isin: '{f['isin']}'")==1,'exact single core class');ck(sum(map(len,f['top10Pct'].values()))==10,'ten securities');ck(len(f['top10Pct'])==9,'nine issuers');ck(f['stocks']>0 and f['benchmarkStocks']>=f['stocks'],'fund versus benchmark count')
ck(g['isin']!=e['isin'] and g['index']!=e['index'],'non-equivalent benchmark')
costs={}
for k,f in [('global',g),('esg',e)]:
 cost=dec(f['ocfPct'])+dec(f['underlyingTransactionPct']);ck(cost*100==dec(f['kidYearCostsEUR10000']),'KID one-year example')
 holdings={n:sum(map(dec,w)) for n,w in f['top10Pct'].items()};tot=sum(holdings.values())
 ck(0<tot<100,'weight')
 ck(tot==sum(dec(w) for ws in f['top10Pct'].values() for w in ws),'independent total')
 costs[k]={'annualEstimatedFundCostPct':txt(cost),'annualFeeFraction':txt(cost/100),'top10Securities9IssuersPct':txt(tot),'top3IssuerPct':txt(sum(sorted(holdings.values(),reverse=True)[:3])),'alphabetCombinedPct':txt(holdings['Alphabet']),'top9IssuerHHIContribution':txt(sum((w/100)**2 for w in holdings.values()))}
ck(set(g['top10Pct'])==set(e['top10Pct']),'same displayed issuers')
diff=dec(costs['esg']['annualEstimatedFundCostPct'])-dec(costs['global']['annualEstimatedFundCostPct']);ck(diff==D('.02'),'total fee gap')
deltas={k:txt(dec(v)-dec(g['countriesPct'][k])) for k,v in e['countriesPct'].items() if k in g['countriesPct']}
cg=dec(costs['global']['annualFeeFraction']);ce=dec(costs['esg']['annualFeeFraction']);examples=[]
for years in [1,5,10,20]:
 a=D(10000)*(1-cg)**years;b=D(10000)*(1-ce)**years
 qa=F(10000)*(1-F(cg))**years;qb=F(10000)*(1-F(ce))**years
 ck(abs((a-b)-D((qa-qb).numerator)/D((qa-qb).denominator))<D('1e-20'),'rational cost example')
 examples.append({'years':years,'globalMinusESGOnIdenticalZeroGrossReturnEUR':txt((a-b).quantize(D('.01')))})
# date labels only. No performance is read or calculated.
files=json.loads(raw)['files'];dates={}
for q in files:
 ck(sha(q['csv'].encode())==q['sha256'],'exact CSV integrity')
 labels=[row['date'] for row in csv.DictReader(io.StringIO(q['csv']))]
 ck(labels==sorted(set(labels)),'ascending unique dates')
 for s in labels:ck(datetime.date.fromisoformat(s).isoformat()==s,'valid date')
 dates[q['name'].removesuffix('.csv')]=set(labels)
ck(len(dates)==8 and g['isin'] in dates and e['isin'] in dates,'exact eight')
reg=p['esgBenchmarkChange'];blocks={}
universes={'pair':[g['isin'],e['isin']],'eight':list(dates),'seven':[k for k in dates if k!='IE00BKV0W243']}
for k,ids in universes.items():
 labels=sorted(set.intersection(*(dates[i] for i in ids)));old=[d for d in labels if d<reg];transition=[d for d in labels if d==reg];post=[d for d in labels if d>reg]
 ck(len(old)+len(transition)+len(post)==len(labels),'regime partition')
 # 252 historical returns require 253 post-change observations; three common labels lag, first decision after.
 earliest=post[255] if len(post)>255 else None
 blocks[k]={'count':len(labels),'first':labels[0],'last':labels[-1],'oldBenchmarkLabels':len(old),'transitionLabel':len(transition),'strictlyPostChangeLabels':len(post),'firstPostChange':post[0] if post else None,'firstDecisionWith252PostChangeReturnsAnd3LabelLag':earliest}
ck(blocks['eight']['oldBenchmarkLabels']==0 and blocks['seven']['oldBenchmarkLabels']>0,'recent versus extended regime distinction')
res={'scope':p['scope'],'inputSHA256':sha(inp.read_bytes()),'costAndConcentration':costs,'stockCountRatioESGToGlobal':txt(D(e['stocks'])/D(g['stocks'])),'esgMinusGlobalTop10PctPoints':txt(dec(costs['esg']['top10Securities9IssuersPct'])-dec(costs['global']['top10Securities9IssuersPct'])),'currentCommonCountriesESGMinusGlobalPctPoints':deltas,'currentFundCostGapPctPoints':txt(diff),'extraAnnualGrossReturnRequiredESGUnderIdenticalCostsOnlyPct':txt(((1-cg)/(1-ce)-1)*100),'illustrativeCostOnly':examples,'regimeAuditNoReturns':blocks,'checks':checks,'noHistoricFeeInference':True,'brokerVerified':False,'productionAuthority':False}
out.write_text(json.dumps(res,indent=2,sort_keys=True)+'\n');print(json.dumps(res,indent=2))
