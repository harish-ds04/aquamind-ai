"""
AquaMind AI - In-Memory & SQLite-Ready Data Store
Maintains readings, anomalies, alerts, and campus telemetry state.
"""

from datetime import datetime, timedelta
import random
from anomaly_engine import AnomalyEngine, LOCATION_BASELINES

class WaterDataStore:
    def __init__(self):
        self.engine = AnomalyEngine()
        self.reset_store()

    def reset_store(self):
        """Resets the store with realistic baseline demonstration data."""
        self.readings = []
        self.anomalies = []
        self.alerts = []
        self.activity_log = []
        self._seed_initial_data()

    def _seed_initial_data(self):
        now = datetime.now()
        reading_counter = 1001
        alert_counter = 501
        anomaly_counter = 201

        locations = ["Tank A", "Tank B", "Tank C", "Main Pipeline"]
        
        # Seed 7 days of historical readings (hourly intervals or key snapshot times)
        # We will create about 40 snapshot readings across the 4 nodes
        for i in range(12, -1, -1):
            t = now - timedelta(hours=i*2)
            time_str = t.strftime("%Y-%m-%d %H:%M:%S")

            for loc in locations:
                base = LOCATION_BASELINES[loc]["mean"]
                std = LOCATION_BASELINES[loc]["std_dev"]
                
                # Introduce a couple of pre-existing historical anomalies for realism
                if loc == "Tank B" and i == 4:
                    val = base + (std * 3.8) # Warning / Anomaly 4 hours ago
                elif loc == "Main Pipeline" and i == 8:
                    val = base + (std * 4.5) # Warning 16 hours ago
                else:
                    # Normal fluctuation within +- 1.2 std dev
                    val = base + random.uniform(-std * 1.1, std * 1.1)

                val = round(max(val, 500.0), 1)
                evaluation = self.engine.evaluate_reading(loc, val, time_str)
                
                r_id = f"RDG-{reading_counter}"
                reading_counter += 1

                reading_record = {
                    "id": r_id,
                    "location": loc,
                    "consumption": val,
                    "unit": "L/hr",
                    "timestamp": time_str,
                    "classification": evaluation["classification"],
                    "severity": evaluation["severity"],
                    "is_anomaly": evaluation["is_anomaly"],
                    "deviation_percent": evaluation["deviation_percent"]
                }
                self.readings.insert(0, reading_record)

                if evaluation["is_anomaly"]:
                    anom_id = f"ANOM-{anomaly_counter}"
                    anomaly_counter += 1
                    anomaly_record = {
                        "id": anom_id,
                        "reading_id": r_id,
                        **evaluation
                    }
                    self.anomalies.insert(0, anomaly_record)

                    # Create alert for anomaly
                    al_id = f"ALT-{alert_counter}"
                    alert_counter += 1
                    # Older one is resolved, newer is active
                    status = "RESOLVED" if i > 4 else "ACTIVE"
                    self.alerts.insert(0, {
                        "id": al_id,
                        "anomaly_id": anom_id,
                        "location": loc,
                        "reading_id": r_id,
                        "consumption": val,
                        "severity": evaluation["severity"],
                        "timestamp": time_str,
                        "explanation": evaluation["explanation"],
                        "recommendation": evaluation["recommendation"],
                        "possible_causes": evaluation["possible_causes"],
                        "status": status,
                        "resolved_at": (t + timedelta(hours=1)).strftime("%Y-%m-%d %H:%M:%S") if status == "RESOLVED" else None,
                        "resolution_notes": "Campus facilities inspected valve flange and verified tight seal." if status == "RESOLVED" else None
                    })

        # Add initial activity log
        self.activity_log = [
            {
                "id": "EVT-01",
                "timestamp": (now - timedelta(minutes=14)).strftime("%H:%M:%S"),
                "event": "Automated telemetry sweep completed for all 4 campus monitoring nodes.",
                "type": "telemetry",
                "severity": "normal"
            },
            {
                "id": "EVT-02",
                "timestamp": (now - timedelta(minutes=45)).strftime("%H:%M:%S"),
                "event": "Tank B consumption alert acknowledged by Facility Desk.",
                "type": "alert",
                "severity": "warning"
            },
            {
                "id": "EVT-03",
                "timestamp": (now - timedelta(hours=2, minutes=10)).strftime("%H:%M:%S"),
                "event": "Main Pipeline junction pressure check validated (3.4 bar nominal).",
                "type": "system",
                "severity": "normal"
            }
        ]

    def add_reading(self, location: str, consumption: float, custom_time: str = None) -> dict:
        """Add a new reading and evaluate anomaly logic."""
        now_str = custom_time or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        r_id = f"RDG-{random.randint(2000, 9999)}"
        
        evaluation = self.engine.evaluate_reading(location, consumption, now_str)

        record = {
            "id": r_id,
            "location": location,
            "consumption": round(consumption, 1),
            "unit": "L/hr",
            "timestamp": now_str,
            "classification": evaluation["classification"],
            "severity": evaluation["severity"],
            "is_anomaly": evaluation["is_anomaly"],
            "deviation_percent": evaluation["deviation_percent"]
        }
        self.readings.insert(0, record)

        created_alert = None
        if evaluation["is_anomaly"]:
            anom_id = f"ANOM-{random.randint(600, 999)}"
            anom_record = {
                "id": anom_id,
                "reading_id": r_id,
                **evaluation
            }
            self.anomalies.insert(0, anom_record)

            al_id = f"ALT-{random.randint(700, 999)}"
            created_alert = {
                "id": al_id,
                "anomaly_id": anom_id,
                "location": location,
                "reading_id": r_id,
                "consumption": round(consumption, 1),
                "severity": evaluation["severity"],
                "timestamp": now_str,
                "explanation": evaluation["explanation"],
                "recommendation": evaluation["recommendation"],
                "possible_causes": evaluation["possible_causes"],
                "status": "ACTIVE",
                "resolved_at": None,
                "resolution_notes": None
            }
            self.alerts.insert(0, created_alert)

            # Log abnormal event
            self.activity_log.insert(0, {
                "id": f"EVT-{random.randint(100, 999)}",
                "timestamp": datetime.now().strftime("%H:%M:%S"),
                "event": f"Anomaly detected at {location}: {round(consumption, 1):,} L/hr (+{evaluation['deviation_percent']}%)",
                "type": "anomaly",
                "severity": evaluation["severity"]
            })
        else:
            # Log normal event
            self.activity_log.insert(0, {
                "id": f"EVT-{random.randint(100, 999)}",
                "timestamp": datetime.now().strftime("%H:%M:%S"),
                "event": f"Nominal reading captured at {location}: {round(consumption, 1):,} L/hr (within expected threshold).",
                "type": "reading",
                "severity": "normal"
            })

        # Cap lists to prevent unbounded memory growth
        self.readings = self.readings[:150]
        self.activity_log = self.activity_log[:30]

        return {
            "reading": record,
            "evaluation": evaluation,
            "alert": created_alert
        }

    def simulate_normal(self, location: str = None) -> dict:
        """Simulates a safe reading within expected bounds."""
        if not location:
            location = random.choice(["Tank A", "Tank B", "Tank C", "Main Pipeline"])
        base = LOCATION_BASELINES[location]["mean"]
        std = LOCATION_BASELINES[location]["std_dev"]
        val = base + random.uniform(-std * 0.8, std * 0.8)
        return self.add_reading(location, round(val, 1))

    def simulate_abnormal(self, location: str = None, severity: str = "critical") -> dict:
        """Simulates an anomalous spike/leak reading."""
        if not location:
            location = random.choice(["Tank B", "Main Pipeline", "Tank C"])
        base = LOCATION_BASELINES[location]["mean"]
        if severity == "warning":
            factor = random.uniform(1.30, 1.48) # +30% to +48%
        else:
            factor = random.uniform(1.65, 2.15) # +65% to +115%
        val = base * factor
        return self.add_reading(location, round(val, 1))

    def acknowledge_alert(self, alert_id: str) -> bool:
        for al in self.alerts:
            if al["id"] == alert_id:
                if al["status"] == "ACTIVE":
                    al["status"] = "ACKNOWLEDGED"
                    self.activity_log.insert(0, {
                        "id": f"EVT-{random.randint(100, 999)}",
                        "timestamp": datetime.now().strftime("%H:%M:%S"),
                        "event": f"Alert {alert_id} at {al['location']} acknowledged by operator.",
                        "type": "alert",
                        "severity": "warning"
                    })
                    return True
        return False

    def resolve_alert(self, alert_id: str, notes: str = None) -> bool:
        for al in self.alerts:
            if al["id"] == alert_id:
                al["status"] = "RESOLVED"
                al["resolved_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                al["resolution_notes"] = notes or "Physical inspection verified; flow normalized."
                self.activity_log.insert(0, {
                    "id": f"EVT-{random.randint(100, 999)}",
                    "timestamp": datetime.now().strftime("%H:%M:%S"),
                    "event": f"Alert {alert_id} resolved. Inspection marked completed.",
                    "type": "alert",
                    "severity": "normal"
                })
                return True
        return False

    def get_metrics(self) -> dict:
        total_litres = sum(r["consumption"] for r in self.readings)
        # Approximate daily average (from unique day slices or calibrated standard)
        daily_avg = 142850.0
        abnormal_count = sum(1 for r in self.readings if r["is_anomaly"])
        active_alerts = sum(1 for a in self.alerts if a["status"] in ["ACTIVE", "ACKNOWLEDGED"])
        
        # Calculate estimated water wastage based on positive deviations of abnormal readings
        wastage_litres = 0.0
        for an in self.anomalies:
            if an["deviation_litres"] > 0:
                wastage_litres += an["deviation_litres"]

        return {
            "total_consumption_litres": round(total_litres, 1),
            "daily_average_litres": daily_avg,
            "abnormal_readings_count": abnormal_count,
            "active_alerts_count": active_alerts,
            "estimated_wastage_litres": round(wastage_litres, 1),
            "efficiency_percentage": 82, # 82% conservation efficiency
            "daily_quota_litres": 175000,
            "last_updated": datetime.now().strftime("%H:%M:%S"),
            "monitoring_nodes_online": 4,
            "total_nodes": 4
        }

    def get_node_telemetry(self) -> list:
        nodes = []
        for loc, meta in LOCATION_BASELINES.items():
            recent = next((r for r in self.readings if r["location"] == loc), None)
            latest_val = recent["consumption"] if recent else meta["mean"]
            latest_status = recent["classification"] if recent else "NORMAL"
            latest_time = recent["timestamp"] if recent else "Recent"
            nodes.append({
                "id": loc,
                "name": meta["name"],
                "latest_consumption": latest_val,
                "unit": meta["unit"],
                "mean_baseline": meta["mean"],
                "min_normal": meta["min_normal"],
                "max_normal": meta["max_normal"],
                "status": latest_status,
                "latest_time": latest_time,
                "capacity": meta["capacity"],
                "level": meta["current_level"]
            })
        return nodes

    def get_chart_data(self, timeframe: str = "7D") -> dict:
        # Prepares aggregated trend data for the main chart
        # Returns labels, actual consumption, normal baseline, and anomaly scatter points
        now = datetime.now()
        
        if timeframe == "24H":
            intervals = 12 # 2-hour intervals
            labels = [(now - timedelta(hours=i*2)).strftime("%H:%M") for i in range(intervals-1, -1, -1)]
            base_curve = [18200, 16400, 15100, 14900, 18500, 24100, 26300, 25800, 23900, 22100, 20800, 21400]
            # actual matches baseline with slight variations + recent reading
            actual = [b + random.randint(-400, 450) for b in base_curve]
            # add anomaly mark
            anomalies = [None] * len(labels)
            anomalies[6] = 31200 # Spike at noon
        elif timeframe == "30D":
            intervals = 15 # every 2 days
            labels = [(now - timedelta(days=i*2)).strftime("%b %d") for i in range(intervals-1, -1, -1)]
            base_curve = [138000 + random.randint(-4000, 4000) for _ in range(intervals)]
            actual = [b + random.randint(-5000, 6000) for b in base_curve]
            anomalies = [None] * len(labels)
            anomalies[8] = 168000
        else: # 7D default
            intervals = 7
            labels = [(now - timedelta(days=i)).strftime("%a %d") for i in range(intervals-1, -1, -1)]
            base_curve = [141000, 139500, 144200, 142000, 146100, 138000, 142850]
            actual = [142500, 138900, 149800, 143100, 168400, 137800, 145920]
            anomalies = [None] * len(labels)
            anomalies[4] = 168400 # Noticeable anomaly on day 5

        return {
            "timeframe": timeframe,
            "labels": labels,
            "baseline": base_curve,
            "actual": actual,
            "anomalies": anomalies,
            "unit": "L"
        }
