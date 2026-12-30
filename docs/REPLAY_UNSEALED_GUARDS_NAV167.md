# NAV167 — Unsealed replay guards
The two stale general product audits identified in NAV165 are updated, with their previous unrelated static checks retained. No production implementation, current plan, NAV164/NAV156 candidate, user data or sealed experiment changed.

* Core benchmark: actual worker on isolated synthetic 310-day bars, two modes (engine and HOLD_ONLY), exact independent terminal benchmark 1012.857142857 EUR from 1000 EUR, zero drawdown, dates and return checked, retired/null Forward Risk fields, CORE_ARCHITECTURE_V1, engine parity and rotation execution receipts. No network.
* Discovery: actual registry on synthetic EUR instrument, duplicate ticker and ISIN, equity identity and USD rejection, explicit frozen catalogue and prior-date bar gate. No network. The static contract now matches the normalized push and current Yahoo discovery wording.
* Three independently introduced mutants in an isolated copy failed: non-null retired Forecast V1 despite a matching comment, missing ISIN dedupe and ignored decision date. No mutant was retained.
* Existing quick closure workflow now invokes both deterministic tests, no long historical or live runs.
* 74 existing suites executed: 71 pass, three pre-existing frozen seal failures (F4 R3, F5, F6 R3) exactly match NAV164 output after absolute root normalization. Two inactive candidate-only suites remain absent. TypeScript, build, local HTTP smoke (test SHA, disabled alerts, cleared credentials, no market request) pass. No seal was edited or weakened. NAV166 frozen R3 archive remains separate and no collector was run.
