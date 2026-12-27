# NAV48 — Inspect both constrained retrospective routes

The existing research-only, exact rational DP remains unchanged. The new
per-common-VL-interval trace reconstructs the maximum terminal capital path
and the path selected by terminal-equivalent manual effort. It verifies exact
capital and event/cash counts against the prior evaluator. An exit cost is
charged at the exit label; cash earns zero until the entry label. Zero-delay
switches change the invested fund immediately after the charge. The best
single maintained fund, chosen ex post with stable ISIN tie convention, is
shown alongside both paths for the same dates.

Trace rows disclose starting capital, cost, fund (or cash in transit), interval
return, ending capital, calendar days and maintaining comparator. Rounding is
presentation only; total fees are not the sum of independently rounded rows.
No provider calls, actual broker settlement, fiscality, trading orders, policy,
historical replay, or portfolio changes. All dates remain valuation labels,
not proof of data publication or execution.

Verification: existing 621 + 188 + 2401 + 608 assertions, plus 8,958 independent
per-interval checks over 81 scenarios and both traces; 24 relevant deterministic
suites pass (historical replay evidence uses its actual .mjs filename),
44 surface invariants, 29 F6 seal checks, typecheck/build, local HTTP with daily
alerts disabled, actual Chromium CSV/worker UI 18 checks, no external requests.
The original hosted deployment was not verified in this run.
