# AquaMind AI — Smart Water Intelligence and Monitoring Platform
> **Detect. Predict. Conserve.**  
> Built for Freshathon 2026 &bull; Primary SDG 6 (Clean Water and Sanitation) &bull; Secondary SDG 12 (Responsible Consumption and Production)

---

## 1. Executive Summary

Educational institutions, university campuses, residential townships, and commercial facilities lose up to **30–45% of treated water** through undetected distribution ruptures, faulty float valves, overflow incidents, and unmetered off-hours consumption. In current infrastructure setups, inspections are purely reactive—occurring only after tanks run dry or catastrophic seepage causes physical structural damage.

**AquaMind AI** transforms static water networks into continuous, intelligent monitoring environments. By computing statistical deviations against multi-day empirical baselines per node, AquaMind flags flow surges within minutes, identifies potential physical causes, generates actionable maintenance directives, and provides a clear roadmap to unsupervised machine-learning anomaly detection.

---

## 2. Visual Design & Creative Direction

Inspired by enterprise financial SaaS dashboards, AquaMind AI delivers a calm, authoritative dark-mode operational cockpit:

| Element | Specification | Value / Hex |
| :--- | :--- | :--- |
| **Main Background** | Deepest Slate / Black | `#101112` |
| **Sidebar Background** | Surface Slate | `#151617` |
| **Primary Panels** | Card Surface | `#1B1D1F` |
| **Secondary Panels** | Contrast Container | `#202224` |
| **Subtle Borders** | Crisp Divider | `#343638` / `rgba(255,255,255,0.08)` |
| **Primary Typography** | Crisp Heading / Body | `#F0F0F0` |
| **Secondary Text** | Muted Slate | `#92989A` |
| **Water Accent** | Glacier Water Blue | `#A9CDD5` |
| **Muted Blue** | Baseline Accent | `#527987` |
| **Status: Normal** | Restrained Green | `#4E8A68` |
| **Status: Warning** | Restrained Amber | `#C48B3B` |
| **Status: Critical** | Restrained Red | `#BA4B4B` |

### Typography Hierarchy
- **Headings & Navigation:** `DM Sans` (600/700 weight, subtle letter-spacing).
- **Body & Explanations:** `Source Sans 3` (400/500 weight, high readability).
- **Telemetry & Numerics:** `IBM Plex Mono` (`tabular-nums`, high-precision instrumentation).

---

## 3. System Architecture

AquaMind AI is engineered with strict separation of concerns to allow seamless transition from Phase 1 hackathon demonstration to Phase 2 machine-learning models, IoT hardware, and multi-tenant databases.

```
aquamind-ai/
├── app.py                  # Flask REST API server & web routing
├── anomaly_engine.py       # Modular statistical anomaly classifier & ML hooks
├── data_store.py           # In-memory & SQLite-ready data store with initial seed
├── requirements.txt        # Minimal, robust Python dependencies
├── test_app.py             # Automated unit & integration test suite (11 tests)
├── index.html              # Standalone web app (with client-side fallback)
├── templates/
│   └── index.html          # Jinja2 Flask master template
└── static/
    ├── css/
    │   └── style.css       # Enterprise dark dashboard design system
    └── js/
        └── app.js          # Client-side state manager, Chart.js engine, router
```

### Module Breakdown
1. **Overview Dashboard:** Executive campus water balance, interactive 24H/7D/30D Chart.js telemetry curve, real-time recent events feed, metallic hardware node card, and monthly conservation gauge.
2. **Water Monitoring Module:** Live telemetry across campus distribution nodes (Tank A, Tank B, Tank C, Main Pipeline) with instant status indicators and filterable table.
3. **AI Anomaly Detection:** Statistical percentage deviation analysis vs empirical baseline, transparent root-cause breakdown (pipeline burst, demand surge, float valve stuck, sensor drift), and specific physical inspection directives.
4. **Consumption Analytics:** Multi-faceted analytical breakdown featuring weekly comparison bar charts, campus facility consumption distribution, and 7-day ARIMA/Prophet simulated demand projections with 95% confidence bounds.
5. **Alerts & Maintenance Management:** Interactive workflow enabling facility desk operators to filter active alerts, acknowledge pending inspections, and record technician resolution logs.
6. **Governance & Compliance:** Full About page, Privacy Policy (explaining synthetic demo data & future IoT data privacy), and Terms of Service.

---

## 4. Live Judge Demonstration Script (3-Minute Walkthrough)

For live evaluation at Freshathon, use the following sequence:

1. **Orientation (30s):**
   - Direct judges to the **Overview Dashboard**.
   - Note the monitoring header: `RIT Campus, Tamil Nadu — Demonstration Mode`.
   - Point out the **Total Inflow Consumption** (`142,850 L`), the baseline reference curve, and the circular **Conservation Efficiency Gauge** (`82%`).

2. **Trigger Anomaly (45s):**
   - Click **`Simulate Leak/Surge`** in the right-hand **Interactive Simulator** (or top navbar).
   - Show the instant visual feedback:
     - Critical alert toast notification appears.
     - New abnormal event prepends to the **Recent Monitoring Telemetry** list.
     - Active Anomaly and Alert badges increment in the left sidebar.

3. **Explore AI Detection Engine (45s):**
   - Navigate to **`AI Detection`** in the sidebar.
   - Show the newly generated anomaly record:
     - Notice the exact **Observed Reading**, **Baseline**, **Deviation (+77.9%)**, and **Excess Flow**.
     - Review the **Possible Physical Causes** (e.g., Underground pipe rupture vs unusual facility demand).
     - Point out the clear architectural notice: *Statistical anomalies identify deviations; physical inspection is required for confirmation.*

4. **Maintenance Resolution (30s):**
   - Navigate to **`Alerts & Maintenance`**.
   - Click **`Acknowledge`** to flag that a technician is en route.
   - Click **`Mark Completed`**, enter inspection notes (e.g., *"Replaced faulty joint seal on Tank B"*), and submit.
   - Show how the alert transitions to `RESOLVED` and active counters decrement.

5. **Reset (15s):**
   - Click **`Reset to Baseline`** in the simulator panel to return the demonstration state to baseline for the next judge.

---

## 5. Development Roadmap

| Phase | Milestone | Focus Areas |
| :--- | :--- | :--- |
| **Phase 1** *(Current)* | **Interactive Prototype** | Enterprise dark UI, statistical deviation rules, live simulation controls, alert resolution lifecycle. |
| **Phase 2** | **Machine Learning Engine** | Unsupervised `Scikit-Learn IsolationForest`, autoencoders, and FB-Prophet seasonal forecasting. |
| **Phase 3** | **IoT Hardware Integration** | Ultrasonic flow meter integration, ESP32/LoRaWAN gateways, MQTT broker ingestion. |
| **Phase 4** | **Multi-Facility SaaS** | Multi-campus benchmarking, automated solenoid emergency shutoffs, automated leak work-order dispatch. |

---

## 6. How to Run Locally

### Option A: Python Flask Server (Recommended)
```bash
# Navigate to the project directory
cd aquamind-ai

# Install dependencies (Flask, numpy, pandas)
pip install -r requirements.txt

# Run the test suite
python test_app.py

# Launch the server
python app.py
```
Open **`http://127.0.0.1:5000`** in any modern web browser.

### Option B: Standalone Web App
Double-click **`index.html`** or serve it with any static web server. AquaMind AI includes an embedded fallback mock backend, ensuring 100% interactive functionality even without Python running.

---
**AquaMind AI** &bull; Freshathon 2026 &bull; *Detect. Predict. Conserve.*
