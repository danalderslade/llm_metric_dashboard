# Agentic Investigations UI Context

## 1. Product Intent
Design a monitoring and operational dashboard for a global Tier 1 bank to supervise multiple investigation support agents. The platform should help users trust, control, and accelerate financial crime investigations by surfacing agent outputs, confidence, provenance, and actionability.

This context file is intended as the source of truth for early UI prototyping.

## 2. Primary Outcome
Enable investigation teams to:
- See what each agent is doing in near real time.
- Validate and consume agent outputs with full evidence traceability.
- Detect gaps, conflicts, and stale insights before case decisions are made.
- Move from insight to action with audit-safe workflows.

## 3. Scope For Phase 1
The UI must monitor agents that provide:
- KYC data gathering and presentation.
- Previous investigation summaries.
- Previous requests for information (RFI) from relationship managers.
- Open source news articles relevant to entities and cases.
- Transaction insights and summaries.

Out of scope for Phase 1:
- Full autonomous decisioning.
- Automated SAR filing.
- Fully closed-loop orchestration across all case stages.

## 4. Target Users And Responsibilities
- Level 1 Investigator: Triages alerts, reviews agent outputs, escalates or closes with rationale.
- Level 2 Investigator: Deep dives complex cases, reconciles conflicting evidence, drives case strategy.
- Financial Crime Manager: Monitors queue health, SLA risk, quality, and team throughput.
- QA/Controls Analyst: Samples cases for policy adherence and model risk controls.
- Regional Compliance Officer: Verifies local regulatory expectations and data-use constraints.

## 5. Agent Catalog (Initial)

### 5.1 KYC Profile Agent
Purpose:
- Build and refresh customer/entity KYC profiles from internal and approved external sources.

Inputs:
- Customer identifiers, onboarding records, legal entity data, beneficial ownership.

Outputs:
- Structured KYC snapshot, risk flags, missing-data checklist, confidence score.

### 5.2 Prior Investigations Agent
Purpose:
- Summarize historical investigations and outcomes linked to the subject.

Inputs:
- Case records, narrative notes, dispositions, linked entities.

Outputs:
- Timeline summary, recurring typologies, precedent recommendations, unresolved questions.

### 5.3 RM RFI Agent
Purpose:
- Retrieve and summarize previous RFIs to relationship managers and response quality.

Inputs:
- Case communications, request logs, response artifacts.

Outputs:
- RFI history, response latency trends, unanswered request list, evidence completeness score.

### 5.4 Open Source Intelligence (OSINT) News Agent
Purpose:
- Surface relevant adverse and contextual news for customers, counterparties, and UBOs.

Inputs:
- Entity names/aliases, jurisdiction filters, watchlists.

Outputs:
- Ranked article feed, topic tags, sentiment/caution indicators, source reliability score.

### 5.5 Transaction Insight Agent
Purpose:
- Summarize transaction behavior and highlight anomalies tied to risk narratives.

Inputs:
- Transaction graphs, account metadata, payment rails, geographies, counterparties.

Outputs:
- Pattern summaries, peer-group deviations, high-risk corridors, explainable anomaly cards.

## 6. Global Tier 1 Bank Context Requirements
- Multi-region operations: Americas, EMEA, APAC.
- Multi-jurisdiction policy overlays: local AML/KYC obligations and thresholds.
- Multi-language support: at minimum English, Spanish, French, Arabic, Mandarin.
- Time-zone aware operations and audit timestamps in UTC plus local display.
- Cross-border data handling controls: residency, masking, purpose limitation.
- Entity complexity support: corporate hierarchies, UBO chains, nested ownership.
- High scale: thousands of concurrent users, high-case throughput, peak alert volumes.

## 7. Dashboard Information Architecture

### 7.1 Global Layout
- Header: investigation search, region/jurisdiction switch, notification center.
- Left navigation: Overview, Agents, Cases, Entity 360, Evidence, Operations, Controls.
- Main content: configurable widgets with role-based defaults.
- Right rail: active case context, quick actions, escalation tools.

### 7.2 Core Views
- Executive Overview: portfolio health, SLA risk, escalations, agent reliability trends.
- Agent Monitor: per-agent status, queue depth, freshness, confidence drift, failure reasons.
- Case Workspace: side-by-side agent outputs with provenance and reconciliation panel.
- Entity 360: KYC, history, RFIs, news, and transactions unified by entity graph.
- Controls Console: policy checks, explainability, lineage, overrides, approvals, and metric governance.

## 8. UI Components Required For Prototyping
- Agent status cards: state, latency, confidence, freshness, last successful run.
- Insight panels: concise summary, supporting evidence links, confidence rationale.
- Timeline component: investigations, RFIs, and material events with filterable layers.
- Region-aware risk map: heatmap by jurisdiction and typology.
- Transaction story cards: explainable anomaly summaries tied to flows and parties.
- News ribbon: deduplicated articles with relevance and reliability markers.
- Case reconciliation table: conflicts across agents with suggested resolution actions.
- Audit drawer: who/what/when for every generated insight and user action.
- Metric control panel: metric scorecards, threshold breaches, trend charts, and ownership actions.

## 9. Key Monitoring Metrics

### 9.1 Agent Performance
- Throughput per hour/day.
- Median and P95 latency.
- Error rate by failure type.
- Output freshness and staleness breaches.

### 9.2 Output Quality
- Confidence distribution by domain.
- Evidence coverage score.
- Contradiction rate between agents.
- Human override rate and reason codes.

### 9.3 Operational Outcomes
- Time to triage.
- Time to disposition.
- Escalation rate.
- Rework rate after QA sampling.

### 9.4 Trust And Safety Metric Management
This dashboard must include first-class metric management for Reliance, Bias, Toxicity, Completeness, and Accuracy at three levels: per insight, per agent run, and portfolio aggregate.

Metric definitions:
- Reliance: degree to which investigators can safely rely on an agent output without material omissions or unsupported conclusions.
- Bias: measurable skew in outputs by protected or sensitive dimensions (where legally permitted to test), including geographic and customer-segment distortion.
- Toxicity: harmful, inflammatory, or inappropriate language in generated summaries, rationales, or action recommendations.
- Completeness: coverage of required evidence fields, mandatory checks, and case narrative elements.
- Accuracy: factual correctness of extracted and summarized information against source-of-truth evidence.

Required controls:
- Thresholds: define green/amber/red boundaries per metric and by jurisdiction where policy differs.
- Drift detection: alert when rolling 7-day and 30-day trends degrade beyond tolerance.
- Segment analysis: slice metric performance by region, language, customer type, and risk typology.
- Alert routing: assign breach notifications to named owners (Model Risk, QA, Product, Compliance).
- Action logging: require reason codes for overrides when users proceed with amber/red metrics.

Minimum dashboard widgets:
- RBTCA scorecard (Reliance/Bias/Toxicity/Completeness/Accuracy) by agent and region.
- Breach queue with severity, owner, SLA, and remediation status.
- Metric trend panel with baseline overlays and confidence intervals.
- Case-level metric badges visible inside Case Workspace and Entity 360.

## 10. Data Model (Prototype-Level)

### 10.1 Core Objects
- Case: id, region, jurisdiction, priority, status, SLA deadline.
- Entity: id, type, names/aliases, risk tier, domicile, ownership links.
- AgentRun: id, case id, agent type, started/ended timestamps, status, confidence.
- Insight: id, agent run id, summary, severity, confidence, evidence refs.
- Evidence: id, source type, source URI/id, extracted text, timestamp, reliability.
- Task: id, owner, due date, reason, linked insight/evidence.
- MetricObservation: id, metric type, scope (insight/run/portfolio), score, threshold status, segment tags, owner.

### 10.2 Suggested JSON Shape
```json
{
  "case": {
    "id": "CASE-2026-000184",
    "region": "EMEA",
    "jurisdiction": "UK",
    "priority": "High",
    "status": "In Review"
  },
  "agentRuns": [
    {
      "agentType": "KYC_PROFILE",
      "status": "Completed",
      "confidence": 0.86,
      "freshnessMinutes": 12,
      "metrics": {
        "reliance": 0.84,
        "bias": 0.12,
        "toxicity": 0.01,
        "completeness": 0.88,
        "accuracy": 0.9,
        "thresholdStatus": "Amber"
      }
    },
    {
      "agentType": "TRANSACTION_INSIGHT",
      "status": "Completed",
      "confidence": 0.78,
      "freshnessMinutes": 4,
      "metrics": {
        "reliance": 0.76,
        "bias": 0.09,
        "toxicity": 0.0,
        "completeness": 0.81,
        "accuracy": 0.86,
        "thresholdStatus": "Green"
      }
    }
  ],
  "metricBreaches": [
    {
      "metricType": "reliance",
      "scope": "agentRun",
      "agentType": "KYC_PROFILE",
      "region": "EMEA",
      "status": "Amber",
      "owner": "QA_CONTROLS",
      "slaHours": 24
    }
  ],
  "insightConflicts": [
    {
      "topic": "Source of wealth narrative",
      "agents": ["KYC_PROFILE", "PRIOR_INVESTIGATIONS"],
      "severity": "Medium",
      "recommendedAction": "Request updated corroboration from RM"
    }
  ]
}
```

## 11. Prototype User Flows

### 11.1 Triage Flow
- Investigator opens alert-backed case.
- Reviews unified summary generated from all five agents.
- Checks confidence and evidence coverage for each domain.
- Resolves or escalates with documented rationale.

### 11.2 Deep-Dive Flow
- Investigator enters Entity 360 view.
- Compares prior investigations, RFIs, and current transaction story.
- Reviews adverse news and source reliability.
- Creates follow-up tasks and requests additional evidence.

### 11.3 Controls Flow
- QA analyst samples completed cases.
- Reviews overrides and policy exceptions.
- Confirms lineage and explainability completeness.
- Approves, returns for rework, or flags model risk issue.

## 12. Design Principles For The UI Prototype
- Trust by design: always show source, confidence, and recency.
- Progressive disclosure: concise first, details on demand.
- Conflict-first UX: surface contradictions early.
- Regional adaptability: policy and language overlays must feel native.
- Human-in-control: every agent recommendation requires clear acceptance path.

## 13. Non-Functional Requirements To Reflect In Prototype
- Role-based access views and action permissions.
- Full auditability of generated content and human decisions.
- Explainability and lineage visibility for regulator review.
- Resilience patterns for partial agent outages.
- Accessibility baseline (WCAG 2.1 AA equivalent intent).
- Metric lineage: every metric score must link to the calculation version and source sample.

## 14. Risks To Design Around
- False confidence from weak evidence.
- Overload from excessive alerts and low-priority noise.
- Jurisdictional non-compliance from generalized workflows.
- Data quality drift across upstream systems.

## 15. Questions To Validate During Prototyping
- What confidence threshold should trigger mandatory human review?
- Which contradictions are critical enough to block disposition?
- How should local policy deviations be surfaced per jurisdiction?
- What evidence minimum is required for high-risk case closure?

## 16. Initial Prototype Success Criteria
- Users can identify agent state and data freshness in less than 10 seconds.
- Users can locate supporting evidence for any insight in less than 2 clicks.
- Users can detect and resolve inter-agent contradictions in a single workspace.
- Managers can monitor regional operations and SLA risk without leaving overview.

## 17. Suggested Next Artifacts
- Clickable wireframes for Overview, Agent Monitor, and Case Workspace.
- Synthetic dataset covering 3 regions and 5 typology scenarios.
- Event taxonomy for agent status and case lifecycle instrumentation.
- Design token set for risk states, confidence bands, and jurisdiction labels.
