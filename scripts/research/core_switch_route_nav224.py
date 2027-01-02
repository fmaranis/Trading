"""Research-only route evidence. All fixtures synthetic; no decision or trade."""
from pathlib import Path
from datetime import datetime
import hashlib, json
from zoneinfo import ZoneInfo
from core_transfer_evidence_nav215 import check, money, digest, utc, TERMS, AMOUNTS, FUNDS, verify_as_of, strict_date, ReceiptRejected
COMMON=('jointRequestUtc','originForwardedUtc','originAcceptedUtc','originApplicableCutoffUtc','originValuationUtc','destinationApplicableCutoffUtc','destinationValuationUtc','originConfirmedUtc','destinationConfirmedUtc','destinationSettledUtc')
ORDINARY=('fundsAtDestinationUtc','destinationLegSubmittedUtc','destinationAcceptedUtc')
SWITCH=('switchAcceptedUtc',)
FIELDS={'schema','mode','routeKind','decisionUtc','origin','destination','originTerms','destinationTerms','pairProof','events','evidence','labels','amounts','cashMadeAvailableToInvestor'}
PAIR={'origin','destination','kind','scope','checkedUtc','validUntilUtc','eligibilitySha','allowsJointValuation','sameManager'}
def check_route(r,receipts,policy):
 check(isinstance(r,dict) and set(r)==FIELDS,'ROUTE_FIELDS')
 check(r['schema']=='CORE_SWITCH_ROUTE_NAV224_DRAFT_V1' and r['mode']=='SYNTHETIC_OFFLINE_ONLY','RESEARCH_ONLY')
 kind=r['routeKind'];check(kind in ('ORDINARY','SWITCH'),'ROUTE_KIND')
 o,d=r['origin'],r['destination'];check(isinstance(o,str) and isinstance(d,str) and o in FUNDS and d in FUNDS and o!=d,'EXACT_DISTINCT_ISINS')
 decision=utc(r['decisionUtc'])
 for isin,t in ((o,r['originTerms']),(d,r['destinationTerms'])):
  check(isinstance(t,dict) and set(t)==TERMS and t['isin']==isin,'TERMS_SCOPE')
  check(utc(t['checkedUtc'])<=decision,'LATE_TERMS')
  for k in ('eligibilitySha','capturePermissionSha','cutoffPolicySha','costPolicySha','taxPolicySha'):digest(t[k])
  try:ZoneInfo(t['zone'])
  except (TypeError,ValueError,KeyError):raise ReceiptRejected('ZONE_REQUIRED')
 proof=r['pairProof']
 check(isinstance(proof,dict) and set(proof)==PAIR and proof['origin']==o and proof['destination']==d and proof['kind']==kind,'PAIR_SCOPE')
 check(proof['scope']=='EXACT_DIRECTED_PAIR_SYNTHETIC' and utc(proof['checkedUtc'])<=decision<=utc(proof['validUntilUtc']),'PAIR_ASOF')
 digest(proof['eligibilitySha'])
 check(type(proof['sameManager']) is bool and type(proof['allowsJointValuation']) is bool,'PAIR_BOOLEAN')
 check((kind=='SWITCH' and proof['sameManager'] and proof['allowsJointValuation']) or (kind=='ORDINARY' and not proof['allowsJointValuation']),'PAIR_MODE')
 selected=verify_as_of(receipts,r['decisionUtc'],policy)['selected']
 check({o,d}<=set(x['isin'] for x in selected),'NO_ASOF_EVIDENCE_BOTH_LEGS')
 keys=set(COMMON+(SWITCH if kind=='SWITCH' else ORDINARY))
 check(isinstance(r['events'],dict) and set(r['events'])==keys and isinstance(r['evidence'],dict) and set(r['evidence'])==keys,'EVENTS_COMPLETE')
 for k in keys:digest(r['evidence'][k])
 t={k:utc(v) for k,v in r['events'].items()}
 j=t['jointRequestUtc'];f=t['originForwardedUtc'];a=t['originAcceptedUtc'];v1=t['originValuationUtc'];v2=t['destinationValuationUtc']
 cf1=t['originConfirmedUtc'];cf2=t['destinationConfirmedUtc'];settled=t['destinationSettledUtc'];c1=t['originApplicableCutoffUtc'];c2=t['destinationApplicableCutoffUtc']
 check(decision<=j<=f<=a<=v1 and f<=c1<=v1,'ORIGIN_CHRONOLOGY')
 check(v1<=cf1 and v2<=cf2 and max(cf1,cf2)<=settled,'CONFIRMATION_CHRONOLOGY')
 labels=r['labels'];check(isinstance(labels,dict) and set(labels)=={'origin','destination'},'VALUATION_LABELS_REQUIRED')
 for leg in ('origin','destination'):
  label=strict_date(labels[leg]);check(t[leg+'ValuationUtc'].astimezone(ZoneInfo(r[leg+'Terms']['zone'])).date()==label,'VALUATION_LOCAL_LABEL')
 if kind=='ORDINARY':
  cash=t['fundsAtDestinationUtc'];sub=t['destinationLegSubmittedUtc'];da=t['destinationAcceptedUtc']
  check(v1<=cash<=sub<=da<=v2 and sub<=c2<=v2,'ORDINARY_FUNDS_CHRONOLOGY')
  waiting=(cash-v1).total_seconds()
 else:
  sa=t['switchAcceptedUtc']
  check(j<=sa<=min(v1,v2) and j<=c2<=v2 and labels['origin']==labels['destination'],'SWITCH_COMMON_LABEL_CHRONOLOGY')
  waiting=None  # no fictitious separate cash receipt used to price a joint switch
 check(r['cashMadeAvailableToInvestor'] is False,'CASH_NOT_AVAILABLE_TO_INVESTOR')
 a=r['amounts'];check(isinstance(a,dict) and set(a)==AMOUNTS,'AMOUNTS_COMPLETE')
 v={k:money(x) for k,x in a.items()}
 check(v['originGrossEUR']>0 and v['destinationNetSubscriptionEUR']>0,'NONZERO_LEGS')
 check(v['originGrossEUR']-v['originFeesEUR']-v['withholdingEUR']==v['cashAvailableEUR'],'PROCEEDS_RECONCILIATION')
 check(v['destinationNetSubscriptionEUR']+v['destinationFeesEUR']+v['cashResidualEUR']==v['cashAvailableEUR'],'DESTINATION_CASH_RECONCILIATION')
 return {'status':'OFFLINE_CONSISTENCY_ONLY','routeKind':kind,'origin':o,'destination':d,'sameValuationLabel':labels['origin']==labels['destination'],'signedValuationPointSeparationSeconds':int((v2-v1).total_seconds()),'ordinaryFundsTransitSeconds':None if waiting is None else int(waiting),'administrativeConfirmationSecondsAfterLastValuation':int((max(cf1,cf2)-max(v1,v2)).total_seconds()),'administrativeSettlementSecondsFromRequest':int((settled-j).total_seconds()),'outOfMarketSeconds':None,'actualEligibilityProven':False,'actualExecutionProven':False,'taxApplicabilityProven':False,'decisionAuthority':False,'cashResidualEUR':str(v['cashResidualEUR']),'asOfReceiptCount':len(selected)}
def pair_matrix(p218):
 classes=p218['classes'];check(len(classes)==8 and {x['isin'] for x in classes}==set(FUNDS),'EXACT_UNIVERSE')
 rows=[]
 for a in classes:
  for b in classes:
   if a is b:continue
   ca=(a['businessDaysBeforeDealing'],a['issuerCETCutoffHour']);cb=(b['businessDaysBeforeDealing'],b['issuerCETCutoffHour'])
   rows.append({'origin':a['isin'],'destination':b['isin'],'sameIssuerCutoffSignature':ca==cb,'originIssuerCutoff':list(ca),'destinationIssuerCutoff':list(cb),'routeEligibility':'UNKNOWN','switchValuationGap':'UNKNOWN','brokerCutoffEvidence':'UNKNOWN'})
 return rows
