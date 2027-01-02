"""Read-only aggregation of already-consumed research + exact archived signal counts. No market input or engine invocation."""
from pathlib import Path
from decimal import Decimal as D, localcontext
import sys,json,hashlib,copy
import numpy as np
from core_monthly_relative_nav193 import load, GLOBAL
from core_equal_weight_nav243 import NAMES,portfolio,direct_decimal,metrics
ROOT=Path(__file__).resolve().parents[2]
PINS={'CORE_MATCHED_ARCHIVE_NAV239_RESULT.json':'43295bccde6398dddd3b70883a637233733ce4d06581a283d0f54f2f02d3b414','CORE_EQUAL_WEIGHT_NAV243_RESULT.json':'04cbb2a53b79f3f34022cf4b1b32517731dba35a03060f4ed60b3addbf3fc056','CORE_ARCHIVED_SLEEVE_ATTRIBUTION_NAV246_RESULT.json':'d99b3875f6035db237db95a7d968b4ab0dd2e93319b0d230658116bdb78d4852','CORE_STATE_DIVERSIFICATION_NAV245_RESULT.json':'3b055d9adb68e95f16a50e23df7c090fa7b2f8cc84ea7adc2316ea0521355a29','CORE_TEN_INDEXED_ANNUAL_NAV244_RESULT.json':'a4a591ccf2daf7602c611d88054cb568bb7eb4e35891c04beb0ca96ef1835706'}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();N=0
A='6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212';H='a85cdce622cdde69370328b4d3491920406534bece14274ae8d9f7502476be99'
def ck(x,m):
 global N
 if not x:raise ValueError(m)
 N+=1
def doc(n):p=ROOT/'docs'/n;ck(sha(p)==PINS[n],n);return json.loads(p.read_bytes())
def money(x):return round(float(x),2)
def row(label,e,dd,kind,source):return dict(label=label,finalEUR=money(e),gainEUR=money(e-10000),returnPct=round((float(e)/10000-1)*100,4),drawdownPct=round(abs(dd),4) if dd is not None else None,kind=kind,source=source)
def main(source,matched,m243,signals):
 ck(sha(source)=='7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5','NAV82 private exact');ck(sha(matched)==H,'NAV239 matched exact');ck(sha(m243)=='fcb97681457a4c9acd4dec1a0aa683b97d374f56cdbb295026f586bf66ab5359','NAV243 motor exact');ck(sha(signals)=='e0fff69818ecaa019cf7ef489ed99f7d0cc5e3b3200e7109444fc3613e85f341','derived archive signal extract pin')
 a,b,c,d,e=(doc(n) for n in PINS);h=json.loads(matched.read_bytes());m=json.loads(m243.read_bytes());sig=json.loads(signals.read_bytes());pr=b['motorArchiveComparison'];q=d['runs'][2];years=e['runs'];ck(h['archiveSha256']==a['archiveSha256']==c['archiveSha256']==sig['archiveSHA256']==A,'same raw archive');ck(h['dates']==m['dates'] and len(m['dates'])==a['commonMarks']==q['observations']==512 and h['start']==q['start']=='2021-01-04' and h['end']==q['end']=='2022-12-30' and h['initialEUR']==a['initialEUR']==sig['initialCapitalEUR']==10000,'same period');ck(h['notSameTaxOrUniverse'] and not h['fullEngineReplayPossible'] and not c['causalDecisionRankingAvailable'] and not sig['globalSelectionRankingAvailable'],'no reconstructed ranking');
 ck({k:v for k,v in m.items() if k!='dates'}==pr,'original aggregate parity');fund=load(str(source));keys=list(NAMES);dates=h['dates'];pd=[[fund[k][z] for k in keys] for z in dates];p=np.array(pd,dtype=float);motor=np.array(h['motor']['curveEUR']);g=10000*p[:,keys.index(GLOBAL)]/p[0,keys.index(GLOBAL)];ck(metrics(motor)==pr['motor'] and metrics(g)==pr['global'],'independent benchmark and motor metrics');
 for name,rebal,fee in [('hold8',False,0),('annual8',True,.0025)]:
  x,*_=portfolio(p,dates,fee,rebal);y=direct_decimal(pd,dates,fee,rebal);ck(len(x)==len(y)==512 and max(abs(x-y))<1e-7,'exact Decimal parity');ck(metrics(x)==pr[name],name+' exact final and DD');
  for xx,yy in zip(x,y):ck(abs(xx-yy)<1e-7,'per mark parity')
 ck(q['scenarios']['friction']['Equal fixed']['finalEUR']==pr['hold8']['finalEUR'],'NAV245 same fixed result');ck(c['actualMotorEUR']==h['motor']['endEUR'] or abs(c['actualMotorEUR']-h['motor']['endEUR'])<1e-6,'motor attribution consistency');ck(abs((c['actualMotorEUR']-c['globalEUR'])-sum(z['terminalRelativeEUR'] for z in c['sleeves']))<1e-6,'relative contributions telescope');
 rows=[row('Motor Custodia',a['motor']['endEUR'],a['motor']['maxDrawdownPct'],'motor','NAV239'),row('Solo Global',a['benchmark']['endEUR'],a['benchmark']['maxDrawdownPct'],'benchmark','NAV239'),row('Solo ESG desarrollado',a['fixedFunds']['IE00B5456744']['endEUR'],a['fixedFunds']['IE00B5456744']['maxDrawdownPct'],'hypothesis','NAV239'),row('8 × 12,5 % fijo',pr['hold8']['finalEUR'],pr['hold8']['drawdownPct'],'hypothesis','NAV243'),row('8 × 12,5 % anual',pr['annual8']['finalEUR'],pr['annual8']['drawdownPct'],'hypothesis','NAV243')];
 iv=q['scenarios']['friction']['Inverse volatility quarterly'];rows.append(row('8 · inversa del riesgo trimestral',iv['finalEUR'],iv['drawdownPct'],'hypothesis','NAV245'))
 for k,l in [('volatility','Protección por volatilidad'),('breadth','Protección regional')]:v=a['candidates'][k]['25'];rows.append(row(l,v['endEUR'],v['maxDrawdownPct'],'hypothesis','NAV239'))
 rows2=[];ck(years['ten']['dates']==years['eightSame']['dates'] and len(years['ten']['dates'])==7 and years['ten']['annualMarkDrawdownNotDaily'] and years['eightSame']['annualMarkDrawdownNotDaily'],'annual dates');
 for l,k,s in [('Solo Global','ten','Global MSCI World'),('USA 500','ten','USA 500'),('8 × 12,5 % anual','eightSame','Equiponderada anual 25 pb/pata'),('10 × 10 % anual','ten','Equiponderada anual 25 pb/pata')]:
  v=years[k]['strategies'][s];ck(money(v['capitalAtAnnualMarksEUR'][-1])==v['finalEUR'],'annual mark reconciliation');rows2.append(row(l,v['finalEUR'],None,'benchmark' if l=='Solo Global' else 'hypothesis','NAV244'))
 expected=[('FUND_VANGUARD_GLOBAL',12,5,0,0,7,0,0),('FUND_VANGUARD_ESG_DEVELOPED',22,7,3,3,8,7,80),('VWCE',15,9,0,0,6,0,90),('EUNL',18,9,0,0,9,0,90)]
 for r,expect in zip(sig['coreSignals'],expected):ck(tuple([r['assetId'],r['entries'],r['ready'],r['funded'],r['executed'],r['wait'],r['missingTiming'],r['first']['score']])==expect,'signal aggregate');ck(r['entries']==r['ready']+r['wait']+r['missingTiming'],'signal total')
 ck(len(sig['coreSignals'])==4 and sig['coreSignals'][1]['first']['amount']>8371 and 'DYNAMIC_CORE_SELECTOR_V1' in sig['coreSignals'][1]['first']['reason'],'selected ESG');ck(sum(x['entries'] for x in sig['coreSignals'])==67 and sum(x['ready'] for x in sig['coreSignals'])==30 and sum(x['executed'] for x in sig['coreSignals'])==3,'total 67/30/3');
 labels={'FUND_VANGUARD_GLOBAL':'Global','FUND_VANGUARD_ESG_DEVELOPED':'ESG desarrollado','VWCE':'VWCE','EUNL':'EUNL'};first=[dict(label=labels[x['assetId']],timing=x['first']['timing'],timingScore=x['first']['score'],consensus=x['first']['consensus'],initialFundedEUR=money(x['first']['amount']),observedSignals=x['entries'],favorableTiming=x['ready'],funded=x['funded'],executed=x['executed'],missingTiming=x['missingTiming']) for x in sig['coreSignals']];
 return dict(scope='CONSUMED_HISTORICAL_STUDIES_NOT_PRODUCTION_POLICY',productionAdmitted=False,sourcePins=PINS,archiveSHA256=A,matchedSHA256=H,initialEUR=10000,commonMarks=512,window=['2021-01-04','2022-12-30'],annualWindow=['2020-11-30','2026-11-30'],annualMarks=7,motorNotRerun=True,rankingRecorded=False,rows=rows,annualRows=rows2,initialSignals=first,esgRelativeEUR=money(next(z['terminalRelativeEUR'] for z in c['sleeves'] if z['id']=='FUND_VANGUARD_ESG_DEVELOPED')),gapEUR=money(c['gapEUR']),checks=N)
if __name__=='__main__':print(json.dumps(main(*map(Path,sys.argv[1:])),ensure_ascii=False,indent=2,sort_keys=True))
