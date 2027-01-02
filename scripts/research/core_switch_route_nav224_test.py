"""Synthetic route fixtures; no real operation, receipt or eligibility."""
import copy,json,sys,unittest,hashlib
from pathlib import Path
from core_transfer_evidence_nav215_test import terms,receipt,setup,TRUST,O,D,H
from core_transfer_evidence_nav215 import check_route as old_check
from core_switch_route_nav224 import check_route,pair_matrix,ReceiptRejected,FUNDS,COMMON,ORDINARY,SWITCH
def base(kind='SWITCH',o=O,d=D):
 vals={'jointRequestUtc':'2030-01-08T09:00:00Z','originForwardedUtc':'2030-01-08T09:01:00Z','originAcceptedUtc':'2030-01-08T09:02:00Z','originApplicableCutoffUtc':'2030-01-08T12:00:00Z','originValuationUtc':'2030-01-08T16:00:00Z','destinationApplicableCutoffUtc':'2030-01-08T12:00:00Z','destinationValuationUtc':'2030-01-08T17:00:00Z','originConfirmedUtc':'2030-01-09T08:00:00Z','destinationConfirmedUtc':'2030-01-10T09:00:00Z','destinationSettledUtc':'2030-01-11T09:00:00Z'}
 if kind=='SWITCH':vals['switchAcceptedUtc']='2030-01-08T09:03:00Z'
 else:
  vals.update(fundsAtDestinationUtc='2030-01-10T09:00:00Z',destinationLegSubmittedUtc='2030-01-10T10:00:00Z',destinationAcceptedUtc='2030-01-10T10:01:00Z',destinationApplicableCutoffUtc='2030-01-10T12:00:00Z',destinationValuationUtc='2030-01-10T16:00:00Z',destinationConfirmedUtc='2030-01-11T08:00:00Z')
 return {'schema':'CORE_SWITCH_ROUTE_NAV224_DRAFT_V1','mode':'SYNTHETIC_OFFLINE_ONLY','routeKind':kind,'decisionUtc':'2030-01-08T08:01:00Z','origin':o,'destination':d,'originTerms':terms(o),'destinationTerms':terms(d),'pairProof':{'origin':o,'destination':d,'kind':kind,'scope':'EXACT_DIRECTED_PAIR_SYNTHETIC','checkedUtc':'2030-01-08T08:00:00Z','validUntilUtc':'2030-01-08T20:00:00Z','eligibilitySha':H,'sameManager':True,'allowsJointValuation':kind=='SWITCH'},'events':vals,'evidence':{k:H for k in vals},'labels':{'origin':'2030-01-08','destination':'2030-01-08' if kind=='SWITCH' else '2030-01-10'},'cashMadeAvailableToInvestor':False,'amounts':{'originGrossEUR':'1000','originFeesEUR':'2','withholdingEUR':'0','cashAvailableEUR':'998','destinationNetSubscriptionEUR':'994','destinationFeesEUR':'4','cashResidualEUR':'0'}}
def run(r,rs=None):return check_route(r,rs if rs is not None else [receipt(r['origin']),receipt(r['destination'])],TRUST)
def altered(r,key,v):
 r=copy.deepcopy(r);obj=r
 for k in key[:-1]:obj=obj[k]
 obj[key[-1]]=v;return r
class Tests(unittest.TestCase):
 def test_routes(self):
  s=run(base());o=run(base('ORDINARY'))
  self.assertEqual((s['signedValuationPointSeparationSeconds'],s['ordinaryFundsTransitSeconds'],s['administrativeConfirmationSecondsAfterLastValuation']),(3600,None,144000))
  self.assertEqual((o['signedValuationPointSeparationSeconds'],o['ordinaryFundsTransitSeconds']),(172800,147600))
  self.assertIsNone(s['outOfMarketSeconds']);self.assertIsNone(o['outOfMarketSeconds'])
  for r in (s,o):
   self.assertEqual(r['status'],'OFFLINE_CONSISTENCY_ONLY')
   for k in ['actualEligibilityProven','actualExecutionProven','taxApplicabilityProven','decisionAuthority']:self.assertIs(r[k],False)
 def test_same_label_not_same_timestamp(self):
  s=base();s['events']['destinationValuationUtc']='2030-01-08T15:00:00Z'
  self.assertEqual(run(s)['signedValuationPointSeparationSeconds'],-3600)
  s['events']['destinationValuationUtc']='2030-01-08T16:00:00Z'
  self.assertEqual(run(s)['signedValuationPointSeparationSeconds'],0)
  # Confirmation changes do not change valuation-point separation.
  s['events']['destinationConfirmedUtc']='2030-01-10T12:00:00Z'
  self.assertEqual(run(s)['signedValuationPointSeparationSeconds'],0)
 def test_prior_limitation(self):
  r=setup();r['events']['destinationRequestUtc']='2030-01-08T09:00:00Z'
  with self.assertRaisesRegex(ReceiptRejected,'EVENT_CHRONOLOGY'):old_check(r,[receipt(O),receipt(D)],TRUST)
  self.assertEqual(run(base('ORDINARY'))['routeKind'],'ORDINARY')
 def test_all_directed_pairs(self):
  for o in FUNDS:
   for d in FUNDS:
    if o==d:continue
    for kind in ('SWITCH','ORDINARY'):
     with self.subTest(o=o,d=d,kind=kind):
      r=base(kind,o,d);self.assertEqual(run(r)['routeKind'],kind)
      r['pairProof']['origin'],r['pairProof']['destination']=d,o
      with self.assertRaisesRegex(ReceiptRejected,'PAIR_SCOPE'):run(r)
 def test_reject_mutants(self):
  mutations=[
   (('mode',),'ACTUAL'),(('routeKind',),'GENERIC'),(('pairProof','scope'),'SAME_MANAGER'),(('pairProof','sameManager'),False),(('pairProof','allowsJointValuation'),False),(('pairProof','checkedUtc'),'2030-01-08T08:02:00Z'),(('pairProof','validUntilUtc'),'2030-01-08T08:00:00Z'),(('pairProof','eligibilitySha'),None),(('originTerms','checkedUtc'),'2030-01-08T08:02:00Z'),(('destinationTerms','isin'),O),(('cashMadeAvailableToInvestor',),True),(('labels','destination'),'2030-01-09'),(('events','jointRequestUtc'),'2030-01-08T07:00:00Z'),(('events','originForwardedUtc'),'2030-01-08T08:59:00Z'),(('events','switchAcceptedUtc'),'2030-01-09T09:03:00Z'),(('events','destinationApplicableCutoffUtc'),'2030-01-08T18:00:00Z'),(('events','destinationConfirmedUtc'),'2030-01-08T15:00:00Z'),(('events','destinationSettledUtc'),'2030-01-09T10:00:00Z'),(('amounts','cashAvailableEUR'),'999'),(('amounts','cashResidualEUR'),'1'),(('amounts','originFeesEUR'),None),(('amounts','withholdingEUR'),None)]
  for k,v in mutations:
   with self.subTest(k=k),self.assertRaises(ReceiptRejected):run(altered(base(),k,v))
  for k in COMMON+SWITCH:
   with self.subTest(k=k):
    for group in ('events','evidence'):
     with self.assertRaises(ReceiptRejected):run(altered(base(),(group,k),None))
  for k,v in [('fundsAtDestinationUtc','2030-01-08T15:00:00Z'),('destinationLegSubmittedUtc','2030-01-10T08:59:00Z'),('destinationAcceptedUtc','2030-01-10T09:59:00Z')]:
   with self.assertRaises(ReceiptRejected):run(altered(base('ORDINARY'),('events',k),v))
  with self.assertRaises(ReceiptRejected):run(base(),[receipt(O)])
  with self.assertRaises(ReceiptRejected):run(base(),[receipt(O),receipt(D,'2030-01-08T08:02:00Z')])
def report(p):
 p=Path(p);raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='ac36b7f25548227fd42257105cbde7c091819358b6e8393350edf91e13fab007'
 pairs=pair_matrix(json.loads(raw))
 assert len(pairs)==56 and len({(x['origin'],x['destination']) for x in pairs})==56
 assert all(x['routeEligibility']=='UNKNOWN' and x['switchValuationGap']=='UNKNOWN' for x in pairs)
 same=sum(x['sameIssuerCutoffSignature'] for x in pairs)
 assert same==18
 print(json.dumps({'scope':'OFFLINE_DOCUMENTARY_SWITCH_ROUTE_NOT_TRADE','pairs':pairs,'totalPairs':56,'sameIssuerCutoffSignature':same,'differentIssuerCutoffSignature':56-same,'actualSwitchEligibilityVerified':0,'actualOrdinaryEligibilityVerified':0,'syntheticOrdinary':run(base('ORDINARY')),'syntheticSwitch':run(base()),'decisionAuthority':False},indent=2,sort_keys=True))
if __name__=='__main__':
 if len(sys.argv)==2 and sys.argv[1].endswith('.json'):report(sys.argv[1])
 else:unittest.main()
