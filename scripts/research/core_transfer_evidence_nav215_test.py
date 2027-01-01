"""Synthetic fixture only; does not open a window or authorize capture."""
import unittest,copy
from core_capture_receipt_nav122_test import make,TRUST
from core_capture_receipt_nav122 import ReceiptRejected
from core_transfer_evidence_nav215 import check_route,EVENTS,AMOUNTS,TERMS

O='IE00B03HD191'; D='IE0032126645'; H='a'*64
def receipt(isin,completed='2030-01-08T08:00:01Z'):
 return make(isin=isin,label='2030-01-07',first='2030-01-08T08:00:00Z',completed=completed)
def terms(isin):
 return {'isin':isin,'eligibilitySha':H,'capturePermissionSha':H,'cutoffPolicySha':H,'costPolicySha':H,'taxPolicySha':H,'checkedUtc':'2030-01-08T08:00:00Z','zone':'Europe/Madrid'}
def setup():
 vals=['2030-01-08T09:00:00Z','2030-01-08T12:00:00Z','2030-01-08T09:01:00Z','2030-01-08T16:00:00Z','2030-01-10T09:00:00Z','2030-01-10T10:00:00Z','2030-01-10T12:00:00Z','2030-01-10T10:01:00Z','2030-01-10T16:00:00Z','2030-01-12T10:00:00Z']
 return {'schema':'CORE_TRANSFER_EVIDENCE_NAV215_DRAFT_V1','mode':'SYNTHETIC_OFFLINE_ONLY','decisionUtc':'2030-01-08T08:01:00Z','origin':O,'destination':D,'originTerms':terms(O),'destinationTerms':terms(D),'events':dict(zip(EVENTS,vals)),'labels':{'origin':'2030-01-08','destination':'2030-01-10'},'evidence':{k:H for k in EVENTS},'amounts':dict(zip(('originGrossEUR','originFeesEUR','withholdingEUR','cashAvailableEUR','destinationNetSubscriptionEUR','destinationFeesEUR','cashResidualEUR'),('1000','2','3','995','990','4','1')))}
class Tests(unittest.TestCase):
 def setUp(self):self.r=setup();self.rs=[receipt(O),receipt(D)]
 def runr(self,r=None,rs=None):return check_route(self.r if r is None else r,self.rs if rs is None else rs,TRUST)
 def bad(self,r,reason,rs=None):
  with self.assertRaisesRegex(ReceiptRejected,reason):self.runr(r,rs)
 def edit(self,group,key,val):
  r=copy.deepcopy(self.r);r[group][key]=val;return r
 def test_valid(self):
  out=self.runr()
  self.assertEqual(out['status'],'OFFLINE_CONSISTENCY_ONLY')
  self.assertEqual((out['outOfExposureSeconds'],out['notYetAvailableCashSeconds'],out['availableWaitingSeconds']),(172800,147600,25200))
  self.assertEqual(out['cashResidualEUR'],'1')
  self.assertEqual(out['asOfReceiptCount'],2)
  for k,v in out.items():
   if k.endswith('Proven') or k in ('originAuthenticated','clockVerified','decisionAuthority'):self.assertIs(v,False)
 def test_no_assumption(self):
  for key in AMOUNTS:
   self.bad(self.edit('amounts',key,None),'MONEY_REQUIRED')
  for key in EVENTS:
   self.bad(self.edit('events',key,None),'EVENT_UTC_REQUIRED')
   self.bad(self.edit('evidence',key,None),'EVIDENCE_DIGEST')
  for leg in ('originTerms','destinationTerms'):
   for key in TERMS-{'isin','checkedUtc','zone'}:
    self.bad(self.edit(leg,key,None),'EVIDENCE_DIGEST')
  self.bad(self.edit('originTerms','checkedUtc','2030-01-08T08:02:00Z'),'LATE_TERMS')
  self.bad(self.edit('destinationTerms','isin',O),'TERMS_SCOPE')
  self.bad(self.edit('originTerms','zone','Bad/Zone'),'ZONE_REQUIRED')
  self.bad(self.edit('labels','origin','2030-01-09'),'VALUATION_LOCAL_LABEL')
  self.bad({**self.r,'mode':'ACTUAL'},'RESEARCH_ONLY')
  self.bad({**self.r,'destination':O},'EXACT_DISTINCT_ISINS')
  self.bad({**self.r,'unexpected':1},'ROUTE_FIELDS')
 def test_asof(self):
  self.bad(self.r,'NO_ASOF_EVIDENCE_BOTH_LEGS',[receipt(O)])
  self.bad(self.r,'NO_ASOF_EVIDENCE_BOTH_LEGS',[receipt(O),receipt(D,'2030-01-08T08:02:00Z')])
 def test_money(self):
  for k in AMOUNTS:
   self.bad(self.edit('amounts',k,'-1'),'MONEY_REQUIRED')
   self.bad(self.edit('amounts',k,1),'MONEY_REQUIRED')
  self.bad(self.edit('amounts','cashAvailableEUR','996'),'PROCEEDS_RECONCILIATION')
  self.bad(self.edit('amounts','cashResidualEUR','2'),'DESTINATION_CASH_RECONCILIATION')
  r=copy.deepcopy(self.r);r['amounts']=dict(originGrossEUR='1000',originFeesEUR='0',withholdingEUR='0',cashAvailableEUR='1000',destinationNetSubscriptionEUR='1000',destinationFeesEUR='0',cashResidualEUR='0')
  self.assertEqual(self.runr(r)['cashResidualEUR'],'0') # explicit documented zero, not unknown
 def test_chronology(self):
  for k,v in [('originRequestUtc','2030-01-08T07:00:00Z'),('originAcceptedUtc','2030-01-08T08:30:00Z'),('originValuationUtc','2030-01-11T12:00:00Z'),('cashAvailableUtc','2030-01-10T11:00:00Z'),('destinationAcceptedUtc','2030-01-10T09:30:00Z'),('destinationValuationUtc','2030-01-10T09:30:00Z'),('destinationSettledUtc','2030-01-10T15:00:00Z')]:
   self.bad(self.edit('events',k,v),'EVENT_CHRONOLOGY')
  self.bad(self.edit('events','originApplicableCutoffUtc','2030-01-08T08:59:59Z'),'APPLICABLE_CUTOFF')
  self.bad(self.edit('events','destinationApplicableCutoffUtc','2030-01-10T16:00:01Z'),'APPLICABLE_CUTOFF')
 def test_deterministic(self):self.assertEqual(self.runr(),self.runr())
if __name__=='__main__':unittest.main()
