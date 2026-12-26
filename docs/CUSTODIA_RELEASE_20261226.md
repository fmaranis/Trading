# Custodia: safe product corrections

Base: 6d1ea1b9593806ee92fb626a5c55860b98ae7926. See PROJECT_STATE.md for prior history.

## 2026-12-26 — product cleanup, explanations, alert consistency and privacy

- Removed the unreachable legacy App component tree (10 UI files), retaining canonical decision/auth gates, research views, experimental PortfolioLab and legacy redirect. No investment policy/CORE_ARCHITECTURE_V1, LEGACY or frozen experiment implementation changed.
- Restored explicit strategic target/current exposure/timing-authorized contribution presentation and the historical performance caveat. Updated stale product/discovery assertions to the actual canonical contract, with regression cases proving distinctions remain visible.
- Reused the canonical portfolio health analysis for backend alerts with explicit per-account private context (no browser-storage fallback). Retained per-UID dedupe and strategic core protection. Market alert history uses the canonical 3-year horizon; zero deployable cash remains zero.
- Public scheduler status exposes market health only. The new private portfolio-status route requires active authentication and the exact configured UID; no administrator bypass, no global account fallback, no private holdings/action keys in public results. Existing notification channel and scheduler credentials preserved. Do not treat this correction as order authority.
- Local candidate validation: full TypeScript, production build, pinned dependency lock (optional platform records only), complete deterministic product closure tests and local HTTP smoke, 36 unit suites including the new private-context/portfolio-status cases and F6 R3 seal. Existing market/financial user data untouched. No real alert or market requests were initiated for validation. Hosted deployment and authenticated live checks are separate from source publication.
- Research-only cash revision, fiscal transfer accounting, chronological execution and rotation policies remain excluded from this production increment. They require separate causal validation and must not be activated by this change.
