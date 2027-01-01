"""Reconcile already published documentary readiness and economic results.
No prices, sealed outcomes, network, broker account or order access.
"""
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2]
FILES={
 'scripts/research/core_causal_readiness_nav91.json':'832fa5927f865547271101315a22f9fbffbc68e7f2c2f3db8635d454f8377180',
 'scripts/research/core_rotation_sample_inventory_nav152.json':'ab2af8bd33b6f87efc7b90ccbdb6417db889f04411c36ac32d55cafaec231474',
 'docs/CORE_DECISION_MATRIX_NAV210_RESULT.json':'c1376570566e5485654dda0579d7611b4df605b84a51f6cc1c3e0212a9b06b9b',
 'docs/CORE_CALENDAR_RISK_NAV214_RESULT.json':'5680de1785092b7dedf8423dacad3cffb2567dfdc403a9e2971fff9957e65aa9',
 'docs/CORE_PROFITABILITY_NET_FRONTIER_NAV197_RESULT.json':'97cbbba2f6f2352548d2d1392b044c0dd81b0e6cddc494a72a19fc30489dc397',
}
FIELDS=['firstSeenTimestampEvidence','issuerPublicationTimestampEvidence','valuationPointEvidence','brokerSubscriptionCutoff','brokerRedemptionCutoff','accountEligibilityEvidence','transferEligibilityEvidence','actualAcceptanceEvidence','actualSettlementEvidence','recurringCapturePermissionEvidence']
def read(p):return json.loads((ROOT/p).read_bytes())
checks=0
def check(c,msg):
 global checks
 if not c:raise AssertionError(msg)
 checks+=1
for f,h in FILES.items():check(hashlib.sha256((ROOT/f).read_bytes()).hexdigest()==h,f)
a=read(next(iter(FILES)));b=read(list(FILES)[1]);risk=read(list(FILES)[3])
funds=a['funds'];check(len(funds)==len(set(f['isin'] for f in funds))==8,'exact classes')
check(all(f['classCurrency']=='EUR_ACC' for f in funds),'exact class ccy')
for f in funds:
 for k in FIELDS:check(k in f and f[k] is None,'unverified evidence remains unknown')
check(a['prospectiveObservationCount']==0 and a['activation'] is False and a['decisionAuthority'] is False,'no activation')
check(any(w['id']=='NAV82_FULL_8' and w['role']=='CONSUMED' for w in b['windows']),'older sample consumed')
check(any(w['id']=='NAV135_EXTENDED_7' and w['role']=='CONSUMED' for w in b['windows']),'older sample consumed')
check(all(x['role'].startswith(('CONSUMED','SEPARATE_PROTOCOL','RESERVED','FUTURE','EXCLUDED','FROZEN_OTHER_STUDY')) for x in b['windows']), 'separate windows not reassigned')
check(risk['decision']=='DESCRIPTIVE_NO_MOTOR_PROMOTION','risk no promotion')
for x in risk['blocks']:check(x['downCaptureBelow100']==0,'no tested protection on down sessions')
o={'schema':'NAV215_DOCUMENTED_READINESS_V1','scope':'READINESS_ONLY_NOT_A_SEAL','sourceSha256':FILES,'funds':[{'isin':f['isin'],'publicEvidence':f['brokerPublicEvidence'],'missingFields':FIELDS} for f in funds],'documentaryAsOf':a['asOfDate'],'unknownFieldCount':8*len(FIELDS),'additionalEvidenceNeeded':['actual broker fee conditions for each leg, including explicit zero with documentation','tax treatment and withholding for route, no assumed exemption','explicit applicable cutoff dates and UTC authoritative clocks','actual cash availability and destination valuation, separate from ordinary settlement promise','authorized independent future sample and defined before-outcome test; no reuse of reserved windows'],'acceptanceCriteria':['same capital and flows; Global benchmark IE00B03HD191; no late information; costs and taxes explicit','candidate rule and intended directional eligibility predeclared; every missing or censored route reported','compare net terminal capital, equal-exposure control and within-region parent where applicable; drawdown and operations/time outside exposure','minimum NAV152 ten complete crossings and three prior complete travels if that exact hypothesis is ever reopened; no arbitrary threshold retuning','require new independent evidence and explicit authorization before motor changes'],'status':'BLOCKED_EVIDENCE_AND_INDEPENDENT_SAMPLE','decisionAuthority':False,'checks':checks}
Path(sys.argv[1]).write_text(json.dumps(o,indent=2,sort_keys=True)+'\n')
print(checks)
