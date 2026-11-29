"""
AquaMind AI - Smart Water Intelligence and Monitoring Platform
Flask Application Server & REST API
"""

import os
from flask import Flask, jsonify, request, render_template, send_from_directory
from data_store import WaterDataStore

app = Flask(__name__, static_folder="static", template_folder="templates")
app.config['JSON_SORT_KEYS'] = False

store = WaterDataStore()

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/status", methods=["GET"])
def get_status():
    return jsonify({
        "app_name": "AquaMind AI",
        "tagline": "Detect. Predict. Conserve.",
        "version": "1.0.0-hackathon",
        "mode": "Demonstration Mode",
        "campus_location": "RIT Campus, Tamil Nadu",
        "primary_sdg": "SDG 6 – Clean Water and Sanitation",
        "secondary_sdg": "SDG 12 – Responsible Consumption and Production",
        "status": "OPERATIONAL",
        "phase": "Phase 1 - Interactive Monitoring & Anomaly Prototype",
        "target_users": [
            "Educational institutions & campuses",
            "Residential communities & apartments",
            "Commercial complexes",
            "Water infrastructure administrators"
        ]
    })

@app.route("/api/metrics", methods=["GET"])
def get_metrics():
    return jsonify(store.get_metrics())

@app.route("/api/nodes", methods=["GET"])
def get_nodes():
    return jsonify(store.get_node_telemetry())

@app.route("/api/readings", methods=["GET"])
def get_readings():
    loc = request.args.get("location")
    status = request.args.get("status")
    limit = int(request.args.get("limit", 60))
    
    results = store.readings
    if loc and loc != "all":
        results = [r for r in results if r["location"].lower() == loc.lower()]
    if status and status != "all":
        results = [r for r in results if r["classification"].lower() == status.lower()]
        
    return jsonify(results[:limit])

@app.route("/api/readings", methods=["POST"])
def create_reading():
    data = request.get_json() or {}
    location = data.get("location", "Tank A")
    consumption = data.get("consumption")
    
    if consumption is None:
        return jsonify({"error": "Missing consumption value in litres"}), 400
        
    try:
        val = float(consumption)
    except ValueError:
        return jsonify({"error": "Consumption must be a valid number"}), 400

    result = store.add_reading(location, val)
    return jsonify({
        "message": "Reading recorded and evaluated successfully.",
        **result
    }), 201

@app.route("/api/simulate", methods=["POST"])
def simulate_reading():
    data = request.get_json() or {}
    mode = data.get("mode", "normal") # normal or abnormal
    location = data.get("location")
    severity = data.get("severity", "critical")

    if mode == "abnormal":
        result = store.simulate_abnormal(location=location, severity=severity)
        return jsonify({
            "message": "Simulated abnormal consumption event generated.",
            "mode": "abnormal",
            **result
        })
    else:
        result = store.simulate_normal(location=location)
        return jsonify({
            "message": "Simulated nominal consumption reading generated.",
            "mode": "normal",
            **result
        })

@app.route("/api/anomalies", methods=["GET"])
def get_anomalies():
    return jsonify(store.anomalies)

@app.route("/api/alerts", methods=["GET"])
def get_alerts():
    status = request.args.get("status")
    alerts = store.alerts
    if status and status != "all":
        alerts = [a for a in alerts if a["status"].lower() == status.lower()]
    return jsonify(alerts)

@app.route("/api/alerts/<alert_id>/acknowledge", methods=["POST"])
def acknowledge_alert(alert_id):
    success = store.acknowledge_alert(alert_id)
    if success:
        return jsonify({"message": f"Alert {alert_id} acknowledged.", "status": "ACKNOWLEDGED"})
    return jsonify({"error": f"Alert {alert_id} not found or already acknowledged."}), 404

@app.route("/api/alerts/<alert_id>/resolve", methods=["POST"])
def resolve_alert(alert_id):
    data = request.get_json() or {}
    notes = data.get("notes", "Physical valve check performed. Flow normalized.")
    success = store.resolve_alert(alert_id, notes)
    if success:
        return jsonify({"message": f"Alert {alert_id} resolved.", "status": "RESOLVED"})
    return jsonify({"error": f"Alert {alert_id} not found."}), 404

@app.route("/api/activity", methods=["GET"])
def get_activity():
    return jsonify(store.activity_log)

@app.route("/api/chart", methods=["GET"])
def get_chart():
    timeframe = request.args.get("timeframe", "7D")
    return jsonify(store.get_chart_data(timeframe))

@app.route("/api/analytics", methods=["GET"])
def get_analytics():
    # Returns comprehensive metrics for the analytics tab
    return jsonify({
        "location_distribution": [
            {"location": "Tank A (Hostels)", "percentage": 17.5, "litres_day": 25200},
            {"location": "Tank B (Labs & Mech)", "percentage": 25.4, "litres_day": 36600},
            {"location": "Tank C (Residential/Dining)", "percentage": 35.1, "litres_day": 50400},
            {"location": "Main Pipeline (Direct Inflow)", "percentage": 22.0, "litres_day": 31500}
        ],
        "weekly_comparison": {
            "days": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            "current_week": [142000, 139000, 149000, 143500, 168000, 137000, 145000],
            "previous_week": [141000, 140500, 143000, 142000, 144500, 139000, 141200]
        },
        "monthly_summary": {
            "months": ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov (Est)"],
            "total_consumption_kL": [4250, 4390, 4180, 4420, 4310, 4280],
            "abnormal_incidents": [3, 5, 2, 6, 4, 3]
        },
        "future_forecast": {
            "days": ["+1 Day", "+2 Days", "+3 Days", "+4 Days", "+5 Days", "+6 Days", "+7 Days"],
            "predicted_consumption": [143500, 144100, 142800, 141900, 146200, 138500, 143000],
            "upper_bound": [148500, 149200, 147800, 146900, 151500, 143500, 148000],
            "lower_bound": [138500, 139000, 137800, 136900, 140900, 133500, 138000],
            "methodology": "Simulated 7-day rolling ARIMA projection with 95% confidence bands (Roadmap Phase 2 to use ML Prophet/LSTM)."
        }
    })

@app.route("/api/reset", methods=["POST"])
def reset():
    store.reset_store()
    return jsonify({"message": "Demonstration data reset to initial baseline successfully."})

if __name__ == "__main__":
    # host="0.0.0.0" allows devices on the same Wi-Fi / LAN to view the prototype
    app.run(host="0.0.0.0", port=5000, debug=True)
