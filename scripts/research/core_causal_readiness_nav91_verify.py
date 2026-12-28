"""NAV91 offline necessary-condition checks. No captures, orders or outcomes."""
from datetime import datetime, date
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo
import copy
import json
import re
import unittest

ROOT=Path(__file__).resolve().parents[2]
MATRIX=json.loads((Path(__file__).with_name('core_causal_readiness_nav91.json')).read_text())
FUNDS={f['isin']:f for f in MATRIX['funds']}

def utc(s):
    if not isinstance(s,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z',s):
        raise ValueError('UTC timestamp required, no date-only assumption')
    return datetime.fromisoformat(s.replace('Z','+00:00'))

def check_temporal_necessary(record, decision):
    """Pure synthetic validation. A valid row is NOT authenticated/PIT certified."""
    try:
        if record['isin'] not in FUNDS or record['classCurrency']!='EUR_ACC':
            return False
        if not record['sourceId'] or not re.fullmatch(r'[0-9a-f]{64}',record['rawSha256']):
            return False
        if not isinstance(record['vl'],str) or not re.fullmatch(r'[0-9]+(?:\.[0-9]+)?',record['vl']):
            return False
        if Decimal(record['vl'])<=0:
            return False
        label=date.fromisoformat(record['label'])
        observed=utc(record['firstSeenUtc'])
        completed=utc(record['captureCompleteUtc'])
        cut=utc(decision)
        if not observed<=completed<=cut:
            return False
        if label>observed.astimezone(ZoneInfo(record['labelZone'])).date():
            return False
        for key in ('publicationUtc','valuationPointUtc'):
            if record.get(key) is not None and utc(record[key])>observed:
                return False
        return True
    except (ValueError,TypeError,KeyError,ArithmeticError):
        return False

class Tests(unittest.TestCase):
    def test_inventory(self):
        src=(ROOT/'src/investment/research/coreIssuerCalendar2027.ts').read_text()
        expected=dict(re.findall(r'"(IE[A-Z0-9]+)":\{tMinusOne:(true|false)', src))
        self.assertEqual(len(MATRIX['funds']),8)
        self.assertEqual(set(expected),set(FUNDS))
        self.assertEqual(sum(f['brokerPublicEvidence']=='PUBLIC_PRODUCT_LISTING' for f in FUNDS.values()),3)
        self.assertEqual(sum(f['brokerPublicEvidence']=='OFFICIAL_BLOG_MENTION' for f in FUNDS.values()),1)
        self.assertEqual(sum(f['brokerPublicEvidence']=='HISTORICAL_PORTFOLIO_MENTION' for f in FUNDS.values()),1)
        self.assertEqual(sum(f['brokerPublicEvidence']=='NOT_FOUND_IN_LIMITED_REVIEW' for f in FUNDS.values()),3)
        for k,f in FUNDS.items():
            self.assertEqual(f['issuerInstruction'],'T_MINUS_1' if expected[k]=='true' else 'T')
            self.assertEqual(f['historicalLabelCoverage'],'NAV82_EXACT')
            for field in ('firstSeenTimestampEvidence','issuerPublicationTimestampEvidence','valuationPointEvidence','brokerSubscriptionCutoff','brokerRedemptionCutoff','accountEligibilityEvidence','transferEligibilityEvidence','actualAcceptanceEvidence','actualSettlementEvidence','recurringCapturePermissionEvidence'):
                self.assertIsNone(f[field])
        for k in ('activation','decisionAuthority','brokerLiveAccountAccess','rawDataPublished'):
            self.assertFalse(MATRIX[k])
        self.assertEqual(MATRIX['prospectiveObservationCount'],0)
        self.assertEqual(MATRIX['historicalSampleState'],'CONSUMED')

    def test_synthetic_timing(self):
        row=dict(isin='IE00B03HD191',classCurrency='EUR_ACC',sourceId='SYNTHETIC_ISSUER',rawSha256='1'*64,vl='123.4567',label='2027-01-05',labelZone='Europe/Madrid',firstSeenUtc='2027-01-06T08:00:00Z',captureCompleteUtc='2027-01-06T08:00:01Z')
        cut='2027-01-06T08:00:01Z'
        self.assertTrue(check_temporal_necessary(row,cut))
        for field,value in [
            ('isin','WRONG'),('classCurrency','USD'),('sourceId',''),('rawSha256','no'),
            ('vl','0'),('vl','-1'),('vl',123),('vl','NaN'),('vl','1e9'),
            ('label','2027-01-07'),('label','2027-02-30'),('firstSeenUtc','2027-01-06'),
            ('firstSeenUtc','2027-01-06T08:00:02Z'),
            ('captureCompleteUtc','2027-01-06T08:00:02Z'),
            ('captureCompleteUtc','2027-01-06T07:59:59Z'),
            ('publicationUtc','2027-01-06T08:00:01Z'),
            ('valuationPointUtc','2027-01-06T08:00:01Z'),
        ]:
            with self.subTest(field=field,value=value):
                self.assertFalse(check_temporal_necessary({**row,field:value},cut))
        self.assertFalse(check_temporal_necessary(row,'2027-01-06T08:00:00Z'))
        self.assertFalse(check_temporal_necessary(row,'2027-01-06'))
        self.assertTrue(check_temporal_necessary({**row,'publicationUtc':'2027-01-06T07:59:59Z'},cut))
        self.assertTrue(check_temporal_necessary({**row,'publicationUtc':None},cut))
        late={**row,'firstSeenUtc':'2027-01-07T08:00:00Z','captureCompleteUtc':'2027-01-07T08:00:01Z','rawSha256':'2'*64,'vl':'124.5678'}
        self.assertFalse(check_temporal_necessary(late,cut))
        self.assertTrue(check_temporal_necessary(late,'2027-01-07T08:00:01Z'))
        self.assertTrue(check_temporal_necessary(row,cut))
        # Local calendar boundary at 23:30 UTC in Madrid (next calendar day).
        self.assertTrue(check_temporal_necessary({**row,'label':'2027-01-06','firstSeenUtc':'2027-01-05T23:30:00Z','captureCompleteUtc':'2027-01-05T23:30:01Z'},'2027-01-05T23:30:01Z'))

if __name__=='__main__':
    unittest.main(verbosity=2)
