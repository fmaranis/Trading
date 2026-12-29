"""All NAV122 data generated locally. No live sources or financial outcomes."""
from core_capture_receipt_nav122 import *
import copy
import unittest
import tempfile
import subprocess
import sys
from itertools import product

ISIN='IE00B03HD191'
SOURCE='SYNTHETIC_ISSUER'
TRUST={SOURCE:{'isins':frozenset(FUNDS),'labelZone':'Europe/Madrid','format':RAW_FORMAT}}
def sealed(row):
    row['receiptSha256']=digest_receipt(row)
    return row

def make(isin=ISIN,vl='123.4500',label='2027-01-05',first='2027-01-06T08:00:00Z',
         completed='2027-01-06T08:00:01Z',prev=None,publication=None,valuation=None,source=SOURCE,zone='Europe/Madrid'):
    raw=dict(format=RAW_FORMAT,sourceId=source,isin=isin,classCurrency='EUR_ACC',label=label,labelZone=zone,
             vl=vl,publicationUtc=publication,valuationPointUtc=valuation)
    payload=canonical(raw)
    return sealed({**{k:v for k,v in raw.items() if k!='format'},'schema':SCHEMA,'rawBase64':base64.b64encode(payload).decode(),
                  'rawSha256':sha(payload),'firstSeenUtc':first,'captureCompleteUtc':completed,
                  'version':1 if prev is None else prev['version']+1,
                  'previousReceiptSha256':None if prev is None else prev['receiptSha256']})

def raw_edit(row,raw):
    row=copy.deepcopy(row)
    row['rawBase64']=base64.b64encode(raw).decode()
    row['rawSha256']=sha(raw)
    return sealed(row)

class Tests(unittest.TestCase):
    def setUp(self):
        self.row=make()
        self.cut='2027-01-06T08:00:01Z'
    def verify(self, rows,cut=None,policy=TRUST):
        return verify_as_of(rows,cut or self.cut,policy)
    def reject(self,rows,reason,cut=None,policy=TRUST):
        with self.assertRaisesRegex(ReceiptRejected,reason):
            self.verify(rows,cut,policy)
    def test_exact_record(self):
        out=self.verify([self.row])
        self.assertEqual(out['selected'][0]['vl'],'123.4500')
        self.assertEqual(out['eligibleLabels'],1)
        self.assertEqual(out['status'],'OFFLINE_CONSISTENCY_ONLY')
        for k in ('originAuthenticated','clockVerified','historicalAvailabilityProven','completenessProven','decisionAuthority'):
            self.assertIs(out[k],False)
        self.assertEqual(self.verify([self.row],'2027-01-06T08:00:00Z')['selected'],[])
        self.assertEqual(self.verify([self.row],'2027-01-06T07:59:59Z')['selected'],[])
    def test_bad_identity_and_shape(self):
        for k,v,reason in [('sourceId','other','SOURCE_NOT_AUTHORIZED'),('isin','WRONG','ISIN_NOT_AUTHORIZED'),
              ('classCurrency','USD','CLASS_CURRENCY'),('labelZone','UTC','ZONE_NOT_AUTHORIZED'),
              ('version',True,'VERSION'),('version',2,'VERSION_PREDECESSOR'),('vl',123,'VL_DECIMAL'),
              ('vl','0','VL_DECIMAL'),('vl','NaN','VL_DECIMAL'),('vl','1e2','VL_DECIMAL'),
              ('label','20270105','LABEL_FORMAT'),('label','2027-02-30','LABEL_DATE'),
              ('rawSha256','bad','RAW_DIGEST_FORMAT'),('receiptSha256','bad','RECEIPT_DIGEST_FORMAT')]:
            with self.subTest(k=k,v=v):
                x={**self.row,k:v}
                if k!='receiptSha256':sealed(x)
                self.reject([x],reason)
        self.reject([{**self.row,'extra':'data'}],'RECEIPT_FIELDS')
        self.reject([self.row],'SOURCE_NOT_AUTHORIZED',policy={})
        self.reject([self.row],'ISIN_NOT_AUTHORIZED',policy={SOURCE:{**TRUST[SOURCE],'isins':[]}})
        self.reject([self.row],'ADAPTER_NOT_AUTHORIZED',policy={SOURCE:{**TRUST[SOURCE],'format':'other'}})
        self.reject([self.row],'TRUST_POLICY_ENTRY',policy={SOURCE:None})
        self.reject([self.row],'TRUST_POLICY_ENTRY',policy={SOURCE:{'isins':[[]],'labelZone':'Europe/Madrid','format':RAW_FORMAT}})
        bad=make(zone='Bad/Zone')
        self.reject([bad],'INVALID_ZONE',policy={SOURCE:{**TRUST[SOURCE],'labelZone':'Bad/Zone'}})
    def test_byte_binding(self):
        self.reject([{**self.row,'rawBase64':'!!!!'}],'RAW_BASE64')
        self.reject([sealed({**self.row,'rawSha256':'f'*64})],'RAW_DIGEST_MISMATCH')
        self.reject([{**self.row,'receiptSha256':'f'*64}],'RECEIPT_DIGEST_MISMATCH')
        for key,val in [('isin','IE0032126645'),('vl','123.45'),('label','2027-01-04'),('publicationUtc','2027-01-06T07:59:00Z')]:
            with self.subTest(key=key):
                self.reject([sealed({**self.row,key:val})],'RAW_FIELD_MISMATCH:'+key)
        raw=base64.b64decode(self.row['rawBase64'])
        self.reject([raw_edit(self.row,b'{"format":"x","format":"y"}')],'DUPLICATE_RAW_KEY')
        self.reject([raw_edit(self.row,b'{"v":NaN}')],'INVALID_RAW_JSON_CONSTANT')
        self.reject([raw_edit(self.row,b'\xff')],'INVALID_RAW_JSON')
        self.reject([raw_edit(self.row,b'{}')],'RAW_FIELDS')
        self.reject([raw_edit(self.row,raw[:-1]+b',"extra":1}')],'RAW_FIELDS')
        self.reject([raw_edit(self.row,b'x'*(MAX_RAW+1))],'RAW_SIZE')
    def test_time_and_local_day(self):
        for row,reason in [
            (make(first='2027-01-06'),'FIRST_SEEN_UTC'),
            (make(completed='2027-01-06T07:59:59Z'),'CAPTURE_BEFORE_OBSERVATION'),
            (make(completed='2027-01-06'),'CAPTURE_COMPLETE_UTC'),
            (make(label='2027-01-07'),'LABEL_AFTER_OBSERVATION'),
            (make(publication='2027-01-06T08:00:01Z'),'PROVIDER_TIME_AFTER_OBSERVATION'),
            (make(valuation='2027-01-06T08:00:01Z'),'PROVIDER_TIME_AFTER_OBSERVATION'),
            (make(publication='2027-01-05'),'PROVIDER_UTC')]:
            self.reject([row],reason)
        self.reject([self.row],'DECISION_UTC',cut='2027-01-06')
        row=make(label='2027-01-06',first='2027-01-05T23:30:00Z',completed='2027-01-05T23:30:01Z')
        self.assertEqual(self.verify([row],row['captureCompleteUtc'])['eligibleLabels'],1)
        summer=make(label='2027-07-02',first='2027-07-01T22:30:00Z',completed='2027-07-01T22:30:01Z')
        self.assertEqual(self.verify([summer],summer['captureCompleteUtc'])['eligibleLabels'],1)
    def test_versions(self):
        late=make(vl='124.0000',first='2027-01-07T08:00:00Z',completed='2027-01-07T08:00:01Z',prev=self.row)
        self.assertEqual(self.verify([self.row,late])['selected'][0]['vl'],'123.4500')
        self.assertEqual(self.verify([self.row,late],late['firstSeenUtc'])['selected'][0]['version'],1)
        self.assertEqual(self.verify([self.row,late],late['captureCompleteUtc'])['selected'][0]['version'],2)
        self.reject([late],'MISSING_FIRST_VERSION')
        self.reject([self.row,self.row],'DUPLICATE_RECEIPT')
        self.reject([late,self.row],'MISSING_FIRST_VERSION')
        self.reject([self.row,sealed({**late,'previousReceiptSha256':'b'*64})],'BROKEN_REVISION_CHAIN')
        self.reject([self.row,sealed({**late,'version':3})],'BROKEN_REVISION_CHAIN')
        early=make(vl='124',first='2027-01-06T07:00:00Z',completed='2027-01-06T08:00:02Z',prev=self.row)
        self.reject([self.row,early],'REVISION_CHRONOLOGY')
        same=make(first=late['firstSeenUtc'],completed=late['captureCompleteUtc'],prev=self.row)
        self.reject([self.row,same],'DUPLICATE_RAW_REVISION')
        changed=raw_edit(same,base64.b64decode(same['rawBase64'])+b' ')
        self.reject([self.row,changed],'NO_SEMANTIC_REVISION')
        # Keep a version per exact source/class/label, not a global latest value.
        other=make(isin='IE0032126645')
        self.assertEqual(self.verify([self.row,other,late])['eligibleLabels'],2)
        self.reject([self.row,other,sealed({**late,'previousReceiptSha256':other['receiptSha256']})],'BROKEN_REVISION_CHAIN')
    def test_cli_no_mutation(self):
        with tempfile.TemporaryDirectory() as d:
            top=Path(d);r=top/'receipts.json';p=top/'policy.json'
            r.write_bytes(canonical([self.row]));p.write_bytes(canonical({SOURCE:{**TRUST[SOURCE],'isins':list(FUNDS)}}))
            snapshot=r.read_bytes(),p.read_bytes()
            args=[sys.executable,str(Path(__file__).with_name('core_capture_receipt_nav122.py')),'--receipts',str(r),'--policy',str(p),'--decision-utc',self.cut]
            ok=subprocess.run(args,capture_output=True,check=True)
            self.assertEqual(json.loads(ok.stdout),self.verify([self.row]))
            self.assertEqual(snapshot,(r.read_bytes(),p.read_bytes()))
            p.write_text('{}')
            bad=subprocess.run(args,capture_output=True)
            self.assertEqual(bad.returncode,2)
            self.assertEqual(json.loads(bad.stderr)['reason'],'SOURCE_NOT_AUTHORIZED')
            r.write_text('[{"a":1,"a":2}]')
            self.assertEqual(json.loads(subprocess.run(args,capture_output=True).stderr)['reason'],'DUPLICATE_RAW_KEY')
    def test_exhaustive_as_of(self):
        checks=0
        for isin, day, offset, decision in product(FUNDS,range(1,6),range(1,5),range(0,8)):
            label=f'2027-01-{day:02d}'
            first=f'2027-01-{day+1:02d}T08:00:00Z'
            completed=f'2027-01-{day+1:02d}T08:00:01Z'
            a=make(isin=isin,label=label,first=first,completed=completed)
            b=make(isin=isin,label=label,vl='150.00',first=f'2027-01-{day+1+offset:02d}T08:00:00Z',
                   completed=f'2027-01-{day+1+offset:02d}T08:00:01Z',prev=a)
            cut=f'2027-01-{day+decision:02d}T08:00:01Z'
            expected=0 if decision<1 else (1 if decision<1+offset else 2)
            result=self.verify([a,b],cut)['selected']
            self.assertEqual(result[0]['version'] if result else 0,expected)
            checks+=1
        self.assertEqual(checks,1280)
        print(f'NAV122 {checks} independent synthetic as-of combinations PASS')

if __name__=='__main__':
    unittest.main(verbosity=2)
