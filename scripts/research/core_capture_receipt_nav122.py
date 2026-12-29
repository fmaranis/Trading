"""Offline byte/chronology receipt verifier; NOT origin authentication or PIT proof.

Only accepts an explicit, caller-trusted source/ISIN/zone/adapter policy. The
shipped fixtures are synthetic, and there is no production allowlist, collector,
network request, account access or decision authority. A hash binds bytes, not
a clock, source, permission or past availability.
"""
from __future__ import annotations

import argparse
import base64
import sys
import binascii
import hashlib
import json
import re
from datetime import date
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from core_causal_readiness_nav91_verify import FUNDS, utc

SCHEMA = 'CORE_CAPTURE_RECEIPT_NAV122_DRAFT_V1'
RAW_FORMAT = 'LOCAL_EXACT_VL_JSON_V1'
MAX_RAW = 65536
MAX_RECEIPTS = 512
RAW_KEYS = frozenset(('format','sourceId','isin','classCurrency','label','labelZone','vl','publicationUtc','valuationPointUtc'))
RECEIPT_KEYS = frozenset(('schema','rawSha256','rawBase64','sourceId','isin','classCurrency','label','labelZone','vl',
                         'publicationUtc','valuationPointUtc','firstSeenUtc','captureCompleteUtc','version','previousReceiptSha256','receiptSha256'))

class ReceiptRejected(ValueError):
    """Stable failure reason, no raw bytes/credentials in diagnostics."""

def require(condition, reason):
    if not condition:
        raise ReceiptRejected(reason)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')

def digest_receipt(row):
    return sha(canonical({k:v for k,v in row.items() if k != 'receiptSha256'}))

def distinct_pairs(pairs):
    result = {}
    for key,value in pairs:
        require(key not in result, 'DUPLICATE_RAW_KEY')
        result[key] = value
    return result

def reject_constant(_):
    raise ReceiptRejected('INVALID_RAW_JSON_CONSTANT')

def strict_date(value):
    require(isinstance(value,str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}',value), 'LABEL_FORMAT')
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ReceiptRejected('LABEL_DATE') from exc

def exact_time(value, reason):
    try:
        return utc(value)
    except (ValueError,TypeError,OverflowError) as exc:
        raise ReceiptRejected(reason) from exc

def inspect_receipt(row, trusted_sources):
    require(isinstance(row,dict) and set(row)==RECEIPT_KEYS, 'RECEIPT_FIELDS')
    require(row['schema']==SCHEMA, 'SCHEMA')
    require(isinstance(row['sourceId'],str) and row['sourceId'] in trusted_sources, 'SOURCE_NOT_AUTHORIZED')
    policy=trusted_sources[row['sourceId']]
    require(isinstance(policy,dict) and set(policy)=={'isins','labelZone','format'} and
            isinstance(policy['isins'],(list,tuple,set,frozenset)) and
            all(isinstance(v,str) and v in FUNDS for v in policy['isins']) and
            isinstance(policy['labelZone'],str) and isinstance(policy['format'],str),'TRUST_POLICY_ENTRY')
    require(isinstance(row['isin'],str) and row['isin'] in FUNDS and row['isin'] in policy['isins'], 'ISIN_NOT_AUTHORIZED')
    require(row['classCurrency']=='EUR_ACC', 'CLASS_CURRENCY')
    require(isinstance(row['labelZone'],str) and row['labelZone']==policy['labelZone'], 'ZONE_NOT_AUTHORIZED')
    try:
        zone=ZoneInfo(row['labelZone'])
    except (ValueError,ZoneInfoNotFoundError,TypeError) as exc:
        raise ReceiptRejected('INVALID_ZONE') from exc
    label=strict_date(row['label'])
    require(isinstance(row['vl'],str) and re.fullmatch(r'[0-9]{1,16}(?:\.[0-9]{1,16})?',row['vl']) and Decimal(row['vl'])>0,'VL_DECIMAL')
    require(type(row['version']) is int and 1<=row['version']<=MAX_RECEIPTS,'VERSION')
    predecessor=row['previousReceiptSha256']
    require(predecessor is None or isinstance(predecessor,str) and re.fullmatch(r'[0-9a-f]{64}',predecessor),'PREDECESSOR_DIGEST')
    require((row['version']==1)==(predecessor is None),'VERSION_PREDECESSOR')
    require(isinstance(row['rawSha256'],str) and re.fullmatch(r'[0-9a-f]{64}',row['rawSha256']),'RAW_DIGEST_FORMAT')
    require(isinstance(row['receiptSha256'],str) and re.fullmatch(r'[0-9a-f]{64}',row['receiptSha256']),'RECEIPT_DIGEST_FORMAT')
    require(isinstance(row['rawBase64'],str) and len(row['rawBase64'])<=4*((MAX_RAW+2)//3),'RAW_SIZE')
    try:
        raw=base64.b64decode(row['rawBase64'],validate=True)
    except (binascii.Error,ValueError) as exc:
        raise ReceiptRejected('RAW_BASE64') from exc
    require(0<len(raw)<=MAX_RAW and base64.b64encode(raw).decode('ascii')==row['rawBase64'],'RAW_SIZE_OR_CANONICAL_BASE64')
    require(sha(raw)==row['rawSha256'],'RAW_DIGEST_MISMATCH')
    require(policy['format']==RAW_FORMAT,'ADAPTER_NOT_AUTHORIZED')
    try:
        decoded=json.loads(raw.decode('utf-8'),object_pairs_hook=distinct_pairs,parse_constant=reject_constant)
    except ReceiptRejected:
        raise
    except (UnicodeError,ValueError,RecursionError) as exc:
        raise ReceiptRejected('INVALID_RAW_JSON') from exc
    require(isinstance(decoded,dict) and set(decoded)==RAW_KEYS and decoded['format']==RAW_FORMAT,'RAW_FIELDS')
    for key in RAW_KEYS-{'format'}:
        require(type(decoded[key]) is type(row[key]) and decoded[key]==row[key],'RAW_FIELD_MISMATCH:'+key)
    observed=exact_time(row['firstSeenUtc'],'FIRST_SEEN_UTC')
    completed=exact_time(row['captureCompleteUtc'],'CAPTURE_COMPLETE_UTC')
    require(observed<=completed,'CAPTURE_BEFORE_OBSERVATION')
    try:
        require(label<=observed.astimezone(zone).date(),'LABEL_AFTER_OBSERVATION')
    except (OverflowError,ValueError) as exc:
        if isinstance(exc,ReceiptRejected): raise
        raise ReceiptRejected('LOCAL_DATE_RANGE') from exc
    for key in ('publicationUtc','valuationPointUtc'):
        if row[key] is not None:
            require(exact_time(row[key],'PROVIDER_UTC:'+key)<=observed,'PROVIDER_TIME_AFTER_OBSERVATION:'+key)
    require(digest_receipt(row)==row['receiptSha256'],'RECEIPT_DIGEST_MISMATCH')
    return observed,completed

def verify_as_of(receipts, decision_utc, trusted_sources):
    """Validate all supplied receipt chains then as-of select revisions.

    Policy is caller supplied independently of receipts, deliberately not
    derived from the payload. Receipt omission or a fabricated self-rehashed
    history cannot be disproved offline; no proof of completeness is returned.
    """
    require(isinstance(receipts,list) and 0<len(receipts)<=MAX_RECEIPTS,'RECEIPT_COUNT')
    require(isinstance(trusted_sources,dict),'TRUST_POLICY')
    cut=exact_time(decision_utc,'DECISION_UTC')
    last={}
    eligible={}
    digests=set()
    for row in receipts:
        observed,completed=inspect_receipt(row,trusted_sources)
        key=(row['sourceId'],row['isin'],row['label'])
        require(row['receiptSha256'] not in digests,'DUPLICATE_RECEIPT')
        digests.add(row['receiptSha256'])
        prev=last.get(key)
        if prev is None:
            require(row['version']==1,'MISSING_FIRST_VERSION')
        else:
            old,old_observed,old_completed=prev
            require(row['version']==old['version']+1 and row['previousReceiptSha256']==old['receiptSha256'],'BROKEN_REVISION_CHAIN')
            require(observed>old_observed and observed>=old_completed and completed>old_completed,'REVISION_CHRONOLOGY')
            require(row['rawSha256']!=old['rawSha256'],'DUPLICATE_RAW_REVISION')
            require(any(row[k]!=old[k] for k in ('vl','publicationUtc','valuationPointUtc')),'NO_SEMANTIC_REVISION')
        last[key]=(row,observed,completed)
        if completed<=cut:
            eligible[key]=row
    selected=[{k:row[k] for k in ('sourceId','isin','label','vl','version','rawSha256','receiptSha256','firstSeenUtc','captureCompleteUtc')} for _,row in sorted(eligible.items())]
    return {'status':'OFFLINE_CONSISTENCY_ONLY','originAuthenticated':False,'clockVerified':False,
            'historicalAvailabilityProven':False,'completenessProven':False,'decisionAuthority':False,
            'decisionUtc':decision_utc,'receiptsChecked':len(receipts),'chainsChecked':len(last),
            'eligibleLabels':len(selected),'selected':selected}

def load_document(path, cap):
    """Read one explicitly provided local file, bounded; reject duplicate keys."""
    try:
        with Path(path).open('rb') as f:
            data=f.read(cap+1)
        require(len(data)<=cap,'DOCUMENT_SIZE')
        return json.loads(data.decode('utf-8'),object_pairs_hook=distinct_pairs,parse_constant=reject_constant)
    except ReceiptRejected:
        raise
    except (OSError,UnicodeError,ValueError,RecursionError) as exc:
        raise ReceiptRejected('DOCUMENT_READ_OR_JSON') from exc

def main(argv=None):
    parser=argparse.ArgumentParser(description='Offline consistency only; caller-supplied policy is not proof of authorization or origin.')
    parser.add_argument('--receipts',required=True,help='Local JSON array of NAV122 receipts')
    parser.add_argument('--policy',required=True,help='Separate local caller-trusted source/ISIN/zone/format policy')
    parser.add_argument('--decision-utc',required=True,help='Explicit UTC decision timestamp ending in Z')
    args=parser.parse_args(argv)
    try:
        policy=load_document(args.policy,64*1024)
        receipts=load_document(args.receipts,MAX_RECEIPTS*(4*((MAX_RAW+2)//3)+4096)+1024)
        result=verify_as_of(receipts,args.decision_utc,policy)
    except ReceiptRejected as exc:
        print(json.dumps({'status':'REJECTED','reason':str(exc),'decisionAuthority':False}),file=sys.stderr)
        return 2
    print(json.dumps(result,ensure_ascii=False))
    return 0

if __name__=='__main__':
    raise SystemExit(main())
