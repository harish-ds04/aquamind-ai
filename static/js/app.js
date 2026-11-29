/**
 * AquaMind AI - Client Application Logic & State Controller
 * Enterprise Water Intelligence Platform
 */

// Application State
const AppState = {
  currentView: 'overview',
  timeframe: '7D',
  metrics: {
    total_consumption_litres: 142850.0,
    daily_average_litres: 142850.0,
    abnormal_readings_count: 2,
    active_alerts_count: 1,
    estimated_wastage_litres: 3420.0,
    efficiency_percentage: 82,
    daily_quota_litres: 175000,
    last_updated: 'Just now'
  },
  nodes: [],
  readings: [],
  anomalies: [],
  alerts: [],
  activity: [],
  chartData: null,
  charts: {}
};

// API Client Helper with In-Memory Bulletproof Client-Side Fallback
const API = {
  async get(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn(`API GET ${url} fallback triggered:`, e);
      return MockBackend.handleGet(url);
    }
  },
  async post(url, data) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn(`API POST ${url} fallback triggered:`, e);
      return MockBackend.handlePost(url, data);
    }
  }
};

// Client-side fallback mock backend (ensures prototype works even if opened as static file)
const MockBackend = {
  handleGet(url) {
    if (url.includes('/api/metrics')) return AppState.metrics;
    if (url.includes('/api/nodes')) return [
      { id: 'Tank A', name: 'Tank A (North Academic)', latest_consumption: 4210.0, unit: 'L/hr', mean_baseline: 4200.0, status: 'NORMAL', level: '76%' },
      { id: 'Tank B', name: 'Tank B (South Labs)', latest_consumption: 8940.0, unit: 'L/hr', mean_baseline: 6100.0, status: 'WARNING', level: '68%' },
      { id: 'Tank C', name: 'Tank C (Hostels & Dining)', latest_consumption: 8420.0, unit: 'L/hr', mean_baseline: 8400.0, status: 'NORMAL', level: '82%' },
      { id: 'Main Pipeline', name: 'Main Pipeline Header', latest_consumption: 22450.0, unit: 'L/hr', mean_baseline: 22500.0, status: 'NORMAL', level: 'Nominal Flow' }
    ];
    if (url.includes('/api/readings')) return AppState.readings;
    if (url.includes('/api/anomalies')) return AppState.anomalies;
    if (url.includes('/api/alerts')) return AppState.alerts;
    if (url.includes('/api/activity')) return AppState.activity;
    if (url.includes('/api/chart')) {
      return {
        timeframe: '7D',
        labels: ['Mon 17', 'Tue 18', 'Wed 19', 'Thu 20', 'Fri 21', 'Sat 22', 'Sun 23'],
        actual: [142500, 138900, 149800, 143100, 168400, 137800, 145920],
        baseline: [141000, 139500, 144200, 142000, 146100, 138000, 142850],
        anomalies: [null, null, null, null, 168400, null, null]
      };
    }
    if (url.includes('/api/analytics')) {
      return {
        location_distribution: [
          { location: "Tank A (Hostels)", percentage: 17.5 },
          { location: "Tank B (Labs & Mech)", percentage: 25.4 },
          { location: "Tank C (Residential/Dining)", percentage: 35.1 },
          { location: "Main Pipeline (Direct Inflow)", percentage: 22.0 }
        ],
        weekly_comparison: {
          days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          current_week: [142000, 139000, 149000, 143500, 168000, 137000, 145000],
          previous_week: [141000, 140500, 143000, 142000, 144500, 139000, 141200]
        },
        future_forecast: {
          days: ["+1 Day", "+2 Days", "+3 Days", "+4 Days", "+5 Days", "+6 Days", "+7 Days"],
          predicted_consumption: [143500, 144100, 142800, 141900, 146200, 138500, 143000],
          upper_bound: [148500, 149200, 147800, 146900, 151500, 143500, 148000],
          lower_bound: [138500, 139000, 137800, 136900, 140900, 133500, 138000]
        }
      };
    }
    return null;
  },
  handlePost(url, data) {
    if (url.includes('/api/simulate')) {
      const isAbnormal = data.mode === 'abnormal';
      const loc = isAbnormal ? 'Tank B' : 'Tank A';
      const val = isAbnormal ? 10850.0 : 4210.0;
      const reading = {
        id: `RDG-${Math.floor(Math.random() * 8000 + 1000)}`,
        location: loc,
        consumption: val,
        unit: 'L/hr',
        timestamp: new Date().toLocaleTimeString(),
        classification: isAbnormal ? 'CRITICAL' : 'NORMAL',
        severity: isAbnormal ? 'critical' : 'normal',
        is_anomaly: isAbnormal,
        deviation_percent: isAbnormal ? 77.9 : 0.2
      };
      AppState.readings.unshift(reading);
      if (isAbnormal) {
        AppState.anomalies.unshift({
          id: `ANOM-${Math.floor(Math.random() * 800 + 100)}`,
          location: loc,
          consumption: val,
          baseline: 6100.0,
          deviation_litres: 4750.0,
          deviation_percent: 77.9,
          classification: 'CRITICAL',
          severity: 'critical',
          explanation: 'Surge detected: 77.9% above baseline. Physical inspection required.',
          recommendation: 'Inspect Tank B distribution valve.',
          possible_causes: ['Underground pipe rupture', 'Stuck float valve', 'Sensor drift'],
          timestamp: new Date().toLocaleTimeString()
        });
        AppState.alerts.unshift({
          id: `ALT-${Math.floor(Math.random() * 800 + 100)}`,
          location: loc,
          status: 'ACTIVE',
          severity: 'critical',
          explanation: 'Surge detected: 77.9% above baseline.',
          recommendation: 'Inspect Tank B distribution valve.',
          timestamp: new Date().toLocaleTimeString()
        });
      }
      return { reading };
    }
    if (url.includes('/api/readings')) {
      const val = parseFloat(data.consumption);
      const isAnom = val > 7500;
      const reading = {
        id: `RDG-${Math.floor(Math.random() * 8000 + 1000)}`,
        location: data.location || 'Tank A',
        consumption: val,
        unit: 'L/hr',
        timestamp: new Date().toLocaleTimeString(),
        classification: isAnom ? 'CRITICAL' : 'NORMAL',
        severity: isAnom ? 'critical' : 'normal',
        is_anomaly: isAnom,
        deviation_percent: isAnom ? 65.0 : 1.5
      };
      AppState.readings.unshift(reading);
      return { reading };
    }
    if (url.includes('/acknowledge')) return { status: 'ACKNOWLEDGED' };
    if (url.includes('/resolve')) return { status: 'RESOLVED' };
    if (url.includes('/reset')) return { message: 'Reset' };
    return { ok: true };
  }
};

// Notification Toast
function showToast(title, message, type = 'info') {
  const toast = document.getElementById('toastNotice');
  const titleEl = document.getElementById('toastTitle');
  const msgEl = document.getElementById('toastMsg');
  const dotEl = document.getElementById('toastDot');

  titleEl.textContent = title;
  msgEl.textContent = message;

  if (type === 'critical') {
    dotEl.style.backgroundColor = 'var(--status-critical)';
  } else if (type === 'warning') {
    dotEl.style.backgroundColor = 'var(--status-warning)';
  } else if (type === 'success') {
    dotEl.style.backgroundColor = 'var(--status-success)';
  } else {
    dotEl.style.backgroundColor = 'var(--accent-water)';
  }

  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 4200);
}

// Format numbers
function formatNum(num) {
  if (num === null || num === undefined) return '0';
  return Number(num).toLocaleString('en-US', { maximumFractionDigits: 1 });
}

// Router and View Switcher
function setupRouter() {
  const navItems = document.querySelectorAll('.nav-item');
  const views = document.querySelectorAll('.view-section');

  function navigateTo(targetView) {
    views.forEach(v => {
      v.classList.remove('active');
      if (v.id === `view-${targetView}`) {
        v.classList.add('active');
      }
    });

    navItems.forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-view') === targetView) {
        item.classList.add('active');
      }
    });

    AppState.currentView = targetView;
    window.location.hash = targetView;

    // Trigger chart resize / update on view activate
    if (targetView === 'overview') {
      setTimeout(() => renderHeroChart(), 50);
    } else if (targetView === 'analytics') {
      setTimeout(() => renderAnalyticsCharts(), 50);
    }

    // Close mobile sidebar if open
    document.querySelector('.sidebar').classList.remove('open');
  }

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const view = item.getAttribute('data-view');
      if (view) navigateTo(view);
    });
  });

  // Handle URL hash changes
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '') || 'overview';
    navigateTo(hash);
  });

  const initialHash = window.location.hash.replace('#', '') || 'overview';
  navigateTo(initialHash);
}

// Initialize Application Data
async function loadAllData() {
  const [metrics, nodes, readings, anomalies, alerts, activity, chart] = await Promise.all([
    API.get('/api/metrics'),
    API.get('/api/nodes'),
    API.get('/api/readings?limit=60'),
    API.get('/api/anomalies'),
    API.get('/api/alerts'),
    API.get('/api/activity'),
    API.get(`/api/chart?timeframe=${AppState.timeframe}`)
  ]);

  if (metrics) AppState.metrics = metrics;
  if (nodes) AppState.nodes = nodes;
  if (readings) AppState.readings = readings;
  if (anomalies) AppState.anomalies = anomalies;
  if (alerts) AppState.alerts = alerts;
  if (activity) AppState.activity = activity;
  if (chart) AppState.chartData = chart;

  updateAllViews();
}

// Update all UI elements based on state
function updateAllViews() {
  updateMetricsDisplay();
  updateHeroChart();
  renderRecentEvents();
  renderWaterMonitoringView();
  renderAnomalyView();
  renderAlertsView();
  updateSidebarBadges();
  updateConservationGauge();
}

// Sidebar badge counts
function updateSidebarBadges() {
  const alertBadge = document.getElementById('sidebarAlertBadge');
  const anomalyBadge = document.getElementById('sidebarAnomalyBadge');
  
  const activeAlerts = AppState.alerts.filter(a => a.status === 'ACTIVE' || a.status === 'ACKNOWLEDGED').length;
  const anomaliesCount = AppState.anomalies.length;

  if (alertBadge) {
    alertBadge.textContent = activeAlerts;
    alertBadge.style.display = activeAlerts > 0 ? 'inline-block' : 'none';
  }

  if (anomalyBadge) {
    anomalyBadge.textContent = anomaliesCount;
    anomalyBadge.style.display = anomaliesCount > 0 ? 'inline-block' : 'none';
  }
}

// Update High-Level Metric Indicators
function updateMetricsDisplay() {
  const totalEl = document.getElementById('metricTotalConsumption');
  const dailyAvgEl = document.getElementById('metricDailyAvg');
  const abnormalCountEl = document.getElementById('metricAbnormalCount');
  const activeAlertsEl = document.getElementById('metricActiveAlerts');
  const wastageEl = document.getElementById('metricEstimatedWastage');
  const lastUpdatedEl = document.getElementById('lastUpdatedTimestamp');

  if (totalEl) totalEl.textContent = formatNum(AppState.metrics.total_consumption_litres);
  if (dailyAvgEl) dailyAvgEl.textContent = formatNum(AppState.metrics.daily_average_litres);
  if (abnormalCountEl) abnormalCountEl.textContent = AppState.metrics.abnormal_readings_count;
  if (activeAlertsEl) activeAlertsEl.textContent = AppState.metrics.active_alerts_count;
  if (wastageEl) wastageEl.textContent = formatNum(AppState.metrics.estimated_wastage_litres) + ' L';
  if (lastUpdatedEl) lastUpdatedEl.textContent = AppState.metrics.last_updated || 'Live';
}

// Update Circular Conservation Gauge (Matches 74% monthly budget gauge in reference)
function updateConservationGauge() {
  const pct = AppState.metrics.efficiency_percentage || 82;
  const gaugePctEl = document.getElementById('gaugePercentVal');
  const gaugeFillEl = document.getElementById('gaugeCircleFill');
  const gaugeSpentEl = document.getElementById('gaugeSpentLitres');

  if (gaugePctEl) gaugePctEl.textContent = `${pct}%`;
  if (gaugeSpentEl) {
    gaugeSpentEl.textContent = `${formatNum(AppState.metrics.total_consumption_litres)} of ${formatNum(AppState.metrics.daily_quota_litres)} L target`;
  }

  if (gaugeFillEl) {
    // Circumference = 2 * PI * r = 2 * 3.14159 * 60 = 377
    const circumference = 377;
    const offset = circumference - (circumference * (pct / 100));
    gaugeFillEl.style.strokeDashoffset = offset;
  }
}

// Render Recent Monitoring Events List
function renderRecentEvents() {
  const container = document.getElementById('recentEventsList');
  if (!container) return;

  const readings = AppState.readings.slice(0, 6);
  if (readings.length === 0) {
    container.innerHTML = `<div style="padding: 16px; color: var(--text-muted); text-align: center;">No readings recorded yet.</div>`;
    return;
  }

  container.innerHTML = readings.map(r => {
    const isAnomaly = r.is_anomaly;
    const badgeClass = r.severity || 'normal';
    const iconClass = isAnomaly ? (r.severity === 'critical' ? 'critical' : 'warning') : 'normal';

    return `
      <div class="event-row">
        <div class="event-left">
          <div class="event-icon-badge ${iconClass}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
            </svg>
          </div>
          <div class="event-meta">
            <span class="event-location">${r.location}</span>
            <span class="event-subtitle">${r.timestamp.split(' ')[1] || r.timestamp} &bull; ${r.id}</span>
          </div>
        </div>
        <div class="event-right">
          <span class="event-reading-val mono-num">${formatNum(r.consumption)} L</span>
          <span class="status-badge ${badgeClass}">${r.classification}</span>
        </div>
      </div>
    `;
  }).join('');
}

// Render Water Monitoring Page (Nodes + Full Filterable Table)
function renderWaterMonitoringView() {
  // Render node cards
  const nodesGrid = document.getElementById('monitoringNodesGrid');
  if (nodesGrid && AppState.nodes.length > 0) {
    nodesGrid.innerHTML = AppState.nodes.map(node => {
      const isCritical = node.status === 'CRITICAL';
      const isWarning = node.status === 'WARNING';
      const badgeClass = isCritical ? 'critical' : (isWarning ? 'warning' : 'normal');

      return `
        <div class="node-stat-card">
          <div class="node-stat-top">
            <span class="node-stat-name">${node.id}</span>
            <span class="status-badge ${badgeClass}">${node.status}</span>
          </div>
          <div class="node-stat-val mono-num">${formatNum(node.latest_consumption)} <span style="font-size: 11px; font-weight: 400; color: var(--text-secondary);">${node.unit}</span></div>
          <div class="node-stat-range">
            <span>Baseline: ${formatNum(node.mean_baseline)} L</span>
            <span class="mono-num">${node.level}</span>
          </div>
          <div class="node-stat-bar">
            <div class="node-stat-fill" style="width: ${node.status === 'CRITICAL' ? '92%' : '65%'}; background-color: ${node.status === 'CRITICAL' ? 'var(--status-critical)' : 'var(--accent-water)'};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Filter and render table
  applyReadingsFilter();
}

function applyReadingsFilter() {
  const tableBody = document.getElementById('readingsTableBody');
  const locFilter = document.getElementById('readingsLocFilter')?.value || 'all';
  const statusFilter = document.getElementById('readingsStatusFilter')?.value || 'all';
  const searchFilter = document.getElementById('readingsSearchInput')?.value.toLowerCase() || '';

  if (!tableBody) return;

  let filtered = AppState.readings;

  if (locFilter !== 'all') {
    filtered = filtered.filter(r => r.location.toLowerCase() === locFilter.toLowerCase());
  }
  if (statusFilter !== 'all') {
    filtered = filtered.filter(r => r.classification.toLowerCase() === statusFilter.toLowerCase());
  }
  if (searchFilter) {
    filtered = filtered.filter(r => 
      r.id.toLowerCase().includes(searchFilter) ||
      r.location.toLowerCase().includes(searchFilter) ||
      r.timestamp.toLowerCase().includes(searchFilter)
    );
  }

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">No matching water readings found.</td></tr>`;
    return;
  }

  tableBody.innerHTML = filtered.slice(0, 40).map(r => {
    const badgeClass = r.severity || 'normal';
    const deviationStr = r.deviation_percent > 0 ? `+${r.deviation_percent}%` : `${r.deviation_percent}%`;

    return `
      <tr>
        <td class="mono-num" style="color: var(--accent-water); font-size: 12px;">${r.id}</td>
        <td><strong>${r.location}</strong></td>
        <td class="mono-num">${formatNum(r.consumption)} L/hr</td>
        <td class="mono-num" style="color: var(--text-secondary); font-size: 12px;">${r.timestamp}</td>
        <td class="mono-num" style="color: ${r.is_anomaly ? 'var(--status-critical)' : 'var(--text-muted)'};">${r.is_anomaly ? deviationStr : '0.0%'}</td>
        <td><span class="status-badge ${badgeClass}">${r.classification}</span></td>
      </tr>
    `;
  }).join('');
}

// Render AI Anomaly Detection View
function renderAnomalyView() {
  const container = document.getElementById('anomaliesGrid');
  if (!container) return;

  if (AppState.anomalies.length === 0) {
    container.innerHTML = `
      <div class="panel-card" style="text-align: center; padding: 40px; color: var(--text-muted);">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 8px; color: var(--status-success);">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <p style="font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Anomalies Detected</p>
        <p style="font-size: 12px;">All campus telemetry readings are currently within normal baseline thresholds.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = AppState.anomalies.map(anom => {
    const isCritical = anom.severity === 'critical';
    const badgeClass = isCritical ? 'critical' : 'warning';

    const causesHtml = (anom.possible_causes || []).map(c => `
      <span class="cause-chip">${c}</span>
    `).join('');

    return `
      <div class="anomaly-item-card">
        <div class="anomaly-item-header">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="anomaly-id-tag">${anom.id}</span>
            <span style="font-size: 13px; font-weight: 600; color: var(--text-primary);">${anom.location}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="mono-num" style="font-size: 11px; color: var(--text-secondary);">${anom.timestamp}</span>
            <span class="status-badge ${badgeClass}">${anom.classification}</span>
          </div>
        </div>

        <div class="anomaly-metrics-grid">
          <div class="anomaly-metric-cell">
            <span class="telemetry-item-label">Observed Reading</span>
            <span class="mono-num" style="font-size: 14px; font-weight: 600; color: var(--text-primary);">${formatNum(anom.consumption)} L/hr</span>
          </div>
          <div class="anomaly-metric-cell">
            <span class="telemetry-item-label">Historical Baseline</span>
            <span class="mono-num" style="font-size: 14px; color: var(--text-secondary);">${formatNum(anom.baseline)} L/hr</span>
          </div>
          <div class="anomaly-metric-cell">
            <span class="telemetry-item-label">Deviation</span>
            <span class="mono-num" style="font-size: 14px; font-weight: 600; color: ${isCritical ? 'var(--status-critical)' : 'var(--status-warning)'};">+${anom.deviation_percent}%</span>
          </div>
          <div class="anomaly-metric-cell">
            <span class="telemetry-item-label">Excess Flow</span>
            <span class="mono-num" style="font-size: 14px; color: var(--text-primary);">+${formatNum(anom.deviation_litres)} L</span>
          </div>
        </div>

        <div class="anomaly-explanation-block">
          <div style="font-weight: 600; margin-bottom: 3px; font-size: 12px; color: var(--accent-water);">AI Explanation & Analysis:</div>
          <div>${anom.explanation}</div>
          <div style="margin-top: 8px; font-weight: 600; font-size: 11px; text-transform: uppercase; color: var(--text-secondary); letter-spacing: 0.05em;">Possible Physical Causes:</div>
          <div class="causes-chips-row">${causesHtml}</div>
          <div style="margin-top: 10px; font-size: 12px; color: var(--text-primary); border-top: 1px solid var(--border-subtle); padding-top: 8px;">
            <strong style="color: var(--accent-water);">Recommended Action:</strong> ${anom.recommendation}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Render Alerts and Maintenance View
function renderAlertsView() {
  const container = document.getElementById('alertsListContainer');
  const statusFilter = document.getElementById('alertStatusFilter')?.value || 'all';
  const searchFilter = document.getElementById('alertSearchInput')?.value.toLowerCase() || '';

  if (!container) return;

  let filtered = AppState.alerts;
  if (statusFilter !== 'all') {
    filtered = filtered.filter(a => a.status.toLowerCase() === statusFilter.toLowerCase());
  }
  if (searchFilter) {
    filtered = filtered.filter(a =>
      a.id.toLowerCase().includes(searchFilter) ||
      a.location.toLowerCase().includes(searchFilter) ||
      a.explanation.toLowerCase().includes(searchFilter)
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="panel-card" style="text-align: center; padding: 40px; color: var(--text-muted);">
        <p style="font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No Alerts Matching Filter</p>
        <p style="font-size: 12px;">All campus alerts have been resolved or filter returned zero results.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(a => {
    const isResolved = a.status === 'RESOLVED';
    const isAck = a.status === 'ACKNOWLEDGED';
    const badgeClass = isResolved ? 'normal' : (a.severity === 'critical' ? 'critical' : 'warning');

    return `
      <div class="alert-row-card">
        <div class="alert-row-top">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="mono-num" style="font-weight: 600; font-size: 13px; color: var(--text-primary);">${a.id}</span>
            <span style="font-weight: 600; font-size: 14px;">${a.location}</span>
            <span class="status-badge ${badgeClass}">${a.status}</span>
          </div>
          <div class="alert-action-btns">
            ${!isResolved && !isAck ? `
              <button class="action-btn-sm" onclick="handleAcknowledgeAlert('${a.id}')">
                Acknowledge
              </button>
            ` : ''}
            ${!isResolved ? `
              <button class="action-btn-sm resolve-btn" onclick="openResolveModal('${a.id}')">
                Mark Completed
              </button>
            ` : `
              <span class="mono-num" style="font-size: 11px; color: var(--status-success);">Resolved &bull; Inspection Done</span>
            `}
          </div>
        </div>

        <div style="font-size: 13px; color: var(--text-primary); line-height: 1.5;">
          ${a.explanation}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-subtle); padding-top: 8px; font-size: 11px; color: var(--text-secondary);">
          <div>
            <strong style="color: var(--accent-water);">Directive:</strong> ${a.recommendation}
          </div>
          <div class="mono-num">${a.timestamp}</div>
        </div>

        ${isResolved && a.resolution_notes ? `
          <div style="font-size: 11px; color: var(--text-secondary); background: var(--bg-panel-secondary); padding: 6px 10px; border-radius: 4px;">
            <strong style="color: var(--status-success);">Resolution Log:</strong> ${a.resolution_notes} (${a.resolved_at})
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

// Alert Handlers
async function handleAcknowledgeAlert(alertId) {
  const res = await API.post(`/api/alerts/${alertId}/acknowledge`, {});
  if (res) {
    showToast('Alert Acknowledged', `Alert ${alertId} marked acknowledged. Facilities team notified.`, 'warning');
    await loadAllData();
  }
}

let targetResolveAlertId = null;
function openResolveModal(alertId) {
  targetResolveAlertId = alertId;
  const modal = document.getElementById('resolveAlertModal');
  const alertIdInput = document.getElementById('resolveAlertIdField');
  if (alertIdInput) alertIdInput.value = alertId;
  if (modal) modal.classList.add('open');
}

function closeResolveModal() {
  const modal = document.getElementById('resolveAlertModal');
  if (modal) modal.classList.remove('open');
  targetResolveAlertId = null;
}

async function submitResolveAlert() {
  if (!targetResolveAlertId) return;
  const notesField = document.getElementById('resolveNotesInput');
  const notes = notesField?.value || 'Physical inspection completed. Flow calibrated to nominal.';

  const res = await API.post(`/api/alerts/${targetResolveAlertId}/resolve`, { notes });
  if (res) {
    showToast('Inspection Completed', `Alert ${targetResolveAlertId} marked resolved and closed.`, 'success');
    closeResolveModal();
    if (notesField) notesField.value = '';
    await loadAllData();
  }
}

// ==========================================================================
// SIMULATION CONTROLS (Core Hackathon Showcase Feature)
// ==========================================================================

async function simulateNormalUsage() {
  const res = await API.post('/api/simulate', { mode: 'normal' });
  if (res && res.reading) {
    showToast(
      'Nominal Reading Simulated',
      `${res.reading.location}: ${formatNum(res.reading.consumption)} L/hr (within normal threshold).`,
      'success'
    );
    await loadAllData();
  }
}

async function simulateAbnormalUsage() {
  const res = await API.post('/api/simulate', { mode: 'abnormal', severity: 'critical' });
  if (res && res.reading) {
    showToast(
      'Surge / Anomaly Triggered',
      `Alert generated for ${res.reading.location}: ${formatNum(res.reading.consumption)} L/hr (+${res.reading.deviation_percent}%).`,
      'critical'
    );
    await loadAllData();
  }
}

async function submitCustomReading() {
  const locSelect = document.getElementById('customSimLocation');
  const inputEl = document.getElementById('customSimInput');
  
  const location = locSelect?.value || 'Tank A';
  const val = parseFloat(inputEl?.value);

  if (isNaN(val) || val <= 0) {
    showToast('Invalid Input', 'Please enter a valid positive number for water consumption.', 'warning');
    return;
  }

  const res = await API.post('/api/readings', { location, consumption: val });
  if (res && res.reading) {
    const isAnom = res.reading.is_anomaly;
    showToast(
      isAnom ? 'Abnormal Reading Logged' : 'Normal Reading Recorded',
      `${location} recorded at ${formatNum(val)} L/hr. Evaluated as ${res.reading.classification}.`,
      isAnom ? 'critical' : 'success'
    );
    if (inputEl) inputEl.value = '';
    await loadAllData();
  }
}

async function resetDemonstrationData() {
  if (!confirm('Reset all simulated readings, anomalies, and alerts to baseline demonstration state?')) return;
  const res = await API.post('/api/reset', {});
  if (res) {
    showToast('Demo Reset', 'Demonstration data restored to baseline state.', 'info');
    await loadAllData();
  }
}

// ==========================================================================
// CHART.JS VISUALIZATION ENGINE
// ==========================================================================

function renderHeroChart() {
  const canvas = document.getElementById('heroConsumptionChart');
  if (!canvas) return;

  if (AppState.charts.hero) {
    AppState.charts.hero.destroy();
  }

  const ctx = canvas.getContext('2d');

  // Create subtle gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 220);
  gradient.addColorStop(0, 'rgba(169, 205, 213, 0.22)');
  gradient.addColorStop(1, 'rgba(169, 205, 213, 0.0)');

  const chartInfo = AppState.chartData || {
    labels: ['Mon 17', 'Tue 18', 'Wed 19', 'Thu 20', 'Fri 21', 'Sat 22', 'Sun 23'],
    actual: [142500, 138900, 149800, 143100, 168400, 137800, 145920],
    baseline: [141000, 139500, 144200, 142000, 146100, 138000, 142850],
    anomalies: [null, null, null, null, 168400, null, null]
  };

  AppState.charts.hero = new Chart(ctx, {
    type: 'line',
    data: {
      labels: chartInfo.labels,
      datasets: [
        {
          label: 'Observed Consumption',
          data: chartInfo.actual,
          borderColor: '#A9CDD5',
          borderWidth: 2,
          backgroundColor: gradient,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#A9CDD5',
          pointBorderColor: '#101112',
          pointBorderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5
        },
        {
          label: 'Normal Baseline',
          data: chartInfo.baseline,
          borderColor: '#527987',
          borderWidth: 1.5,
          borderDash: [5, 4],
          fill: false,
          tension: 0.35,
          pointRadius: 0
        },
        {
          label: 'Unusual Readings',
          data: chartInfo.anomalies,
          type: 'scatter',
          backgroundColor: '#BA4B4B',
          borderColor: '#ffffff',
          borderWidth: 1.5,
          pointRadius: 6,
          pointHoverRadius: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1B1D1F',
          titleColor: '#F0F0F0',
          bodyColor: '#A9CDD5',
          borderColor: '#343638',
          borderWidth: 1,
          padding: 10,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return `${context.dataset.label}: ${formatNum(context.raw)} L`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.04)' },
          ticks: { color: '#92989A', font: { family: "'IBM Plex Mono', monospace", size: 10 } }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.04)' },
          ticks: {
            color: '#92989A',
            font: { family: "'IBM Plex Mono', monospace", size: 10 },
            callback: function(value) {
              return value >= 1000 ? `${value / 1000}k L` : value;
            }
          }
        }
      }
    }
  });
}

function updateHeroChart() {
  if (AppState.charts.hero && AppState.chartData) {
    AppState.charts.hero.data.labels = AppState.chartData.labels;
    AppState.charts.hero.data.datasets[0].data = AppState.chartData.actual;
    AppState.charts.hero.data.datasets[1].data = AppState.chartData.baseline;
    AppState.charts.hero.data.datasets[2].data = AppState.chartData.anomalies;
    AppState.charts.hero.update('none');
  } else {
    renderHeroChart();
  }
}

// Render Analytics Tab Charts
async function renderAnalyticsCharts() {
  const analyticsData = await API.get('/api/analytics');
  if (!analyticsData) return;

  // 1. Weekly Comparison Bar Chart
  const weeklyCanvas = document.getElementById('analyticsWeeklyChart');
  if (weeklyCanvas) {
    if (AppState.charts.weekly) AppState.charts.weekly.destroy();
    AppState.charts.weekly = new Chart(weeklyCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: analyticsData.weekly_comparison.days,
        datasets: [
          {
            label: 'Current Week',
            data: analyticsData.weekly_comparison.current_week,
            backgroundColor: '#A9CDD5',
            borderRadius: 4
          },
          {
            label: 'Previous Week',
            data: analyticsData.weekly_comparison.previous_week,
            backgroundColor: '#343638',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#92989A', font: { family: "'DM Sans', sans-serif" } } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#92989A' } },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' },
            ticks: {
              color: '#92989A',
              callback: v => `${v / 1000}k L`
            }
          }
        }
      }
    });
  }

  // 2. Node Distribution Doughnut Chart
  const distCanvas = document.getElementById('analyticsDistributionChart');
  if (distCanvas) {
    if (AppState.charts.dist) AppState.charts.dist.destroy();
    AppState.charts.dist = new Chart(distCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: analyticsData.location_distribution.map(d => d.location),
        datasets: [{
          data: analyticsData.location_distribution.map(d => d.percentage),
          backgroundColor: ['#A9CDD5', '#527987', '#4E8A68', '#C48B3B'],
          borderColor: '#1B1D1F',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: { position: 'bottom', labels: { color: '#92989A', font: { size: 11 } } }
        }
      }
    });
  }

  // 3. Future Demand Projection Line Chart with Confidence Interval
  const forecastCanvas = document.getElementById('analyticsForecastChart');
  if (forecastCanvas) {
    if (AppState.charts.forecast) AppState.charts.forecast.destroy();
    const ctx = forecastCanvas.getContext('2d');
    AppState.charts.forecast = new Chart(ctx, {
      type: 'line',
      data: {
        labels: analyticsData.future_forecast.days,
        datasets: [
          {
            label: 'Predicted Consumption',
            data: analyticsData.future_forecast.predicted_consumption,
            borderColor: '#A9CDD5',
            borderWidth: 2,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#A9CDD5'
          },
          {
            label: '95% Upper Bound',
            data: analyticsData.future_forecast.upper_bound,
            borderColor: 'rgba(169, 205, 213, 0.3)',
            borderDash: [4, 4],
            fill: false,
            pointRadius: 0
          },
          {
            label: '95% Lower Bound',
            data: analyticsData.future_forecast.lower_bound,
            borderColor: 'rgba(169, 205, 213, 0.3)',
            borderDash: [4, 4],
            fill: false,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#92989A' } }
        },
        scales: {
          x: { grid: { color: 'rgba(255, 255, 255, 0.04)' }, ticks: { color: '#92989A' } },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' },
            ticks: {
              color: '#92989A',
              callback: v => `${v / 1000}k L`
            }
          }
        }
      }
    });
  }
}

// Timeframe switcher handlers
function setupTimeframePills() {
  const pills = document.querySelectorAll('.time-pill-btn');
  pills.forEach(pill => {
    pill.addEventListener('click', async () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const tf = pill.getAttribute('data-timeframe');
      AppState.timeframe = tf;
      const data = await API.get(`/api/chart?timeframe=${tf}`);
      if (data) {
        AppState.chartData = data;
        updateHeroChart();
      }
    });
  });
}

// Global Filter and Search Bindings
function setupFilters() {
  // Water Monitoring table filters
  document.getElementById('readingsLocFilter')?.addEventListener('change', applyReadingsFilter);
  document.getElementById('readingsStatusFilter')?.addEventListener('change', applyReadingsFilter);
  document.getElementById('readingsSearchInput')?.addEventListener('input', applyReadingsFilter);

  // Alerts filters
  document.getElementById('alertStatusFilter')?.addEventListener('change', renderAlertsView);
  document.getElementById('alertSearchInput')?.addEventListener('input', renderAlertsView);

  // Mobile menu toggle
  document.getElementById('mobileMenuToggle')?.addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('open');
  });
}

// Initial Boot
document.addEventListener('DOMContentLoaded', async () => {
  setupRouter();
  setupTimeframePills();
  setupFilters();
  await loadAllData();
});
