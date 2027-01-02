"""Frozen prospective initial-core trace validator. Real ingestion remains CLOSED until provenance exists."""
from pathlib import Path
from datetime import date,datetime,time,timedelta,timezone
from zoneinfo import ZoneInfo
from decimal import Decimal as D, InvalidOperation
import json,hashlib,copy
ROOT=Path(__file__).resolve().parents[2];PLAN=ROOT/'docs/CORE_INITIAL_CHOICE_PROSPECTIVE_NAV247_PLAN.json';PIN='745091fe666b355f5e58614dcfbc956e0125121fabdf1e90331642b7d152934b';sha=lambda b:hashlib.sha256(b).hexdigest();P=json.loads(PLAN.read_bytes());assert sha(PLAN.read_bytes())==PIN
ids=P['eligibleIdentities'];zone=ZoneInfo('Europe/Madrid');checks=0
def ck(ok,why):
 global checks
 if not ok:raise ValueError(why)
 checks+=1
def day(s):
 ck(isinstance(s,str),'date type');v=date.fromisoformat(s);ck(v.isoformat()==s,'date format');return v
def ts(s):
 ck(isinstance(s,str),'time type');v=datetime.fromisoformat(s.replace('Z','+00:00'));ck(v.tzinfo is not None,'timezone');return v
def number(v):
 ck(not isinstance(v,bool) and isinstance(v,(int,float,D)),'number');x=D(str(v));ck(x.is_finite(),'finite');return x
def hx(x):return isinstance(x,str) and len(x)==64 and all(c in '0123456789abcdef' for c in x)

def check_source_pins(root=ROOT):
 for n,h in P['sourcePins'].items():ck(sha((root/n).read_bytes())==h,'SOURCE_PIN '+n)

def validate_synthetic_envelope(a, *, synthetic=False):
 # Real capture cannot be authenticated by self-asserted JSON booleans. Do not remove gate until a separately reviewed verifier supplies source receipts.
 ck(synthetic is True and a.get('scope')=='SYNTHETIC_TEST_ONLY','REAL_CAPTURE_DISABLED_UNVERIFIED_PROVENANCE')
 ck(a.get('planSha256')==PIN and a.get('engineCommit')==P['referenceEngineCommit'] and a.get('simulationMode')=='CUSTODIA_ENGINE' and a.get('initialPortfolioSource')=='ZERO' and a.get('frequency')=='MONTHLY' and a.get('initialCapitalEur')==10000,'binding')
 ck(all(hx(a.get(k)) for k in ('archiveSha256','calendarSha256','inputSha256','receiptSha256')),'hash shape only')
 d=day(a['decisionDate']);asof=day(a['decisionAsOfDate']);prior=day(a['priorCommonSession']);ck(day(P['decisionWindow'][0])<=d<=day(P['decisionWindow'][1]) and prior<d and asof<=prior,'date scope')
 calendar=[day(x) for x in a['calendarLabels']];ck(calendar==sorted(set(calendar)) and len(calendar)>=2 and prior in calendar and d in calendar and calendar[calendar.index(d)-1]==prior,'ordered predeclared calendar');ck(d==next(x for x in calendar if x.year==d.year and x.month==d.month),'first monthly common session');capt=ts(a['capturedAt']);pub=ts(a['publishedAt']);obs=ts(a['receiptObservedAt']);cal=ts(a['calendarCapturedAt']);source=ts(a['inputPublishedAt']);ck(cal.astimezone(zone).date()<d.replace(day=1) and source<=capt<=pub<=obs and capt.astimezone(zone).date()==d and obs.astimezone(zone).date()==d,'not contemporaneous')
 trace=a['entry'];ck(trace['decisionDate']==a['decisionDate'] and trace['decisionAsOfDate']==a['decisionAsOfDate'] and trace['incumbentAssetId'] is None and trace['incumbentHealthy'] is None and trace['incumbentState']=='NONE','not initial exact trace')
 rows=trace['candidates'];ck(len(rows)==4 and {r['assetId'] for r in rows}==set(ids),'universe not complete')
 inputs=a['inputs'];ck(len(inputs)==4 and {x['assetId'] for x in inputs}==set(ids),'input coverage');imap={x['assetId']:x for x in inputs};rank=[]
 for r in rows:
  identity=r['assetId'];ticker,isin,kind=ids[identity];i=imap[identity];ck(r['ticker']==ticker and i['ticker']==ticker and i['isin']==isin and i['currency']=='EUR' and i['instrumentType']==kind,'exact product');ck(i['available'] is True and hx(i['sourceSha256']) and day(i['lastDataDate'])<=prior and ts(i['publishedAt'])<=capt,'input eligibility/lag');ck(r['evidenceSufficient'] is True,'insufficient evidence');ck(number(r['currentlyHeldEur'])==0,'nonzero incumbent');raw=number(r['rawScore']);cons=number(r['consensusScore']);ex=number(r['excessVsCashPctPoints']) if r['excessVsCashPctPoints'] is not None else D(0);comp=raw+cons*5+max(D(-20),min(D(20),ex))*D('.5');ck(abs(comp-number(r['compositeScore']))<=D('0.00000001'),'composite mismatch');ck(isinstance(r['cashPasses'],bool) and isinstance(r['structuralDowntrend'],bool) and isinstance(r['healthy'],bool),'flag types');healthy=not r['structuralDowntrend'] and cons>=0 and r['cashPasses'];ck(r['healthy']==healthy,'health mismatch');rank.append((identity,comp,cons,healthy))
 # The engine's actual rank tie-break is consensus then identifier (display array has score then ID).
 eligible=sorted([x for x in rank if x[3]],key=lambda r:(-r[1],-r[2],r[0]));selected=eligible[0][0] if eligible else None;ck(trace['selectedAssetId']==selected and trace['selectedTicker']==(ids[selected][0] if selected else None) and trace['reason']==('BEST_HEALTHY_CORE' if selected else 'NO_HEALTHY_CORE'),'selected inconsistent with recorded scores');return dict(scope='SYNTHETIC_SEMANTIC_ACCEPTANCE_ONLY',selected=selected,cohort=d.isoformat(),actualObservation=False,productionAdmitted=False)

def fixture():
 result={'scope':'SYNTHETIC_TEST_ONLY','planSha256':PIN,'engineCommit':P['referenceEngineCommit'],'simulationMode':'CUSTODIA_ENGINE','initialPortfolioSource':'ZERO','frequency':'MONTHLY','initialCapitalEur':10000,'decisionDate':'2027-01-04','decisionAsOfDate':'2026-12-31','priorCommonSession':'2026-12-31','calendarLabels':['2026-12-31','2027-01-04','2027-01-05'],'calendarCapturedAt':'2026-12-30T12:00:00+01:00','inputPublishedAt':'2027-01-04T08:00:00+01:00','capturedAt':'2027-01-04T09:00:00+01:00','publishedAt':'2027-01-04T09:01:00+01:00','receiptObservedAt':'2027-01-04T09:02:00+01:00'}
 for k in ('archiveSha256','calendarSha256','inputSha256','receiptSha256'):result[k]='0'*64
 rows=[];inputs=[]
 for n,(asset,(ticker,isin,kind)) in enumerate(ids.items()):
  raw=20+n;cons=2;ex=10;rows.append(dict(assetId=asset,ticker=ticker,rawScore=raw,consensusScore=cons,excessVsCashPctPoints=ex,compositeScore=raw+cons*5+ex*.5,currentlyHeldEur=0,evidenceSufficient=True,structuralDowntrend=False,cashPasses=True,healthy=True,favorableVotes=3));inputs.append(dict(assetId=asset,ticker=ticker,isin=isin,currency='EUR',instrumentType=kind,available=True,lastDataDate='2026-12-31',publishedAt='2027-01-04T08:00:00+01:00',sourceSha256='0'*64))
 selected=list(ids)[-1];result['entry']=dict(decisionDate=result['decisionDate'],decisionAsOfDate=result['decisionAsOfDate'],incumbentAssetId=None,incumbentHealthy=None,incumbentState='NONE',selectedAssetId=selected,selectedTicker=ids[selected][0],reason='BEST_HEALTHY_CORE',candidates=rows);result['inputs']=inputs;return result

def tests():
 check_source_pins();a=fixture();ck(validate_synthetic_envelope(a,synthetic=True)['selected']=='EUNL','positive ranking');b=copy.deepcopy(a)
 for r in b['entry']['candidates']:r['cashPasses']=r['healthy']=False
 b['entry'].update(selectedAssetId=None,selectedTicker=None,reason='NO_HEALTHY_CORE');ck(validate_synthetic_envelope(b,synthetic=True)['selected'] is None,'no healthy');b=copy.deepcopy(a);r=b['entry']['candidates'][0];r.update(rawScore=18,consensusScore=3,compositeScore=38);# tie score 38, higher consensus
 b['entry'].update(selectedAssetId='FUND_VANGUARD_GLOBAL',selectedTicker=ids['FUND_VANGUARD_GLOBAL'][0]);ck(validate_synthetic_envelope(b,synthetic=True)['selected']=='FUND_VANGUARD_GLOBAL','actual consensus tie-break')
 mutants=[lambda x:x.update(receiptObservedAt='2027-01-05T00:01:00+01:00'),lambda x:x.update(engineCommit='later'),lambda x:x.update(initialPortfolioSource='EXISTING'),lambda x:x.update(decisionAsOfDate='2027-01-04'),lambda x:x.update(calendarCapturedAt='2027-01-02T00:00:00+01:00'),lambda x:x['calendarLabels'].append('2027-01-05'),lambda x:x['entry']['candidates'].pop(),lambda x:x['entry']['candidates'][0].update(assetId='CORE_PH4_R3_DBXW_WORLD'),lambda x:x['entry']['candidates'][0].update(ticker='wrong'),lambda x:x['entry']['candidates'][0].update(currentlyHeldEur=1),lambda x:x['entry']['candidates'][0].update(compositeScore=999),lambda x:x['entry']['candidates'][0].update(healthy=False),lambda x:x['entry']['candidates'][0].update(evidenceSufficient=False),lambda x:x['inputs'][0].update(isin='wrong'),lambda x:x['inputs'][0].update(available=False),lambda x:x['inputs'][0].update(lastDataDate='2027-01-04'),lambda x:x['inputs'][0].update(publishedAt='2027-01-04T10:00:00+01:00'),lambda x:x['entry'].update(selectedAssetId='FUND_VANGUARD_GLOBAL',selectedTicker=ids['FUND_VANGUARD_GLOBAL'][0]),lambda x:x.update(archiveSha256='fake'),lambda x:x['entry'].update(incumbentAssetId='EUNL')]
 for mutate in mutants:
  x=copy.deepcopy(a);mutate(x)
  try:validate_synthetic_envelope(x,synthetic=True)
  except (ValueError,TypeError,KeyError,StopIteration,InvalidOperation):ck(True,'mutant rejected')
  else:raise AssertionError('mutant accepted')
 try:validate_synthetic_envelope(a)
 except ValueError as e:ck(str(e)=='REAL_CAPTURE_DISABLED_UNVERIFIED_PROVENANCE','real disabled')
 else:raise AssertionError('real ingestion allowed')
 return dict(planSha256=PIN,checks=checks,mutantsRejected=len(mutants),syntheticCases=3,sourcePinsVerified=4,realObservations=0,realCaptureEnabled=False,noOrders=True,productionAdmitted=False)
if __name__=='__main__':
 import sys
 r=tests()
 if len(sys.argv)==2:
  raw=Path(sys.argv[1]).read_bytes();traces=json.loads(raw);ck(len(traces)==4,'four real-selector synthetic traces');actual=[]
  for entry in traces:
   a=fixture();a['entry']=entry;out=validate_synthetic_envelope(a,synthetic=True);actual.append(out['selected'])
  ck(actual==['EUNL','FUND_VANGUARD_GLOBAL',None,'EUNL'],'actual vs independent rank');r.update(checks=checks,actualEngineSyntheticCases=4,actualEngineTraceSha256=sha(raw),actualEngineChoices=actual)
 print(json.dumps(r,indent=2,sort_keys=True))
