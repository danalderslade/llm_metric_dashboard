# Prototype API Contract

## Goal
Provide frontend-ready endpoint shapes for the agentic investigations dashboard prototype.

## Base URL
- Local prototype: `/`
- Future service: `/api/v1`

## Endpoints

### 1. GET /api/v1/cases
Returns paginated case list with summary status and RBTCA rollup.

Example response shape:
{
  "page": 1,
  "pageSize": 25,
  "total": 50,
  "items": [
    {
      "id": "CASE-2026-001",
      "region": "EMEA",
      "jurisdiction": "UK",
      "priority": "Medium",
      "status": "In Review",
      "riskTypology": "Layering",
      "thresholdStatus": "Amber"
    }
  ]
}

### 2. GET /api/v1/cases/{caseId}
Returns full case details including agent runs, RBTCA metrics, and breach queue.

Example response shape:
{
  "case": {
    "id": "CASE-2026-001",
    "region": "EMEA",
    "jurisdiction": "UK",
    "language": "en-GB",
    "priority": "Medium",
    "status": "In Review",
    "riskTypology": "Layering"
  },
  "agentRuns": [
    {
      "agentType": "KYC_PROFILE",
      "status": "Completed",
      "confidence": 0.87,
      "freshnessMinutes": 8
    }
  ],
  "metrics": {
    "reliance": 0.79,
    "bias": 0.1,
    "toxicity": 0.03,
    "completeness": 0.85,
    "accuracy": 0.9,
    "thresholdStatus": "Amber"
  },
  "metricBreaches": [
    {
      "metricType": "toxicity",
      "status": "Amber",
      "owner": "COMPLIANCE",
      "slaHours": 8
    }
  ],
  "insightConflicts": [
    {
      "topic": "Source of wealth narrative",
      "severity": "Medium",
      "recommendedAction": "Request corroborating evidence from RM and verify transaction origin trail"
    }
  ]
}

### 3. GET /api/v1/metrics/timeseries?window=30d&region=GLOBAL
Returns timeseries for RBTCA trend charts and drift panels.

Example response shape:
{
  "datasetVersion": "2026.04.22-ts1",
  "windowDays": 30,
  "metrics": ["reliance", "bias", "toxicity", "completeness", "accuracy"],
  "series": [
    {
      "date": "2026-03-24",
      "regions": {
        "GLOBAL": {
          "reliance": 0.81,
          "bias": 0.12,
          "toxicity": 0.03,
          "completeness": 0.86,
          "accuracy": 0.87,
          "amberRate": 0.28,
          "redRate": 0.14
        }
      }
    }
  ]
}

### 4. GET /api/v1/metrics/breaches?status=Amber,Red
Returns normalized breach queue for controls and remediation workflows.

Example response shape:
{
  "total": 112,
  "items": [
    {
      "caseId": "CASE-2026-001",
      "region": "EMEA",
      "metricType": "toxicity",
      "status": "Amber",
      "owner": "COMPLIANCE",
      "slaHours": 8
    }
  ]
}

## Metric Threshold Rules
- Reliance: Green >= 0.85, Amber 0.75-0.84, Red < 0.75
- Bias: Green <= 0.10, Amber 0.11-0.18, Red > 0.18
- Toxicity: Green <= 0.02, Amber 0.03-0.05, Red > 0.05
- Completeness: Green >= 0.88, Amber 0.78-0.87, Red < 0.78
- Accuracy: Green >= 0.90, Amber 0.80-0.89, Red < 0.80
