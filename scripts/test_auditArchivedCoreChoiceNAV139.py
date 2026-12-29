import copy, unittest
from decimal import Decimal as D
from auditArchivedCoreChoiceNAV139 import audit,ESG,GLOBAL

def fixture():
    tx=[dict(id='first',assetId=ESG,action='BUY',executionDate='2021-01-04',signalDate='2021-01-01',unitsDelta=D(10),executionPriceEur=D(100),notionalEur=D(1000),feeEur=0,estimatedTaxEur=0,reason='[CORE_ARCHITECTURE_V1:CORE_TOP_UP] DYNAMIC_CORE_SELECTOR_V1'),
        dict(id='add',assetId=ESG,action='ADD',executionDate='2021-01-06',signalDate='2021-01-05',unitsDelta=D(5),executionPriceEur=D(110),notionalEur=D(550),feeEur=0,estimatedTaxEur=0)]
    return dict(initialCapitalEur=2000,initialPortfolioSource='ZERO',executions=tx,
       signals=[dict(id='first',assetId=ESG,signalDate='2021-01-01',action='BUY',executed=True,notionalEur=1000,reason='CORE_TOP_UP')],
       path=[dict(date=d,assetValuesEur={ESG:v}) for d,v in [('2021-01-04',1000),('2021-01-05',1200),('2021-01-06',1650),('2021-01-07',1500)]],
       summary=dict(structuralCoreBenchmark=dict(available=True,assetId=GLOBAL,startDate='2021-01-04',endDate='2021-01-07',finalEur=2200,maxDrawdownPct=5),exactHoldFinalEur=2050,engineFinalEur=2000))

class Test(unittest.TestCase):
    def invalid(self,change,code):
        s=fixture();change(s)
        with self.assertRaisesRegex(ValueError,code):audit(s)
    def test_exact_dilution(self):
        r=audit(fixture());self.assertEqual(r['esgImpliedFinalEur'],D(2000));self.assertAlmostEqual(r['esgImpliedMaxDrawdownPct'],D(100)/6);self.assertEqual(r['marks'],4)
        self.assertEqual(r['esgMinusGlobalEur']+r['cohortMinusEsgEur']+r['motorMinusCohortEur'],D(-200))
    def test_missing_mark(self):self.invalid(lambda s:s['path'][1]['assetValuesEur'].clear(),'MISSING_HELD_MARK')
    def test_sell(self):self.invalid(lambda s:s['executions'][1].update(action='SELL'),'NOT_CONTINUOUS')
    def test_fee(self):self.invalid(lambda s:s['executions'][1].update(feeEur=1),'NOT_CONTINUOUS')
    def test_fill(self):self.invalid(lambda s:s['executions'][1].update(notionalEur=551),'FILL_IDENTITY')
    def test_date(self):self.invalid(lambda s:s['summary']['structuralCoreBenchmark'].update(startDate='2021-01-05'),'DATE_MISMATCH')
    def test_duplicate_mark(self):self.invalid(lambda s:s['path'].append(copy.deepcopy(s['path'][-1])),'MARK_ORDER')
    def test_mismatch_initial(self):self.invalid(lambda s:s['path'][0]['assetValuesEur'].update({ESG:999}),'INITIAL_MARK')
    def test_missing_signal(self):self.invalid(lambda s:s['signals'].clear(),'SIGNAL_LINK')
    def test_external(self):self.invalid(lambda s:s.update(externalCashFlows=[{}]),'EXTERNAL_FLOWS')
    def test_no_reason(self):self.invalid(lambda s:s['executions'][0].update(reason='not recorded'),'CORE_TOP_UP')
if __name__=='__main__':unittest.main()
