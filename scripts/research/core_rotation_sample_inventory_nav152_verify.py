"""Metadata-only integrity and coverage audit; never reads any market series."""
import hashlib,json
from pathlib import Path
from datetime import date,timedelta
ROOT=Path(__file__).resolve().parents[2]
P=ROOT/"scripts/research/core_rotation_sample_inventory_nav152.json"
p=json.loads(P.read_text())
n=0
def check(ok,label):
    global n
    assert ok,label
    n+=1
for path,sha in p["sourceSha256"].items():
    check(hashlib.sha256((ROOT/path).read_bytes()).hexdigest()==sha,"source "+path)
windows={w["id"]:w for w in p["windows"]}
check(len(windows)==len(p["windows"]),"unique windows")
for w in windows.values():
    check(date.fromisoformat(w["start"])<=date.fromisoformat(w["end"]),"valid interval")
def days(w):
    a,b=map(date.fromisoformat,(w["start"],w["end"]))
    return {a+timedelta(days=i) for i in range((b-a).days+1)}
used=set().union(*(days(w) for w in windows.values() if w["role"].startswith("CONSUMED")))
for w in [windows["NAV82_FULL_8"],windows["NAV135_EXTENDED_7"]]:
    check(w["role"]=="CONSUMED","all coverage consumed")
    check(not(days(w)-used),"no independent dates in exact common coverage")
check(days(windows["NAV82_FULL_8"])<=days(windows["NAV135_EXTENDED_7"]),"strict subset")
check(days(windows["REPLAY_2021_22"])<=days(windows["NAV82_FULL_8"]),"replay already consumed")
check(days(windows["NAV22"])==days(windows["NAV143_A"])|days(windows["NAV143_B"]),"overlapping separate studies")
check(bool(days(windows["F6_A_R3"])&days(windows["NAV22"])),"overlap with F6")
readiness=json.loads((ROOT/"scripts/research/core_causal_readiness_nav91.json").read_text())
fields=["firstSeenTimestampEvidence","issuerPublicationTimestampEvidence","valuationPointEvidence",
"brokerSubscriptionCutoff","brokerRedemptionCutoff","accountEligibilityEvidence",
"transferEligibilityEvidence","actualAcceptanceEvidence","actualSettlementEvidence",
"recurringCapturePermissionEvidence"]
check(len(readiness["funds"])==8,"eight exact classes")
check(len({f["isin"] for f in readiness["funds"]})==8,"unique classes")
for f in readiness["funds"]:
    check(f["historicalLabelCoverage"]=="NAV82_EXACT","historical only")
    for field in fields:check(f[field] is None,f["isin"]+" "+field+" unverified in NAV91")
check(readiness["prospectiveObservationCount"]==0,"NAV91 snapshot observation count")
check(not readiness["decisionAuthority"],"no authority")
check(not any(p[k] for k in ["rawVLRead","futureOutcomesRead","executionAuthorized"]),"no market or order activity")
check(p["freshIntervalsAdmitted"]==0 and p["status"]=="BLOCKED_NO_INDEPENDENT_EXECUTABLE_SAMPLE","closed gate")
print(f"NAV152 PASS: {n} metadata checks; all exact common coverage consumed; 0/8 operationally qualified in NAV91 snapshot; no independent sample or market query.")
