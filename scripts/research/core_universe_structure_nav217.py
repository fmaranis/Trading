"""Issuer fees and public country classifications, no prices or predictive results."""
import json,sys,hashlib,pathlib,re
from decimal import Decimal as D
from fractions import Fraction as F
p,base,out=map(pathlib.Path,sys.argv[1:]);s=json.loads(p.read_bytes());sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
prior=base/'docs/CORE_STRUCTURAL_NAV216_INPUT.json';res=base/'docs/CORE_STRUCTURAL_NAV216_RESULT.json';assert sha(prior)==s['nav216InputSHA'] and sha(res)==s['nav216ResultSHA'];old=json.loads(prior.read_bytes())
checks=0
def ck(v,m):
 global checks
 if not v:raise AssertionError(m)
 checks+=1
def text(v):return format(v,'f')
u=(base/'src/investment/decision/assetUniverse.ts').read_text().split('export const EUR_ASSET_UNIVERSE: AssetUniverseItem[] = [',1)[1].split('];',1)[0];ids=re.findall(r"isin: '([A-Z0-9]{12})'[^\n]*instrumentType: 'MUTUAL_FUND'",u)
ck(len(ids)==8 and set(ids)=={x['isin'] for x in s['classes']},'exact existing universe')
for x in [old['global'],old['esg']]:
 f=next(a for a in s['classes'] if a['isin']==x['isin'])
 ck(x['ocfPct']==f['ocf'] and x['underlyingTransactionPct']==f['transaction'],'prior KID consistent')
cost={}
for x in s['classes']:
 a,b=D(x['ocf']),D(x['transaction']);t=a+b;ck(t*100==D(x['kidOneYearEUR']),'KID 10k euro');ck(x['risk'] in [4,5],'risk numeric');cost[x['isin']]=t
sets={k:set(v) for k,v in s['marketSets'].items()}
for k,v in sets.items():ck(len(v)==len(s['marketSets'][k]),'unique market list');ck(all(re.fullmatch('[A-Z]{2}',a) for a in v),'code')
for family in ('MSCI','FTSE'):ck(not sets[family+'_DM']&sets[family+'_EM'],'same-family nonoverlap')
union=set.union(*sets.values());rows=[]
for developed in ('MSCI_DM','FTSE_DM'):
 for emerging in ('MSCI_EM','FTSE_EM'):
  a,b=sets[developed],sets[emerging];both=sorted(a&b);covered=a|b;missing=sorted(union-covered)
  ck(len(a)+len(b)==len(covered)+len(both),'set inclusion-exclusion')
  ck(len(covered)+len(missing)==len(union),'complement')
  rows.append({'developed':developed,'emerging':emerging,'countryBucketsCovered':len(covered),'overlapBuckets':both,'outsideCombinedCoverage':missing})
ck(next(x for x in rows if x['developed']=='FTSE_DM' and x['emerging']=='MSCI_EM')['overlapBuckets']==['GR','KR','PL'],'cross classification triple')
samples=[]
for emWeight in [10,20,30]:
 w=D(emWeight)/100
 for d,e,di,ei in [('MSCI_DM','MSCI_EM','IE00B03HD191','IE0031786696'),('FTSE_DM','FTSE_EM','IE00B5456744','IE00BKV0W243'),('FTSE_DM','MSCI_EM','IE00B5456744','IE0031786696'),('MSCI_DM','FTSE_EM','IE00B03HD191','IE00BKV0W243')]:
  devK=D(s['KoreaFundPct'][d]) if d in s['KoreaFundPct'] else D(0)
  emK=D(s['KoreaFundPct'][e]) if e in s['KoreaFundPct'] else D(0)
  ck((devK>0)==('KR' in sets[d]) and (emK>0)==('KR' in sets[e]),'Korea structural exclusion convention')
  k=(1-w)*devK+w*emK;f=(1-w)*cost[di]+w*cost[ei]
  ck(F(k)==(1-F(w))*F(devK)+F(w)*F(emK),'independent Korea weighted arithmetic')
  ck(F(f)==(1-F(w))*F(cost[di])+F(w)*F(cost[ei]),'independent weighted costs')
  samples.append({'developed':d,'emerging':e,'emergingWeightPct':emWeight,'indicativeFundKoreaPct':text(k),'estimatedAnnualInternalCostsEUR10000':text(f*100)})
em={}
for k in ['MSCI_EM','FTSE_EM']:
 x=s['emCountryPct'][k];em[k]={'taiwanChinaIndiaPct':text(sum(D(x[i]) for i in ['TW','CN','IN'])),'tsmcPct':s['emTSMCPct'][k],'stockCount':s['emStocks'][k]};ck(D(em[k]['taiwanChinaIndiaPct'])>=D(em[k]['tsmcPct']),'subset')
result={'scope':s['scope'],'inputSHA256':sha(p),'checks':checks,'internalCostPct':{k:text(v) for k,v in cost.items()},'countryBucketSetsCount':{k:len(v) for k,v in sets.items()},'unionBuckets':len(union),'compositions':rows,'illustrativeBlendNoReturn':samples,'emConcentration':em,'classificationOnlyNoActualZeroExposureClaim':True,'brokerVerified':False,'productionAuthority':False}
out.write_text(json.dumps(result,sort_keys=True,indent=2)+'\n');print(json.dumps(result,indent=2))
