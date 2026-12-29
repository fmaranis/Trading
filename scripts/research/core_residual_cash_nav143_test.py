from dataclasses import replace
from decimal import Decimal as D
from core_residual_cash_nav143 import Snapshot, audit, RESERVE

# Synthetic fixture with 8,000 structural transfer, 2,000 settled cash.
base = Snapshot("MEDIUM", D(10000), D(2000), D(0), D(8000), D(8000),
                D(2000), "GLOBAL", False, "WAIT", True,
                D(2000), D(8000), D(0), D(0))
checks = 0
for profile, fraction in RESERVE.items():
    for health in (True, False, None):
        for state in ("WAIT", "ENTRY_READY", "ENTRY_STRONG", None):
            for observed in (True, False):
                s = replace(base, profile=profile, healthy=health, timing=state,
                            timing_observed=observed)
                r = audit(s)
                expected = D(2000) - D(10000)*fraction
                defer = observed and health is not None and state is not None and (not health or state == "WAIT")
                assert r.legacy_topup == expected
                assert r.deferred == (expected if defer else D(0))
                assert r.shadow_topup+r.deferred == r.legacy_topup
                assert r.residual_after+r.shadow_topup == s.residual
                assert s.rotation_proceeds == D(8000) == s.already_planned
                assert r.residual_after >= D(10000)*fraction
                checks += 6
for mutation in (
    {"pending_capital": D(100)}, {"sale_funding_matched": D(7999)},
    {"settled_cash_committed": D(1)}, {"other_commitments": D(100)},
    {"settled_unearmarked_cash": None}, {"residual": D(2001)},
    {"rotation_proceeds": D(8001)}, {"settled_unearmarked_cash": D(1999)},
    {"timing_observed": False}, {"healthy": None},
):
    r = audit(replace(base, **mutation))
    assert r.deferred == 0 and r.shadow_topup == r.legacy_topup
    checks += 1
# Existing tactical contribution paid from cash, fully reconciled.
s = replace(base, rotation_proceeds=D(0), already_planned=D(400),
            residual=D(1600), settled_unearmarked_cash=D(1600),
            sale_funding_matched=D(0), settled_cash_committed=D(400))
r = audit(s)
assert r.deferred == D(1100) and r.residual_after == D(1600)
checks += 2
assert audit(replace(s, selected=None)).deferred == 0
assert audit(replace(s, residual=D(499))).legacy_topup == 0
assert audit(replace(s, residual=D("NaN"))).reason == "INVALID_SNAPSHOT"
checks += 3
print(f"NAV143 synthetic: {checks} assertions PASS; no actual replay, no engine change")
