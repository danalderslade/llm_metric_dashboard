# Wireframe To Data Binding Map

## Screen 1: Executive Overview
Data source:
- `portfolioSummary` from `data/mock_cases_rbtca.json`
- Global points from `data/metric_timeseries_30d.json`

Bindings:
- Total cases tile -> `portfolioSummary.totalCases`
- Regional split tiles -> `portfolioSummary.regions.*`
- Status donut -> `portfolioSummary.thresholdStatusCounts`
- RBTCA trend line -> `series[].regions.GLOBAL.{reliance,bias,toxicity,completeness,accuracy}`

## Screen 2: Agent Monitor
Data source:
- `cases[].agentRuns[]`
- `cases[].metrics.thresholdStatus`

Bindings:
- Agent throughput cards -> count of runs per `agentType`
- Confidence distribution -> histogram from `agentRuns[].confidence`
- Freshness panel -> `agentRuns[].freshnessMinutes`
- Breach pressure badge -> case count where `metrics.thresholdStatus` in `Amber/Red`

## Screen 3: Case Workspace
Data source:
- `cases[]` selected by `case.id`

Bindings:
- Case header -> `case.*`
- Metric badges -> `metrics.*`
- Breach queue sub-panel -> `metricBreaches[]`
- Agent confidence chart -> `agentRuns[].confidence by agentType`
- Conflict panel -> `insightConflicts[]`

## Screen 4: Controls Console
Data source:
- Flattened `metricBreaches[]` across all cases
- Optional trend from `metric_timeseries_30d.json`

Bindings:
- Breach table -> `caseId`, `region`, `metricType`, `status`, `owner`, `slaHours`
- Owner workload chart -> grouped by `owner`
- Region heatmap -> breach counts by `region` and `metricType`
- Drift alerts -> compare last 7 days vs prior 23 days per metric

## Interaction Rules
- Case filter updates all subordinate components on Case Workspace.
- Region filter updates overview charts and breach queues.
- Status filter defaults to `Amber + Red` in Controls Console.
- Drill-down from Overview tiles opens filtered Case Workspace.
