"""NAV143 research-only funding admission, no execution or market data.
Inputs represent a pre-step-4 snapshot and independently reconciled funding,
not a reconstruction from post-merge contribution labels.
"""
from dataclasses import dataclass
from decimal import Decimal as D

RESERVE = {"LOW": D(".08"), "MEDIUM": D(".05"), "HIGH": D(".03")}
ZERO = D(0)

@dataclass(frozen=True)
class Snapshot:
    profile: str
    total: D
    current_cash: D
    pending_capital: D
    rotation_proceeds: D
    already_planned: D
    residual: D
    selected: str | None
    healthy: bool | None
    timing: str | None
    timing_observed: bool
    # Evidence from a separate settlement/funding ledger, not inferred labels.
    settled_unearmarked_cash: D | None
    sale_funding_matched: D | None
    settled_cash_committed: D | None
    other_commitments: D | None

@dataclass(frozen=True)
class Audit:
    legacy_topup: D | None
    deferred: D
    shadow_topup: D | None
    residual_after: D | None
    reason: str

def audit(s: Snapshot) -> Audit:
    monetary = (s.total, s.current_cash, s.pending_capital, s.rotation_proceeds,
                s.already_planned, s.residual)
    if s.profile not in RESERVE or any(not v.is_finite() or v < 0 for v in monetary):
        return Audit(None, ZERO, None, None, "INVALID_SNAPSHOT")
    reserve = s.total * RESERVE[s.profile]
    legacy = max(ZERO, s.residual-reserve) if s.selected else ZERO
    def same(reason: str) -> Audit:
        return Audit(legacy, ZERO, legacy, s.residual-legacy, reason)
    if legacy <= D("0.000000001"):
        return Audit(ZERO, ZERO, ZERO, s.residual, "NO_TOPUP")
    if s.healthy is None or s.timing not in ("WAIT", "ENTRY_READY", "ENTRY_STRONG") or not s.timing_observed:
        return same("UNKNOWN_EVIDENCE")
    if s.healthy and s.timing != "WAIT":
        return same("HEALTHY_AND_READY")
    # Full reconciliation required: do not infer "fresh" from mixed capital.
    evidence = (s.settled_unearmarked_cash, s.sale_funding_matched,
                s.settled_cash_committed, s.other_commitments)
    if any(v is None or not v.is_finite() or v < 0 for v in evidence):
        return same("FUNDING_UNPROVEN")
    free, sale, cash_committed, other = evidence
    if (s.pending_capital != ZERO or sale != s.rotation_proceeds
            or cash_committed+sale != s.already_planned
            or s.current_cash+s.rotation_proceeds-s.already_planned != s.residual
            or free+cash_committed+other != s.current_cash
            or other != ZERO or free != s.residual):
        return same("FUNDING_MIXED_OR_UNRECONCILED")
    # Only the existing candidate residual top-up is deferred; the upstream
    # contributions and the sale/transfer ledger are never rewritten.
    return Audit(legacy, legacy, ZERO, s.residual, "DEFER_SETTLED_RESIDUAL")

if __name__ == "__main__":
    raise SystemExit("Synthetic tests only; no replay or order entry.")
