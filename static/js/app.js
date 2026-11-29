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

// Location Baselines Configuration
const LOCATION_BASELINES = {
  "Tank A": { name: "Tank A (North Academic Block)", mean: 4200.0, std_dev: 350.0, min_normal: 3400.0, max_normal: 5000.0, unit: "L/hr", capacity: 30000, level: "76%" },
  "Tank B": { name: "Tank B (South Labs & Workshop)", mean: 6100.0, std_dev: 520.0, min_normal: 5000.0, max_normal: 7200.0, unit: "L/hr", capacity: 45000, level: "68%" },
  "Tank C": { name: "Tank C (Hostels & Dining Facility)", mean: 8400.0, std_dev: 680.0, min_normal: 7000.0, max_normal: 9800.0, unit: "L/hr", capacity: 60000, level: "82%" },
  "Main Pipeline": { name: "Main Pipeline (Central Inflow Header)", mean: 22500.0, std_dev: 1400.0, min_normal: 19000.0, max_normal: 25500.0, unit: "L/hr", capacity: 150000, level: "Nominal Flow" }
};

// Full In-Memory Client Engine (Ensures 100% functionality on Static Edge / Vercel with zero 404s)
const ClientEngine = {
  isInitialized: false,

  init() {
    if (this.isInitialized) return;
    this.reset();
    this.isInitialized = true;
  },

  reset() {
    const now = new Date();
    const locations = ["Tank A", "Tank B", "Tank C", "Main Pipeline"];
    let readingCounter = 1001;
    let alertCounter = 501;
    let anomalyCounter = 201;

    AppState.readings = [];
    AppState.anomalies = [];
    AppState.alerts = [];
    AppState.activity = [];

    // Seed historical telemetry readings
    for (let i = 12; i >= 0; i--) {
      const t = new Date(now.getTime() - i * 2 * 3600 * 1000);
      const timeStr = t.toISOString().replace('T', ' ').substring(0, 19);

      for (const loc of locations) {
        const meta = LOCATION_BASELINES[loc];
        let val;
        if (loc === "Tank B" && i === 4) {
          val = meta.mean + meta.std_dev * 3.8;
        } else if (loc === "Main Pipeline" && i === 8) {
          val = meta.mean + meta.std_dev * 4.5;
        } else {
          val = meta.mean + (Math.random() * 2 - 1) * meta.std_dev * 1.1;
        }
        val = Math.round(Math.max(val, 500.0) * 10) / 10;
        const evaluation = this.evaluateReading(loc, val, timeStr);

        const rId = `RDG-${readingCounter++}`;
        const record = {
          id: rId,
          location: loc,
          consumption: val,
          unit: "L/hr",
          timestamp: timeStr,
          classification: evaluation.classification,
          severity: evaluation.severity,
          is_anomaly: evaluation.is_anomaly,
          deviation_percent: evaluation.deviation_percent
        };
        AppState.readings.unshift(record);

        if (evaluation.is_anomaly) {
          const anomId = `ANOM-${anomalyCounter++}`;
          AppState.anomalies.unshift({
            id: anomId,
            reading_id: rId,
            ...evaluation
          });

          const alId = `ALT-${alertCounter++}`;
          const status = i > 4 ? "RESOLVED" : "ACTIVE";
          AppState.alerts.unshift({
            id: alId,
            anomaly_id: anomId,
            location: loc,
            reading_id: rId,
            consumption: val,
            severity: evaluation.severity,
            timestamp: timeStr,
            explanation: evaluation.explanation,
            recommendation: evaluation.recommendation,
            possible_causes: evaluation.possible_causes,
            status: status,
            resolved_at: status === "RESOLVED" ? new Date(t.getTime() + 3600 * 1000).toISOString().replace('T', ' ').substring(0, 19) : null,
            resolution_notes: status === "RESOLVED" ? "Campus facilities inspected valve flange and verified tight seal." : null
          });
        }
      }
    }

    // Initial activity log
    AppState.activity = [
      { id: "EVT-01", timestamp: new Date(now.getTime() - 14 * 60000).toTimeString().substring(0, 8), event: "Automated telemetry sweep completed for all 4 campus monitoring nodes.", type: "telemetry", severity: "normal" },
      { id: "EVT-02", timestamp: new Date(now.getTime() - 45 * 60000).toTimeString().substring(0, 8), event: "Tank B consumption alert acknowledged by Facility Desk.", type: "alert", severity: "warning" },
      { id: "EVT-03", timestamp: new Date(now.getTime() - 130 * 60000).toTimeString().substring(0, 8), event: "Main Pipeline junction pressure check validated (3.4 bar nominal).", type: "system", severity: "normal" }
    ];

    this.recomputeMetrics();
  },

  evaluateReading(location, consumption, timestamp) {
    const meta = LOCATION_BASELINES[location] || { mean: 5000.0, max_normal: 6500.0 };
    const diff = consumption - meta.mean;
    const pct = Math.round((diff / meta.mean) * 1000) / 10;

    let classification = "NORMAL";
    let severity = "normal";
    let is_anomaly = false;
    let explanation = "Consumption is within established expected operational range for this monitoring node.";
    let recommendation = "Routine continuous monitoring. No physical maintenance required.";
    let possible_causes = ["Regular institutional schedule", "Nominal fixture flow"];

    if (consumption > meta.max_normal || pct > 20.0) {
      if (pct <= 50.0) {
        classification = "WARNING";
        severity = "warning";
        is_anomaly = true;
        explanation = `Consumption is ${pct}% above baseline (+${formatNum(diff)} L). Elevated demand or moderate localized leakage suspected.`;
        recommendation = `Verify secondary meter telemetry and schedule inspection of ${location} distribution line within 12 hours.`;
        possible_causes = ["Unusual institutional or laboratory demand", "Minor fixture drip or faulty float valve", "Intermittent pipe joint seepage", "Telemetry sensor calibration drift"];
      } else {
        classification = "CRITICAL";
        severity = "critical";
        is_anomaly = true;
        explanation = `Significant surge detected: ${pct}% above historical baseline (+${formatNum(diff)} L). Immediate investigation required.`;
        recommendation = `Priority physical inspection: Dispatch campus facilities team to inspect ${location} main valves and pipeline junctions.`;
        possible_causes = ["Underground pipeline rupture or joint separation", "Overhead storage tank overflow or stuck float valve", "Unattended high-flow commercial/laboratory outlet", "Flow sensor telemetry malfunction"];
      }
    }

    return {
      location,
      consumption: Math.round(consumption * 10) / 10,
      baseline: meta.mean,
      deviation_litres: Math.round(diff * 10) / 10,
      deviation_percent: pct,
      classification,
      severity,
      is_anomaly,
      explanation,
      recommendation,
      possible_causes,
      timestamp: timestamp || new Date().toISOString().replace('T', ' ').substring(0, 19)
    };
  },

  recomputeMetrics() {
    let total = 0;
    for (const r of AppState.readings) total += r.consumption;
    const abnormalCount = AppState.readings.filter(r => r.is_anomaly).length;
    const activeAlerts = AppState.alerts.filter(a => a.status === "ACTIVE" || a.status === "ACKNOWLEDGED").length;
    let wastage = 0;
    for (const an of AppState.anomalies) {
      if (an.deviation_litres > 0) wastage += an.deviation_litres;
    }

    AppState.metrics = {
      total_consumption_litres: Math.round(total * 10) / 10,
      daily_average_litres: 142850.0,
      abnormal_readings_count: abnormalCount,
      active_alerts_count: activeAlerts,
      estimated_wastage_litres: Math.round(wastage * 10) / 10,
      efficiency_percentage: 82,
      daily_quota_litres: 175000,
      last_updated: new Date().toTimeString().substring(0, 8),
      monitoring_nodes_online: 4,
      total_nodes: 4
    };

    AppState.nodes = Object.keys(LOCATION_BASELINES).map(loc => {
      const meta = LOCATION_BASELINES[loc];
      const recent = AppState.readings.find(r => r.location === loc);
      return {
        id: loc,
        name: meta.name,
        latest_consumption: recent ? recent.consumption : meta.mean,
        unit: meta.unit,
        mean_baseline: meta.mean,
        min_normal: meta.min_normal,
        max_normal: meta.max_normal,
        status: recent ? recent.classification : "NORMAL",
        latest_time: recent ? recent.timestamp : "Recent",
        capacity: meta.capacity,
        level: meta.level
      };
    });
  },

  addReading(location, consumption) {
    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const evaluation = this.evaluateReading(location, consumption, timeStr);
    const rId = `RDG-${Math.floor(Math.random() * 8000 + 1000)}`;

    const record = {
      id: rId,
      location,
      consumption: Math.round(consumption * 10) / 10,
      unit: "L/hr",
      timestamp: timeStr,
      classification: evaluation.classification,
      severity: evaluation.severity,
      is_anomaly: evaluation.is_anomaly,
      deviation_percent: evaluation.deviation_percent
    };
    AppState.readings.unshift(record);

    let createdAlert = null;
    if (evaluation.is_anomaly) {
      const anomId = `ANOM-${Math.floor(Math.random() * 800 + 100)}`;
      AppState.anomalies.unshift({
        id: anomId,
        reading_id: rId,
        ...evaluation
      });

      const alId = `ALT-${Math.floor(Math.random() * 800 + 100)}`;
      createdAlert = {
        id: alId,
        anomaly_id: anomId,
        location,
        reading_id: rId,
        consumption: Math.round(consumption * 10) / 10,
        severity: evaluation.severity,
        timestamp: timeStr,
        explanation: evaluation.explanation,
        recommendation: evaluation.recommendation,
        possible_causes: evaluation.possible_causes,
        status: "ACTIVE",
        resolved_at: null,
        resolution_notes: null
      };
      AppState.alerts.unshift(createdAlert);

      AppState.activity.unshift({
        id: `EVT-${Math.floor(Math.random() * 900 + 100)}`,
        timestamp: new Date().toTimeString().substring(0, 8),
        event: `Anomaly detected at ${location}: ${formatNum(consumption)} L/hr (+${evaluation.deviation_percent}%)`,
        type: "anomaly",
        severity: evaluation.severity
      });
    } else {
      AppState.activity.unshift({
        id: `EVT-${Math.floor(Math.random() * 900 + 100)}`,
        timestamp: new Date().toTimeString().substring(0, 8),
        event: `Nominal reading captured at ${location}: ${formatNum(consumption)} L/hr (within threshold).`,
        type: "reading",
        severity: "normal"
      });
    }

    this.recomputeMetrics();
    return { reading: record, evaluation, alert: createdAlert };
  },

  simulateNormal(location) {
    const loc = location || ["Tank A", "Tank B", "Tank C", "Main Pipeline"][Math.floor(Math.random() * 4)];
    const meta = LOCATION_BASELINES[loc];
    const val = meta.mean + (Math.random() * 1.6 - 0.8) * meta.std_dev;
    return this.addReading(loc, Math.round(val * 10) / 10);
  },

  simulateAbnormal(location, severity) {
    const loc = location || ["Tank B", "Main Pipeline", "Tank C"][Math.floor(Math.random() * 3)];
    const meta = LOCATION_BASELINES[loc];
    const factor = severity === "warning" ? (1.30 + Math.random() * 0.18) : (1.65 + Math.random() * 0.50);
    const val = meta.mean * factor;
    return this.addReading(loc, Math.round(val * 10) / 10);
  },

  acknowledgeAlert(alertId) {
    const al = AppState.alerts.find(a => a.id === alertId);
    if (al && al.status === "ACTIVE") {
      al.status = "ACKNOWLEDGED";
      AppState.activity.unshift({
        id: `EVT-${Math.floor(Math.random() * 900 + 100)}`,
        timestamp: new Date().toTimeString().substring(0, 8),
        event: `Alert ${alertId} at ${al.location} acknowledged by operator.`,
        type: "alert",
        severity: "warning"
      });
      this.recomputeMetrics();
      return true;
    }
    return false;
  },

  resolveAlert(alertId, notes) {
    const al = AppState.alerts.find(a => a.id === alertId);
    if (al) {
      al.status = "RESOLVED";
      al.resolved_at = new Date().toISOString().replace('T', ' ').substring(0, 19);
      al.resolution_notes = notes || "Physical inspection verified; flow normalized.";
      AppState.activity.unshift({
        id: `EVT-${Math.floor(Math.random() * 900 + 100)}`,
        timestamp: new Date().toTimeString().substring(0, 8),
        event: `Alert ${alertId} resolved. Inspection marked completed.`,
        type: "alert",
        severity: "normal"
      });
      this.recomputeMetrics();
      return true;
    }
    return false;
  },

  getChartData(timeframe) {
    const now = new Date();
    if (timeframe === "24H") {
      const labels = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 2 * 3600 * 1000);
        labels.push(d.toTimeString().substring(0, 5));
      }
      const baseline = [18200, 16400, 15100, 14900, 18500, 24100, 26300, 25800, 23900, 22100, 20800, 21400];
      const actual = baseline.map(b => b + Math.floor(Math.random() * 850 - 400));
      const anomalies = [null, null, null, null, null, null, 31200, null, null, null, null, null];
      return { timeframe, labels, baseline, actual, anomalies, unit: "L" };
    } else if (timeframe === "30D") {
      const labels = [];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      for (let i = 14; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 2 * 86400 * 1000);
        labels.push(`${months[d.getMonth()]} ${d.getDate()}`);
      }
      const baseline = labels.map(() => 138000 + Math.floor(Math.random() * 8000 - 4000));
      const actual = baseline.map(b => b + Math.floor(Math.random() * 11000 - 5000));
      const anomalies = labels.map((_, idx) => idx === 8 ? 168000 : null);
      return { timeframe, labels, baseline, actual, anomalies, unit: "L" };
    } else {
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const labels = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400 * 1000);
        labels.push(`${days[d.getDay()]} ${d.getDate()}`);
      }
      const baseline = [141000, 139500, 144200, 142000, 146100, 138000, 142850];
      const actual = [142500, 138900, 149800, 143100, 168400, 137800, 145920];
      const anomalies = [null, null, null, null, 168400, null, null];
      return { timeframe, labels, baseline, actual, anomalies, unit: "L" };
    }
  },

  getAnalyticsData() {
    return {
      location_distribution: [
        { location: "Tank A (Hostels)", percentage: 17.5, litres_day: 25200 },
        { location: "Tank B (Labs & Mech)", percentage: 25.4, litres_day: 36600 },
        { location: "Tank C (Residential/Dining)", percentage: 35.1, litres_day: 50400 },
        { location: "Main Pipeline (Direct Inflow)", percentage: 22.0, litres_day: 31500 }
      ],
      weekly_comparison: {
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        current_week: [142000, 139000, 149000, 143500, 168000, 137000, 145000],
        previous_week: [141000, 140500, 143000, 142000, 144500, 139000, 141200]
      },
      monthly_summary: {
        months: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov (Est)"],
        total_consumption_kL: [4250, 4390, 4180, 4420, 4310, 4280],
        abnormal_incidents: [3, 5, 2, 6, 4, 3]
      },
      future_forecast: {
        days: ["+1 Day", "+2 Days", "+3 Days", "+4 Days", "+5 Days", "+6 Days", "+7 Days"],
        predicted_consumption: [143500, 144100, 142800, 141900, 146200, 138500, 143000],
        upper_bound: [148500, 149200, 147800, 146900, 151500, 143500, 148000],
        lower_bound: [138500, 139000, 137800, 136900, 140900, 133500, 138000],
        methodology: "Simulated 7-day rolling ARIMA projection with 95% confidence bands."
      }
    };
  }
};

// Unified API Client: Runs 100% locally on ClientEngine on Vercel/Static hosting with zero 404s
const API = {
  isLocalServer: (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (window.location.port === '5000'),

  async get(url) {
    ClientEngine.init();
    if (!this.isLocalServer) {
      return this.routeClientGet(url);
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      return this.routeClientGet(url);
    }
  },

  async post(url, data) {
    ClientEngine.init();
    if (!this.isLocalServer) {
      return this.routeClientPost(url, data);
    }
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      return this.routeClientPost(url, data);
    }
  },

  routeClientGet(url) {
    if (url.includes('/api/metrics')) return AppState.metrics;
    if (url.includes('/api/nodes')) return AppState.nodes;
    if (url.includes('/api/readings')) {
      const u = new URL(url, 'http://localhost');
      const loc = u.searchParams.get('location');
      const status = u.searchParams.get('status');
      const limit = parseInt(u.searchParams.get('limit') || '60', 10);
      let results = AppState.readings;
      if (loc && loc !== 'all') results = results.filter(r => r.location.toLowerCase() === loc.toLowerCase());
      if (status && status !== 'all') results = results.filter(r => r.classification.toLowerCase() === status.toLowerCase());
      return results.slice(0, limit);
    }
    if (url.includes('/api/anomalies')) return AppState.anomalies;
    if (url.includes('/api/alerts')) return AppState.alerts;
    if (url.includes('/api/activity')) return AppState.activity;
    if (url.includes('/api/chart')) {
      const u = new URL(url, 'http://localhost');
      const tf = u.searchParams.get('timeframe') || '7D';
      return ClientEngine.getChartData(tf);
    }
    if (url.includes('/api/analytics')) return ClientEngine.getAnalyticsData();
    return null;
  },

  routeClientPost(url, data) {
    if (url.includes('/api/simulate')) {
      return data.mode === 'abnormal' ? ClientEngine.simulateAbnormal(data.location, data.severity) : ClientEngine.simulateNormal(data.location);
    }
    if (url.includes('/api/readings')) {
      return ClientEngine.addReading(data.location || 'Tank A', parseFloat(data.consumption));
    }
    if (url.includes('/acknowledge')) {
      const match = url.match(/\/alerts\/([^\/]+)\/acknowledge/);
      const id = match ? match[1] : null;
      if (id && ClientEngine.acknowledgeAlert(id)) return { status: 'ACKNOWLEDGED' };
      return { ok: true };
    }
    if (url.includes('/resolve')) {
      const match = url.match(/\/alerts\/([^\/]+)\/resolve/);
      const id = match ? match[1] : null;
      if (id && ClientEngine.resolveAlert(id, data.notes)) return { status: 'RESOLVED' };
      return { ok: true };
    }
    if (url.includes('/api/reset')) {
      ClientEngine.reset();
      return { message: 'Reset' };
    }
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
