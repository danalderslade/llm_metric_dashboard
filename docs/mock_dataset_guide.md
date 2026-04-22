# Mock Dataset Guide (RBTCA)

## Purpose
This guide describes the synthetic dataset used to prototype the agentic investigations monitoring UI with explicit metric governance for:
- Reliance
- Bias
- Toxicity
- Completeness
- Accuracy

## File
- `data/mock_cases_rbtca.json`

## Top-Level Structure
- `datasetVersion`: dataset revision identifier.
- `generatedAtUtc`: generation timestamp.
- `description`: plain-language description.
- `regions`: supported regions.
- `metrics`: canonical metric list.
- `thresholds.default`: green/amber/red boundaries used in prototype logic.
- `cases`: array of 50 case objects.
- `portfolioSummary`: aggregate counts for overview widgets.

## Case Object
Each case entry contains:
- `case`: case metadata (id, region, country code, country, jurisdiction, language, priority, status, risk typology).
- `agentRuns`: five agent runs (`KYC_PROFILE`, `TRANSACTION_INSIGHT`, `PRIOR_INVESTIGATIONS`, `RM_RFI`, `OSINT_NEWS`).
- `metrics`: RBTCA scores and overall threshold status.
- `capabilityMetrics`: capability-level rollups for `kyc`, `transactions`, and `open_source` (score + status).
- `metricBreaches`: per-metric status, owner, and remediation SLA.
- `insightConflicts`: conflict card data for reconciliation UI.

## RBTCA Metric Semantics
- `reliance`: higher is better. Indicates safe usability of output for case progression.
- `bias`: lower is better. Indicates skew risk.
- `toxicity`: lower is better. Indicates inappropriate language risk.
- `completeness`: higher is better. Indicates required evidence/check coverage.
- `accuracy`: higher is better. Indicates factual correctness against evidence.

## Default Threshold Logic
- Reliance: Green `>= 0.85`, Amber `0.75-0.84`, Red `< 0.75`.
- Bias: Green `<= 0.10`, Amber `0.11-0.18`, Red `> 0.18`.
- Toxicity: Green `<= 0.02`, Amber `0.03-0.05`, Red `> 0.05`.
- Completeness: Green `>= 0.88`, Amber `0.78-0.87`, Red `< 0.78`.
- Accuracy: Green `>= 0.90`, Amber `0.80-0.89`, Red `< 0.80`.

## Intended UI Bindings
- Executive overview: bind to `portfolioSummary` and aggregate metric statuses.
- Agent monitor: bind to `agentRuns` confidence/freshness plus `metrics.thresholdStatus`.
- Case workspace: bind to `metrics`, `metricBreaches`, and `insightConflicts`.
- Controls console: bind to breach `owner`, `status`, and `slaHours`.

## Additional Filters Supported
- Region filter: `case.region`
- Country filter: `case.countryCode` / `case.country`
- Capability filter: `capabilityMetrics.kyc|transactions|open_source.status`

## Notes
- Data is synthetic and deterministic for repeatable demos.
- Distribution intentionally includes amber/red values for stress-testing alert and triage UX.
