"""
AquaMind AI - Anomaly Detection Engine
Modular statistical & rule-based engine designed for Phase 1 Hackathon demonstration,
with interfaces architected for Phase 2 Scikit-Learn Isolation Forest integration.
"""

from datetime import datetime
import statistics

# Location Baselines (Mean Hourly Consumption in Litres and Standard Deviation)
LOCATION_BASELINES = {
    "Tank A": {
        "name": "Tank A (North Academic Block)",
        "mean": 4200.0,
        "std_dev": 350.0,
        "min_normal": 3400.0,
        "max_normal": 5000.0,
        "unit": "L/hr",
        "capacity": 30000,
        "current_level": "76%"
    },
    "Tank B": {
        "name": "Tank B (South Labs & Workshop)",
        "mean": 6100.0,
        "std_dev": 520.0,
        "min_normal": 5000.0,
        "max_normal": 7200.0,
        "unit": "L/hr",
        "capacity": 45000,
        "current_level": "68%"
    },
    "Tank C": {
        "name": "Tank C (Hostels & Dining Facility)",
        "mean": 8400.0,
        "std_dev": 680.0,
        "min_normal": 7000.0,
        "max_normal": 9800.0,
        "unit": "L/hr",
        "capacity": 60000,
        "current_level": "82%"
    },
    "Main Pipeline": {
        "name": "Main Pipeline (Central Inflow Header)",
        "mean": 22500.0,
        "std_dev": 1400.0,
        "min_normal": 19000.0,
        "max_normal": 25500.0,
        "unit": "L/hr",
        "capacity": 150000,
        "current_level": "Nominal Flow"
    }
}

class AnomalyEngine:
    def __init__(self):
        self.baselines = LOCATION_BASELINES

    def evaluate_reading(self, location: str, consumption: float, timestamp: str = None) -> dict:
        """
        Evaluate a water consumption reading against established historical baselines.
        Returns classification (NORMAL, WARNING, CRITICAL), deviation, explanation, and action.
        """
        if location not in self.baselines:
            # Fallback for generic or custom location
            baseline_mean = 5000.0
            max_normal = 6500.0
        else:
            baseline_mean = self.baselines[location]["mean"]
            max_normal = self.baselines[location]["max_normal"]

        diff = consumption - baseline_mean
        percentage_deviation = round((diff / baseline_mean) * 100, 1)

        # Classification thresholds
        if consumption <= max_normal and percentage_deviation <= 20.0:
            classification = "NORMAL"
            severity = "normal"
            explanation = "Consumption is within established expected operational range for this monitoring node."
            recommendation = "Routine continuous monitoring. No physical maintenance required."
            possible_causes = ["Regular institutional schedule", "Nominal fixture flow"]
            is_anomaly = False
        elif percentage_deviation <= 50.0:
            classification = "WARNING"
            severity = "warning"
            explanation = f"Consumption is {percentage_deviation}% above baseline (+{round(diff, 1):,} L). Elevated demand or moderate localized leakage suspected."
            recommendation = f"Verify secondary meter telemetry and schedule inspection of {location} distribution line within 12 hours."
            possible_causes = [
                "Unusual institutional or laboratory demand",
                "Minor fixture drip or faulty float valve",
                "Intermittent pipe joint seepage",
                "Telemetry sensor calibration drift"
            ]
            is_anomaly = True
        else:
            classification = "CRITICAL"
            severity = "critical"
            explanation = f"Significant surge detected: {percentage_deviation}% above historical baseline (+{round(diff, 1):,} L). Immediate investigation required."
            recommendation = f"Priority physical inspection: Dispatch campus facilities team to inspect {location} main valves and pipeline junctions."
            possible_causes = [
                "Underground pipeline rupture or joint separation",
                "Overhead storage tank overflow or stuck float valve",
                "Unattended high-flow commercial/laboratory outlet",
                "Flow sensor telemetry malfunction"
            ]
            is_anomaly = True

        return {
            "location": location,
            "consumption": round(consumption, 1),
            "baseline": round(baseline_mean, 1),
            "deviation_litres": round(diff, 1),
            "deviation_percent": percentage_deviation,
            "classification": classification,
            "severity": severity,
            "is_anomaly": is_anomaly,
            "explanation": explanation,
            "recommendation": recommendation,
            "possible_causes": possible_causes,
            "timestamp": timestamp or datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "disclaimer": "Note: Anomaly detection identifies statistical deviations. Physical inspection is required to confirm cause."
        }

    def predict_ml_isolation_forest_preview(self, feature_vector: list) -> dict:
        """
        Architecture hook for Phase 2 Scikit-Learn IsolationForest integration.
        In Phase 2, this method will load `models/isolation_forest_model.pkl`
        and run model.predict([feature_vector]) -> -1 for outlier, 1 for inlier.
        """
        return {
            "model": "Scikit-Learn IsolationForest (Roadmap Phase 2)",
            "status": "Architecture Ready",
            "features_accepted": ["flow_rate", "rolling_mean_3h", "hour_of_day", "is_weekend"],
            "description": "Unsupervised multidimensional anomaly detection slated for Phase 2."
        }
