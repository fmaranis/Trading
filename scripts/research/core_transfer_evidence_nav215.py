"""NAV215 offline documentary/chronology gate. Synthetic fixtures, no orders.
Hashes bind evidence reference syntax only; they do not prove authenticity,
broker terms, legal/tax applicability, consent or historical availability.
"""
from datetime import datetime
from decimal import Decimal
import re
from zoneinfo import ZoneInfo
from core_capture_receipt_nav122 import verify_as_of, exact_time, strict_date, ReceiptRejected, FUNDS

def check(ok,reason):
 if not ok:raise ReceiptRejected(reason)
def money(v):
 check(isinstance(v,str) and re.fullmatch(r'[0-9]{1,14}(?:\.[0-9]{1,6})?',v),'MONEY_REQUIRED_NONNEGATIVE')
 return Decimal(v)
def digest(v):
 check(isinstance(v,str) and bool(re.fullmatch(r'[0-9a-f]{64}',v)),'EVIDENCE_DIGEST_REQUIRED')
 return v
def utc(v):return exact_time(v,'EVENT_UTC_REQUIRED')
TERMS={'isin','eligibilitySha','capturePermissionSha','cutoffPolicySha','costPolicySha','taxPolicySha','checkedUtc','zone'}
EVENTS=('originRequestUtc','originApplicableCutoffUtc','originAcceptedUtc','originValuationUtc','cashAvailableUtc','destinationRequestUtc','destinationApplicableCutoffUtc','destinationAcceptedUtc','destinationValuationUtc','destinationSettledUtc')
FIELDS={'schema','mode','decisionUtc','origin','destination','originTerms','destinationTerms','events','evidence','labels','amounts'}
AMOUNTS={'originGrossEUR','originFeesEUR','withholdingEUR','cashAvailableEUR','destinationNetSubscriptionEUR','destinationFeesEUR','cashResidualEUR'}
def check_route(route,receipts,policy):
 check(isinstance(route,dict) and set(route)==FIELDS,'ROUTE_FIELDS')
 check(route['schema']=='CORE_TRANSFER_EVIDENCE_NAV215_DRAFT_V1' and route['mode']=='SYNTHETIC_OFFLINE_ONLY','RESEARCH_ONLY')
 origin,dest=route['origin'],route['destination']
 check(isinstance(origin,str) and isinstance(dest,str) and origin in FUNDS and dest in FUNDS and origin!=dest,'EXACT_DISTINCT_ISINS')
 decision=utc(route['decisionUtc'])
 for isin,t in ((origin,route['originTerms']),(dest,route['destinationTerms'])):
  check(isinstance(t,dict) and set(t)==TERMS and t['isin']==isin,'TERMS_SCOPE')
  check(utc(t['checkedUtc'])<=decision,'LATE_TERMS')
  for k in ('eligibilitySha','capturePermissionSha','cutoffPolicySha','costPolicySha','taxPolicySha'):digest(t[k])
  try:ZoneInfo(t['zone'])
  except (TypeError,ValueError,KeyError):raise ReceiptRejected('ZONE_REQUIRED')
 obs=verify_as_of(receipts,route['decisionUtc'],policy)
 selected=obs['selected'];check({origin,dest}<=set(r['isin'] for r in selected),'NO_ASOF_EVIDENCE_BOTH_LEGS')
 e=route['events'];proof=route['evidence']
 check(isinstance(e,dict) and set(e)==set(EVENTS) and isinstance(proof,dict) and set(proof)==set(EVENTS),'EVENTS_COMPLETE')
 for k in EVENTS:digest(proof[k])
 t={k:utc(v) for k,v in e.items()}
 # Conservative supported chronology; never infer or synthesize missing
 # clocks from valuation labels, generic settlement terms or request dates.
 chain=['originRequestUtc','originAcceptedUtc','originValuationUtc','cashAvailableUtc','destinationRequestUtc','destinationAcceptedUtc','destinationValuationUtc','destinationSettledUtc']
 check(decision<=t[chain[0]] and all(t[a]<=t[b] for a,b in zip(chain,chain[1:])),'EVENT_CHRONOLOGY')
 labels=route['labels'];check(isinstance(labels,dict) and set(labels)=={'origin','destination'},'VALUATION_LABELS_REQUIRED')
 for leg in ('origin','destination'):
  label=strict_date(labels[leg]);check(t[leg+'ValuationUtc'].astimezone(ZoneInfo(route[leg+'Terms']['zone'])).date()==label,'VALUATION_LOCAL_LABEL')
  check(t[leg+'RequestUtc']<=t[leg+'ApplicableCutoffUtc']<=t[leg+'ValuationUtc'],'APPLICABLE_CUTOFF')
 # Money reconciliation only; does not determine taxes, rates or actual costs.
 a=route['amounts'];check(isinstance(a,dict) and set(a)==AMOUNTS,'AMOUNTS_COMPLETE')
 v={k:money(x) for k,x in a.items()}
 check(v['originGrossEUR']>0 and v['destinationNetSubscriptionEUR']>0,'NONZERO_LEGS')
 check(v['originGrossEUR']-v['originFeesEUR']-v['withholdingEUR']==v['cashAvailableEUR'],'PROCEEDS_RECONCILIATION')
 check(v['destinationNetSubscriptionEUR']+v['destinationFeesEUR']+v['cashResidualEUR']==v['cashAvailableEUR'],'DESTINATION_CASH_RECONCILIATION')
 gap=int((t['destinationValuationUtc']-t['originValuationUtc']).total_seconds())
 wait=int((t['cashAvailableUtc']-t['originValuationUtc']).total_seconds())
 return {'status':'OFFLINE_CONSISTENCY_ONLY','originAuthenticated':False,'clockVerified':False,'taxApplicabilityProven':False,'accountEligibilityProven':False,'capturePermissionProven':False,'actualExecutionProven':False,'decisionAuthority':False,'origin':origin,'destination':dest,'outOfExposureSeconds':gap,'notYetAvailableCashSeconds':wait,'availableWaitingSeconds':gap-wait,'cashResidualEUR':str(v['cashResidualEUR']),'asOfReceiptCount':len(selected)}
