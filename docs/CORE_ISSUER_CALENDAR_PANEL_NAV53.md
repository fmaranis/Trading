# NAV53 — calendar context in Simulación
Read-only diagnostic in the existing CoreOracleResearchPanel, not part of
the retrospective worker, scheduler, broker, engine or order pipeline.
Static issuer closure snapshot from NAV52, revision 2026-12-17, restricted
to 4 January–31 December 2027. Source link and limits explicit. Before CSV
load show all eight; after load use only selected exact catalogue ISINs.
Directly compare planned calendar day spans for the user-selected holding
and transit interval counts, with minimum/median/maximum and N/D if the
window cannot represent that many intervals. Zero intervals = zero days.
No implication that the remaining days actually have a published VL or
that the selected time equals a fund transfer contract. No price data or
execution, no policy change, no persistence, no external traffic.

Verified: exact 897-blob base 60d09fb; independent NAV52 data agree for
255 subsets and 67,050 dates/lag comparisons, 24/25 focused deterministic
suites including 44/44 product guard and 29/29 R3 seal. Existing
coreBenchmarkAudit fails the same static FORWARD_RISK_FORECAST_V1 regex
on the three byte-identical baseline inputs; log identical, not suppressed.
Actual Chromium 143 desktop and mobile synthetic CSV, selected subset,
zero delay, out-of-range N/D, live controls, existing calculation worker,
no outside requests/errors. TypeScript, build, local / and health 200 with
scheduler disabled. No hosted deployment verified.
