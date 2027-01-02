import copy,unittest
from fractions import Fraction as F
from core_transfer_statement_nav225 import fixture,statement,bounds,product,displayed
class Tests(unittest.TestCase):
 def setUp(self):self.r=fixture(F(10000),F('20.123456'),F('200.654321'),2,3,F(0))
 def reject(self,key,val):
  r=copy.deepcopy(self.r);r[key]=val
  with self.assertRaises((ValueError,TypeError)):statement(r)
 def test_unknown_or_provisional(self):
  for key,val in [('scope','ACTUAL'),('status','PROVISIONAL'),('status','UNCONFIRMED'),('roundingMode','UNKNOWN'),('origin','UNKNOWN'),('destination',self.r['origin']),('documentedFeesEUR',None),('documentedWithholdingEUR',None),('documentedResidualEUR',None),('originNAV',-1),('destinationNAV','NaN'),('originUnits','-2'),('destinationUnits',None)]:
   with self.subTest(key=key,val=val): self.reject(key,val)
 def test_labels_not_timestamps(self):
  a=statement(self.r);r=copy.deepcopy(self.r);r['destinationDates']['confirmationLabel']='2030-01-21';r['destinationDates']['settlementLabel']='2030-01-22'
  self.assertEqual(statement(r),a)
  r['destinationDates']['navLabel']='2030-01-10'
  self.assertEqual(statement(r)['signedNAVLabelDifferenceDays'],2)
  self.assertIsNone(statement(r)['valuationPointSeparationSeconds']);self.assertIsNone(statement(r)['outOfMarketSeconds'])
  r['destinationDates']['navLabel']='2030-01-01T00:00:00Z'
  with self.assertRaises(ValueError):statement(r)
 def test_exact_signed(self):
  r=copy.deepcopy(self.r);r.update(roundingMode='EXACT',originUnits='100',originNAV='10',destinationUnits='50.01',destinationNAV='20')
  self.assertEqual(statement(r)['interval'],(F('-0.2'),F('-0.2')));self.assertEqual(statement(r)['sign'],'NEGATIVE')
 def test_boundary(self):
  self.assertEqual(bounds('0.00','NEAREST_DOCUMENTED'),(F(0),F('0.005')))
  self.assertEqual(displayed(F('1.005'),2),'1.01')
  self.assertEqual(product('1.00','1.00','NEAREST_DOCUMENTED'),(F('.995')**2,F('1.005')**2))
if __name__=='__main__':unittest.main()
