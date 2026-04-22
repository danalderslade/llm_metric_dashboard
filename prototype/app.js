const METRICS = ['reliance', 'bias', 'toxicity', 'completeness', 'accuracy'];
const CAPABILITY_METRICS = {
  ALL: METRICS,
  kyc: ['reliance', 'completeness', 'accuracy'],
  transactions: ['reliance', 'accuracy'],
  open_source: ['bias', 'toxicity', 'accuracy']
};

const CAPABILITY_LABELS = {
  ALL: 'All Capabilities',
  kyc: 'KYC',
  transactions: 'Transactions',
  open_source: 'Open Source'
};
const METRIC_LABELS = {
  reliance: 'Reliance',
  bias: 'Bias',
  toxicity: 'Toxicity',
  completeness: 'Completeness',
  accuracy: 'Accuracy'
};

const COLORS = {
  Green: '#25343f',
  Amber: '#ff9b51',
  Red: '#d97637',
  reliance: '#25343f',
  bias: '#ff9b51',
  toxicity: '#d97637',
  completeness: '#bfc9d1',
  accuracy: '#25343f'
};

const THRESHOLDS = {
  reliance: { greenMin: 0.85, amberMin: 0.75 },
  bias: { greenMax: 0.1, amberMax: 0.18 },
  toxicity: { greenMax: 0.02, amberMax: 0.05 },
  completeness: { greenMin: 0.88, amberMin: 0.78 },
  accuracy: { greenMin: 0.9, amberMin: 0.8 }
};

const DIAGNOSTIC_PLAYBOOK = {
  reliance: {
    why: 'Investigators are seeing unsupported conclusions or weak corroboration before decisions are made.',
    action: 'Increase evidence corroboration rules, block auto-summary promotion when corroboration score is below threshold, and add mandatory second-source checks for high-risk typologies.',
    owner: 'QA_CONTROLS',
    sla: '72 hours'
  },
  bias: {
    why: 'Model outputs appear skewed across regions, languages, or customer segments, creating uneven risk treatment.',
    action: 'Run segment-level fairness testing weekly, rebalance training/evaluation slices, and enforce region/language parity gates before release.',
    owner: 'MODEL_RISK',
    sla: '5 business days'
  },
  toxicity: {
    why: 'Generated narratives include language that may be inflammatory or unsuitable for regulated case records.',
    action: 'Tighten safety moderation prompts, add pre-display toxicity filtering, and route blocked outputs to compliance review.',
    owner: 'COMPLIANCE',
    sla: '24 hours'
  },
  completeness: {
    why: 'Mandatory evidence fields or investigative checks are missing from case narratives and handoffs.',
    action: 'Enforce required field validation, add completion checklists in workflow, and prevent case closure when mandatory evidence is absent.',
    owner: 'INVESTIGATIONS_OPS',
    sla: '48 hours'
  },
  accuracy: {
    why: 'Summaries contain factual inconsistencies against source evidence or transaction records.',
    action: 'Add fact-verification pass against cited evidence, highlight unverifiable claims, and require human confirmation for disputed facts.',
    owner: 'QA_CONTROLS',
    sla: '48 hours'
  }
};

let trendChart;
let regionalPieChart;
let metricFailureChart;
let metricSeverityChart;

const tableState = {
  actionPlanTable: { search: '', filterValue: 'ALL', sortColumn: null, sortDir: 1 },
  problemCaseTable: { search: '', filterValue: 'ALL', sortColumn: null, sortDir: 1 }
};

const state = {
  casesData: null,
  tsData: null,
  region: 'GLOBAL',
  country: 'ALL',
  capability: 'ALL',
  statusFilter: 'FAILED',
  selectedMetric: null,
  selectedIssueId: null,
  theme: 'light',
  density: 'cozy'
};

function cssVar(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function chartBaseOptions() {
  return {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: cssVar('--ink')
        }
      }
    }
  };
}

function chartAxisOptions({ stacked = false, yMin = undefined, yMax = undefined } = {}) {
  return {
    x: {
      stacked,
      ticks: { color: cssVar('--muted') },
      grid: { color: cssVar('--line') }
    },
    y: {
      stacked,
      min: yMin,
      max: yMax,
      ticks: { color: cssVar('--muted') },
      grid: { color: cssVar('--line') }
    }
  };
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  state.theme = theme;
  localStorage.setItem('dashboard-theme', theme);
  const toggle = document.getElementById('themeToggle');
  if (toggle) {
    toggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
}

function applyDensity(density) {
  document.body.setAttribute('data-density', density);
  state.density = density;
  localStorage.setItem('dashboard-density', density);
  const toggle = document.getElementById('densityToggle');
  if (toggle) {
    toggle.textContent = density === 'compact' ? 'Cozy mode' : 'Compact mode';
  }
}

function initTheme() {
  const persisted = localStorage.getItem('dashboard-theme');
  if (persisted === 'light' || persisted === 'dark') {
    applyTheme(persisted);
    return;
  }
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(prefersDark ? 'dark' : 'light');
}

function initPresentation() {
  const savedDensity = localStorage.getItem('dashboard-density');
  applyDensity(savedDensity === 'compact' ? 'compact' : 'cozy');
}

async function loadData() {
  const [caseRes, tsRes] = await Promise.all([
    fetch('/data/mock_cases_rbtca.json'),
    fetch('/data/metric_timeseries_30d.json')
  ]);

  if (!caseRes.ok || !tsRes.ok) {
    throw new Error('Unable to load data files. Ensure server root is repository root.');
  }

  return Promise.all([caseRes.json(), tsRes.json()]);
}

function classifyMetric(metric, value) {
  const t = THRESHOLDS[metric];
  if (metric === 'bias' || metric === 'toxicity') {
    if (value > t.amberMax) return 'Red';
    if (value > t.greenMax) return 'Amber';
    return 'Green';
  }
  if (value < t.amberMin) return 'Red';
  if (value < t.greenMin) return 'Amber';
  return 'Green';
}

function getFilteredCases() {
  let list = state.casesData.cases;
  if (state.region !== 'GLOBAL') {
    list = list.filter((c) => c.case.region === state.region);
  }
  if (state.country !== 'ALL') {
    list = list.filter((c) => c.case.countryCode === state.country);
  }

  if (state.capability !== 'ALL') {
    list = list.filter((c) => c.capabilityMetrics && c.capabilityMetrics[state.capability]);
  }

  const statusGetter = (c) => {
    if (state.capability !== 'ALL') {
      return c.capabilityMetrics[state.capability].status;
    }
    return c.metrics.thresholdStatus;
  };

  if (state.statusFilter === 'Red') {
    return list.filter((c) => statusGetter(c) === 'Red');
  }
  if (state.statusFilter === 'Amber') {
    return list.filter((c) => statusGetter(c) === 'Amber');
  }
  if (state.statusFilter === 'FAILED') {
    return list.filter((c) => statusGetter(c) !== 'Green');
  }
  return list;
}

function getLast4WeekSeries() {
  const all = state.tsData.series;
  return all.slice(Math.max(0, all.length - 28));
}

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function percent(n) {
  return `${(n * 100).toFixed(1)}%`;
}

function computeExecutiveSummary(filteredCases) {
  const series = getLast4WeekSeries();
  const regionKey = state.country !== 'ALL' ? state.country : state.region;

  const metricAverages = {};
  METRICS.forEach((m) => {
    metricAverages[m] = average(series.map((d) => d.regions[regionKey][m]));
  });

  const redRate = average(series.map((d) => d.regions[regionKey].redRate));
  const amberRate = average(series.map((d) => d.regions[regionKey].amberRate));
  const failedCaseRate = filteredCases.length
    ? filteredCases.filter((c) => {
      if (state.capability !== 'ALL') {
        return c.capabilityMetrics[state.capability].status !== 'Green';
      }
      return c.metrics.thresholdStatus !== 'Green';
    }).length / filteredCases.length
    : 0;

  return { metricAverages, redRate, amberRate, failedCaseRate };
}

function renderKpis(filteredCases) {
  const kpiGrid = document.getElementById('kpi-grid');
  const summary = computeExecutiveSummary(filteredCases);

  const kpis = [
    { label: 'Cases in View', value: filteredCases.length },
    { label: 'Capability Scope', value: CAPABILITY_LABELS[state.capability] },
    { label: 'Failed Threshold Rate', value: percent(summary.failedCaseRate) },
    { label: 'Average Red Rate (4W)', value: percent(summary.redRate) },
    { label: 'Average Amber Rate (4W)', value: percent(summary.amberRate) },
    { label: 'Reliance (4W avg)', value: summary.metricAverages.reliance.toFixed(2) },
    { label: 'Completeness (4W avg)', value: summary.metricAverages.completeness.toFixed(2) },
    { label: 'Accuracy (4W avg)', value: summary.metricAverages.accuracy.toFixed(2) }
  ];

  kpiGrid.innerHTML = kpis
    .map((k) => `<article class="kpi"><div class="label">${k.label}</div><div class="value">${k.value}</div></article>`)
    .join('');
}

function renderTrendChart() {
  const ctx = document.getElementById('trendChart');
  const series = getLast4WeekSeries();
  const labels = series.map((d) => d.date);
  const regionKey = state.country !== 'ALL' ? state.country : state.region;
  const activeMetrics = CAPABILITY_METRICS[state.capability];

  const datasets = activeMetrics.map((m) => ({
    label: METRIC_LABELS[m],
    data: series.map((d) => d.regions[regionKey][m]),
    borderColor: COLORS[m],
    backgroundColor: COLORS[m],
    tension: 0.2,
    pointRadius: 1.5,
    fill: false
  }));

  if (trendChart) trendChart.destroy();
  trendChart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      ...chartBaseOptions(),
      scales: chartAxisOptions({ yMin: 0, yMax: 1 })
    }
  });
}

function getRegionalCounts(statusType) {
  const counts = { EMEA: 0, AMER: 0, APAC: 0 };
  state.casesData.cases.forEach((c) => {
    const failed = state.capability === 'ALL'
      ? c.metrics.thresholdStatus !== 'Green'
      : c.capabilityMetrics[state.capability].status !== 'Green';
    if (statusType === 'all') counts[c.case.region] += 1;
    if (statusType === 'failed' && failed) counts[c.case.region] += 1;
  });
  return counts;
}

function getCountryCounts(statusType, region) {
  const counts = {};
  state.casesData.cases
    .filter((c) => c.case.region === region)
    .forEach((c) => {
      if (!counts[c.case.countryCode]) counts[c.case.countryCode] = 0;
      const failed = state.capability === 'ALL'
        ? c.metrics.thresholdStatus !== 'Green'
        : c.capabilityMetrics[state.capability].status !== 'Green';
      if (statusType === 'all') counts[c.case.countryCode] += 1;
      if (statusType === 'failed' && failed) counts[c.case.countryCode] += 1;
    });
  return counts;
}

function renderRegionalPieChart() {
  const ctx = document.getElementById('regionalPieChart');
  let labels = ['EMEA', 'AMER', 'APAC'];
  let allCounts = getRegionalCounts('all');
  let failedCounts = getRegionalCounts('failed');
  const showingCountryView = state.region !== 'GLOBAL';

  if (showingCountryView) {
    allCounts = getCountryCounts('all', state.region);
    failedCounts = getCountryCounts('failed', state.region);
    labels = Object.keys(allCounts).sort();
  }

  if (regionalPieChart) regionalPieChart.destroy();
  regionalPieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          label: 'Cases Worked',
          data: labels.map((r) => allCounts[r]),
          backgroundColor: ['#bfc9d1', '#eaefef', '#25343f', '#bfc9d1', '#eaefef'],
          borderWidth: 1
        },
        {
          label: 'Failed Threshold',
          data: labels.map((r) => failedCounts[r]),
          backgroundColor: ['#ff9b51', '#d97637', '#25343f', '#ff9b51', '#d97637'],
          borderWidth: 1
        }
      ]
    },
    options: {
      ...chartBaseOptions(),
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: cssVar('--ink') }
        },
        tooltip: { mode: 'index', intersect: false }
      },
      onClick: (_evt, elements) => {
        if (!elements.length) return;
        const idx = elements[0].index;
        const clicked = labels[idx];
        if (showingCountryView) {
          const countryFilter = document.getElementById('countryFilter');
          countryFilter.value = clicked;
          state.country = clicked;
          rerender();
          renderDiagnostic({
            title: `Country focus: ${clicked}`,
            why: `${failedCounts[clicked] || 0} failed-threshold cases are currently in ${clicked}.`,
            action: 'Review local operating context and prioritize remediation for failing cases in this country.',
            badges: [`Cases worked: ${allCounts[clicked] || 0}`, `Failed: ${failedCounts[clicked] || 0}`]
          });
          return;
        }

        document.getElementById('regionFilter').value = clicked;
        state.region = clicked;
        state.country = 'ALL';
        populateCountryFilterOptions();
        rerender();
        renderDiagnostic({
          title: `Regional focus: ${clicked}`,
          why: `${failedCounts[clicked]} failed-threshold cases are currently in ${clicked}.`,
          action: 'Prioritize remediation for top failing metrics in this region and validate local policy alignment.',
          badges: [`Cases worked: ${allCounts[clicked]}`, `Failed: ${failedCounts[clicked]}`]
        });
      }
    }
  });
}

function getMetricProblemSummary(cases) {
  const summary = {};
  const activeMetrics = CAPABILITY_METRICS[state.capability];
  activeMetrics.forEach((m) => {
    summary[m] = { red: 0, amber: 0, totalFailed: 0 };
  });

  cases.forEach((c) => {
    activeMetrics.forEach((m) => {
      const st = classifyMetric(m, c.metrics[m]);
      if (st === 'Red') {
        summary[m].red += 1;
        summary[m].totalFailed += 1;
      }
      if (st === 'Amber') {
        summary[m].amber += 1;
        summary[m].totalFailed += 1;
      }
    });
  });

  return summary;
}

function generateTopIssues(filteredCases) {
  const series = getLast4WeekSeries();
  const regionKey = state.country !== 'ALL' ? state.country : state.region;
  const metricSummary = getMetricProblemSummary(filteredCases);

  const issueCandidates = [
    {
      id: 'issue-red-rate',
      title: 'Red threshold rate remained elevated',
      score: average(series.map((d) => d.regions[regionKey].redRate)),
      detail: `Average red-rate across 4 weeks is ${percent(average(series.map((d) => d.regions[regionKey].redRate)))}.`
    },
    {
      id: 'issue-completeness',
      title: 'Completeness failures are persistent',
      score: metricSummary.completeness ? metricSummary.completeness.totalFailed : 0,
      detail: `${metricSummary.completeness ? metricSummary.completeness.totalFailed : 0} cases are below completeness target in this view.`
    },
    {
      id: 'issue-accuracy',
      title: 'Accuracy exceptions are too frequent',
      score: metricSummary.accuracy ? metricSummary.accuracy.totalFailed : 0,
      detail: `${metricSummary.accuracy ? metricSummary.accuracy.totalFailed : 0} cases require fact verification intervention.`
    },
    {
      id: 'issue-reliance',
      title: 'Reliance instability impacts trust',
      score: metricSummary.reliance ? metricSummary.reliance.totalFailed : 0,
      detail: `${metricSummary.reliance ? metricSummary.reliance.totalFailed : 0} cases are not reliable enough for straight-through progression.`
    },
    {
      id: 'issue-bias-toxicity',
      title: 'Bias and toxicity spikes need stronger controls',
      score: (metricSummary.bias ? metricSummary.bias.red : 0) + (metricSummary.toxicity ? metricSummary.toxicity.red : 0),
      detail: `${(metricSummary.bias ? metricSummary.bias.red : 0) + (metricSummary.toxicity ? metricSummary.toxicity.red : 0)} high-severity fairness/safety breaches observed.`
    }
  ];

  issueCandidates.sort((a, b) => b.score - a.score);
  return issueCandidates.slice(0, 5);
}

function renderTopIssues(filteredCases) {
  const issueList = generateTopIssues(filteredCases);
  const container = document.getElementById('topIssues');
  const actionBody = document.getElementById('actionPlanBody');

  container.innerHTML = issueList
    .map((issue, idx) => {
      const activeClass = state.selectedIssueId === issue.id ? 'active' : '';
      return `<article class="issue-card ${activeClass}" data-issue-id="${issue.id}">
        <div class="issue-rank">Top ${idx + 1}</div>
        <strong>${issue.title}</strong>
        <p>${issue.detail}</p>
      </article>`;
    })
    .join('');

  const actionRows = [
    { issue: 'Red threshold rate remained elevated', metric: 'reliance' },
    { issue: 'Completeness failures are persistent', metric: 'completeness' },
    { issue: 'Accuracy exceptions are too frequent', metric: 'accuracy' },
    { issue: 'Reliance instability impacts trust', metric: 'reliance' },
    { issue: 'Bias and toxicity spikes need stronger controls', metric: 'bias' }
  ];

  actionBody.innerHTML = actionRows
    .map((a) => {
      const pb = DIAGNOSTIC_PLAYBOOK[a.metric];
      return `<tr>
        <td>${a.issue}</td>
        <td>${pb.action}</td>
        <td>${pb.owner}</td>
        <td>${pb.sla}</td>
      </tr>`;
    })
    .join('');

  container.querySelectorAll('.issue-card').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedIssueId = el.dataset.issueId;
      container.querySelectorAll('.issue-card').forEach((c) => c.classList.remove('active'));
      el.classList.add('active');

      const issue = issueList.find((i) => i.id === state.selectedIssueId);
      renderDiagnostic({
        title: issue.title,
        why: issue.detail,
        action: 'Escalate to the listed owner and track completion against SLA in the action plan table.',
        badges: [
          `Region scope: ${state.region}`,
          `Country scope: ${state.country}`,
          `Capability: ${CAPABILITY_LABELS[state.capability]}`,
          `Filter: ${state.statusFilter}`
        ]
      });
    });
  });

  if (!state.selectedIssueId && issueList.length) {
    state.selectedIssueId = issueList[0].id;
    const pb = DIAGNOSTIC_PLAYBOOK.completeness;
    renderDiagnostic({
      title: issueList[0].title,
      why: issueList[0].detail,
      action: pb.action,
      badges: [`Owner: ${pb.owner}`, `SLA: ${pb.sla}`]
    });
  }
}

function renderMetricCharts(filteredCases) {
  const summary = getMetricProblemSummary(filteredCases);
  const activeMetrics = CAPABILITY_METRICS[state.capability];
  const labels = activeMetrics.map((m) => METRIC_LABELS[m]);
  const failureCounts = activeMetrics.map((m) => summary[m].totalFailed);
  const redCounts = activeMetrics.map((m) => summary[m].red);

  const failureCtx = document.getElementById('metricFailureChart');
  if (metricFailureChart) metricFailureChart.destroy();
  metricFailureChart = new Chart(failureCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Failed Cases',
          data: failureCounts,
          backgroundColor: activeMetrics.map((m) => COLORS[m])
        }
      ]
    },
    options: {
      ...chartBaseOptions(),
      plugins: { legend: { display: false } },
      scales: chartAxisOptions(),
      onClick: (_evt, elements) => {
        if (!elements.length) return;
        const metric = activeMetrics[elements[0].index];
        state.selectedMetric = metric;
        renderProblemCasesTable(filteredCases);
        const pb = DIAGNOSTIC_PLAYBOOK[metric];
        renderDiagnostic({
          title: `${METRIC_LABELS[metric]} failure diagnostics`,
          why: `${summary[metric].totalFailed} cases failed in the current filter, including ${summary[metric].red} high-severity cases.`,
          action: pb.action,
          badges: [`Owner: ${pb.owner}`, `SLA: ${pb.sla}`]
        });
      }
    }
  });

  const severityCtx = document.getElementById('metricSeverityChart');
  if (metricSeverityChart) metricSeverityChart.destroy();
  metricSeverityChart = new Chart(severityCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Red failures',
          data: redCounts,
          backgroundColor: '#b42318'
        },
        {
          label: 'Amber failures',
          data: activeMetrics.map((m) => summary[m].amber),
          backgroundColor: '#db7c26'
        }
      ]
    },
    options: {
      ...chartBaseOptions(),
      scales: chartAxisOptions({ stacked: true })
    }
  });
}

function primaryFailingMetric(caseObj) {
  const activeMetrics = CAPABILITY_METRICS[state.capability];
  const failing = activeMetrics
    .map((m) => ({ metric: m, status: classifyMetric(m, caseObj.metrics[m]) }))
    .filter((x) => x.status !== 'Green')
    .sort((a, b) => {
      const rank = { Red: 2, Amber: 1 };
      return rank[b.status] - rank[a.status];
    });

  return failing.length ? failing[0].metric : null;
}

function renderProblemCasesTable(filteredCases) {
  const tbody = document.getElementById('problemCaseBody');
  const statusForCase = (c) => {
    if (state.capability !== 'ALL') {
      return c.capabilityMetrics[state.capability].status;
    }
    return c.metrics.thresholdStatus;
  };

  const rows = filteredCases
    .filter((c) => statusForCase(c) !== 'Green')
    .map((c) => {
      const primary = primaryFailingMetric(c);
      const pb = primary ? DIAGNOSTIC_PLAYBOOK[primary] : null;
      return { caseObj: c, primary, pb };
    })
    .filter((r) => {
      if (!state.selectedMetric) return true;
      return r.primary === state.selectedMetric;
    })
    .sort((a, b) => {
      const rank = { Red: 2, Amber: 1, Green: 0 };
      return rank[statusForCase(b.caseObj)] - rank[statusForCase(a.caseObj)];
    });

  tbody.innerHTML = rows
    .slice(0, 40)
    .map((r) => {
      const primaryLabel = r.primary ? METRIC_LABELS[r.primary] : 'n/a';
      const capabilityLabel = CAPABILITY_LABELS[state.capability === 'ALL' ? 'ALL' : state.capability];
      const effectiveStatus = statusForCase(r.caseObj);
      return `<tr class="problem-row" data-case-id="${r.caseObj.case.id}" data-metric="${r.primary || ''}">
        <td>${r.caseObj.case.id}</td>
        <td>${r.caseObj.case.region}</td>
        <td>${r.caseObj.case.countryCode}</td>
        <td>${capabilityLabel}</td>
        <td class="status ${effectiveStatus}">${effectiveStatus}</td>
        <td>${primaryLabel}</td>
        <td>${r.pb ? r.pb.why : 'No major failure detected.'}</td>
        <td>${r.pb ? r.pb.action : 'Monitor'}</td>
      </tr>`;
    })
    .join('');

  tbody.querySelectorAll('.problem-row').forEach((row) => {
    row.addEventListener('click', () => {
      const caseId = row.dataset.caseId;
      const metric = row.dataset.metric;
      const caseObj = filteredCases.find((c) => c.case.id === caseId);
      const pb = metric ? DIAGNOSTIC_PLAYBOOK[metric] : null;
      renderDiagnostic({
        title: `Case deep dive: ${caseId}`,
        why: pb ? pb.why : 'No major metric failure found for selected case.',
        action: pb ? pb.action : 'Continue monitoring.',
        badges: [
          `Region: ${caseObj.case.region}`,
          `Country: ${caseObj.case.countryCode}`,
          `Typology: ${caseObj.case.riskTypology}`,
          `Threshold: ${statusForCase(caseObj)}`,
          `Capability: ${CAPABILITY_LABELS[state.capability]}`,
          pb ? `Owner: ${pb.owner}` : 'Owner: n/a'
        ]
      });
    });
  });
}

function renderDiagnostic(payload) {
  const node = document.getElementById('diagnosticDetails');
  const badgeHtml = (payload.badges || []).map((b) => `<span class="inline-badge">${b}</span>`).join('');
  node.innerHTML = `
    <h3>${payload.title}</h3>
    <p><strong>Why this is a problem:</strong> ${payload.why}</p>
    <p><strong>What needs to be done:</strong> ${payload.action}</p>
    <div>${badgeHtml}</div>
  `;
}

function ensureTableControls(config) {
  const tools = document.getElementById(config.toolsId);
  if (!tools || tools.dataset.initialized === 'true') return;

  tools.innerHTML = `
    <input id="${config.tableId}-search" type="text" placeholder="Search table..." />
    <select id="${config.tableId}-filter">
      <option value="ALL">All ${config.filterLabel}</option>
    </select>
    <button id="${config.tableId}-clear" type="button">Clear</button>
    <span id="${config.tableId}-count" class="row-count"></span>
  `;

  const searchInput = document.getElementById(`${config.tableId}-search`);
  const filterSelect = document.getElementById(`${config.tableId}-filter`);
  const clearBtn = document.getElementById(`${config.tableId}-clear`);

  searchInput.addEventListener('input', () => {
    tableState[config.tableId].search = searchInput.value;
    applyTableFeatures(config);
  });

  filterSelect.addEventListener('change', () => {
    tableState[config.tableId].filterValue = filterSelect.value;
    applyTableFeatures(config);
  });

  clearBtn.addEventListener('click', () => {
    tableState[config.tableId] = { search: '', filterValue: 'ALL', sortColumn: null, sortDir: 1 };
    searchInput.value = '';
    filterSelect.value = 'ALL';
    applyTableFeatures(config);
  });

  tools.dataset.initialized = 'true';
}

function parseSortableValue(text) {
  const cleaned = text.trim().replace(/[,%]/g, '');
  const maybeNum = Number(cleaned);
  if (!Number.isNaN(maybeNum) && cleaned !== '') return maybeNum;
  return text.trim().toLowerCase();
}

function applyTableFeatures(config) {
  const table = document.getElementById(config.tableId);
  if (!table) return;
  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  ensureTableControls(config);

  const headerCells = Array.from(table.querySelectorAll('thead th'));
  headerCells.forEach((th, idx) => {
    th.classList.add('sortable');
    if (!th.dataset.sortBound) {
      th.addEventListener('click', () => {
        const stateForTable = tableState[config.tableId];
        if (stateForTable.sortColumn === idx) {
          stateForTable.sortDir *= -1;
        } else {
          stateForTable.sortColumn = idx;
          stateForTable.sortDir = 1;
        }
        applyTableFeatures(config);
      });
      th.dataset.sortBound = 'true';
    }
  });

  const rows = Array.from(tbody.querySelectorAll('tr'));
  const stateForTable = tableState[config.tableId];
  const searchTerm = stateForTable.search.trim().toLowerCase();

  const filterSelect = document.getElementById(`${config.tableId}-filter`);
  const currentFilterValue = stateForTable.filterValue;

  const uniqueFilterValues = Array.from(
    new Set(
      rows
        .map((row) => row.cells[config.filterColumnIndex]?.textContent.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  if (filterSelect) {
    filterSelect.innerHTML = `<option value="ALL">All ${config.filterLabel}</option>${uniqueFilterValues
      .map((v) => `<option value="${v}">${v}</option>`)
      .join('')}`;
    filterSelect.value = uniqueFilterValues.includes(currentFilterValue) ? currentFilterValue : 'ALL';
    stateForTable.filterValue = filterSelect.value;
  }

  let workingRows = rows.filter((row) => {
    const text = row.textContent.toLowerCase();
    const matchesSearch = !searchTerm || text.includes(searchTerm);
    const filterCell = row.cells[config.filterColumnIndex]?.textContent.trim() || '';
    const matchesFilter = stateForTable.filterValue === 'ALL' || filterCell === stateForTable.filterValue;
    return matchesSearch && matchesFilter;
  });

  if (stateForTable.sortColumn !== null) {
    const col = stateForTable.sortColumn;
    const dir = stateForTable.sortDir;
    workingRows = workingRows.sort((a, b) => {
      const av = parseSortableValue(a.cells[col]?.textContent || '');
      const bv = parseSortableValue(b.cells[col]?.textContent || '');
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }

  rows.forEach((row) => {
    row.style.display = 'none';
  });
  workingRows.forEach((row) => {
    row.style.display = '';
    tbody.appendChild(row);
  });

  const countNode = document.getElementById(`${config.tableId}-count`);
  if (countNode) {
    countNode.textContent = `${workingRows.length}/${rows.length} rows`;
  }
}

function applyAllTableFeatures() {
  applyTableFeatures({
    tableId: 'actionPlanTable',
    toolsId: 'actionPlanTools',
    filterColumnIndex: 2,
    filterLabel: 'Owners'
  });

  applyTableFeatures({
    tableId: 'problemCaseTable',
    toolsId: 'problemCaseTools',
    filterColumnIndex: 4,
    filterLabel: 'Statuses'
  });
}

function bindFilters() {
  const themeToggle = document.getElementById('themeToggle');
  const densityToggle = document.getElementById('densityToggle');
  const regionFilter = document.getElementById('regionFilter');
  const countryFilter = document.getElementById('countryFilter');
  const capabilityFilter = document.getElementById('capabilityFilter');
  const statusFilter = document.getElementById('statusFilter');

  themeToggle.addEventListener('click', () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    rerender();
  });

  densityToggle.addEventListener('click', () => {
    const next = state.density === 'compact' ? 'cozy' : 'compact';
    applyDensity(next);
    rerender();
  });

  regionFilter.addEventListener('change', () => {
    state.region = regionFilter.value;
    state.country = 'ALL';
    populateCountryFilterOptions();
    state.selectedMetric = null;
    state.selectedIssueId = null;
    rerender();
  });

  countryFilter.addEventListener('change', () => {
    state.country = countryFilter.value;
    state.selectedMetric = null;
    state.selectedIssueId = null;
    rerender();
  });

  capabilityFilter.addEventListener('change', () => {
    state.capability = capabilityFilter.value;
    state.selectedMetric = null;
    state.selectedIssueId = null;
    rerender();
  });

  statusFilter.addEventListener('change', () => {
    state.statusFilter = statusFilter.value;
    state.selectedMetric = null;
    state.selectedIssueId = null;
    rerender();
  });
}

function populateCountryFilterOptions() {
  const countryFilter = document.getElementById('countryFilter');
  const cases = state.casesData.cases;
  const scoped = state.region === 'GLOBAL'
    ? cases
    : cases.filter((c) => c.case.region === state.region);

  const unique = [...new Map(scoped.map((c) => [c.case.countryCode, c.case.country])).entries()]
    .sort((a, b) => a[0].localeCompare(b[0]));

  const options = ['<option value="ALL">All countries</option>']
    .concat(unique.map(([code, name]) => `<option value="${code}">${code} - ${name}</option>`));
  countryFilter.innerHTML = options.join('');
  countryFilter.value = 'ALL';
}

function rerender() {
  const layout = document.querySelector('.layout');
  if (layout) {
    layout.classList.add('layout-updating');
  }

  const filteredCases = getFilteredCases();
  renderKpis(filteredCases);
  renderTrendChart();
  renderRegionalPieChart();
  renderTopIssues(filteredCases);
  renderMetricCharts(filteredCases);
  renderProblemCasesTable(filteredCases);
  applyAllTableFeatures();

  if (layout) {
    requestAnimationFrame(() => layout.classList.remove('layout-updating'));
  }
}

async function init() {
  try {
    initTheme();
    initPresentation();
    const [casesData, tsData] = await loadData();
    state.casesData = casesData;
    state.tsData = tsData;

    populateCountryFilterOptions();
    bindFilters();
    rerender();
  } catch (err) {
    document.body.innerHTML = `<pre style="padding:16px;color:#b91c1c;">${err.message}</pre>`;
  }
}

init();
