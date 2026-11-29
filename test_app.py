"""
Comprehensive Test Suite for AquaMind AI Flask API & Engine
"""

import unittest
import json
from app import app, store

class AquaMindTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
        store.reset_store()

    def test_index_route(self):
        response = self.app.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"AquaMind AI", response.data)
        self.assertIn(b"Smart Water Intelligence", response.data)

    def test_status_endpoint(self):
        response = self.app.get('/api/status')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["app_name"], "AquaMind AI")
        self.assertEqual(data["mode"], "Demonstration Mode")
        self.assertIn("RIT Campus", data["campus_location"])
        self.assertEqual(data["status"], "OPERATIONAL")

    def test_metrics_endpoint(self):
        response = self.app.get('/api/metrics')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIn("total_consumption_litres", data)
        self.assertIn("daily_average_litres", data)
        self.assertIn("abnormal_readings_count", data)
        self.assertIn("active_alerts_count", data)
        self.assertIn("efficiency_percentage", data)

    def test_nodes_endpoint(self):
        response = self.app.get('/api/nodes')
        self.assertEqual(response.status_code, 200)
        nodes = response.get_json()
        self.assertEqual(len(nodes), 4)
        node_ids = [n["id"] for n in nodes]
        self.assertIn("Tank A", node_ids)
        self.assertIn("Tank B", node_ids)
        self.assertIn("Tank C", node_ids)
        self.assertIn("Main Pipeline", node_ids)

    def test_readings_and_filters(self):
        response = self.app.get('/api/readings')
        self.assertEqual(response.status_code, 200)
        readings = response.get_json()
        self.assertGreater(len(readings), 0)

        # Filter by location
        resp_tank_a = self.app.get('/api/readings?location=Tank A')
        self.assertEqual(resp_tank_a.status_code, 200)
        for r in resp_tank_a.get_json():
            self.assertEqual(r["location"], "Tank A")

    def test_simulate_normal(self):
        response = self.app.post('/api/simulate', json={"mode": "normal", "location": "Tank A"})
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["mode"], "normal")
        self.assertEqual(data["reading"]["classification"], "NORMAL")
        self.assertFalse(data["reading"]["is_anomaly"])

    def test_simulate_abnormal(self):
        response = self.app.post('/api/simulate', json={"mode": "abnormal", "location": "Tank B", "severity": "critical"})
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["mode"], "abnormal")
        self.assertIn(data["reading"]["classification"], ["WARNING", "CRITICAL"])
        self.assertTrue(data["reading"]["is_anomaly"])
        self.assertIsNotNone(data["alert"])
        self.assertIn("possible_causes", data["alert"])

    def test_custom_reading(self):
        # Normal reading
        res_normal = self.app.post('/api/readings', json={"location": "Tank A", "consumption": 4250.0})
        self.assertEqual(res_normal.status_code, 201)
        data_n = res_normal.get_json()
        self.assertEqual(data_n["reading"]["classification"], "NORMAL")

        # Massive surge reading
        res_spike = self.app.post('/api/readings', json={"location": "Tank A", "consumption": 11500.0})
        self.assertEqual(res_spike.status_code, 201)
        data_s = res_spike.get_json()
        self.assertEqual(data_s["reading"]["classification"], "CRITICAL")
        self.assertTrue(data_s["reading"]["is_anomaly"])

    def test_alert_lifecycle(self):
        # Trigger an anomaly to create an active alert
        self.app.post('/api/simulate', json={"mode": "abnormal", "location": "Main Pipeline"})
        alerts_resp = self.app.get('/api/alerts?status=ACTIVE')
        alerts = alerts_resp.get_json()
        self.assertGreater(len(alerts), 0)
        target_id = alerts[0]["id"]

        # Acknowledge
        ack_resp = self.app.post(f'/api/alerts/{target_id}/acknowledge')
        self.assertEqual(ack_resp.status_code, 200)
        self.assertEqual(ack_resp.get_json()["status"], "ACKNOWLEDGED")

        # Resolve
        res_resp = self.app.post(f'/api/alerts/{target_id}/resolve', json={"notes": "Line flange checked, tightened."})
        self.assertEqual(res_resp.status_code, 200)
        self.assertEqual(res_resp.get_json()["status"], "RESOLVED")

    def test_charts_and_analytics(self):
        for tf in ["24H", "7D", "30D"]:
            res = self.app.get(f'/api/chart?timeframe={tf}')
            self.assertEqual(res.status_code, 200)
            data = res.get_json()
            self.assertEqual(data["timeframe"], tf)
            self.assertEqual(len(data["labels"]), len(data["actual"]))

        res_analytics = self.app.get('/api/analytics')
        self.assertEqual(res_analytics.status_code, 200)
        analytics = res_analytics.get_json()
        self.assertIn("location_distribution", analytics)
        self.assertIn("weekly_comparison", analytics)
        self.assertIn("future_forecast", analytics)

    def test_reset(self):
        res = self.app.post('/api/reset')
        self.assertEqual(res.status_code, 200)
        metrics = self.app.get('/api/metrics').get_json()
        self.assertIsNotNone(metrics)

if __name__ == '__main__':
    unittest.main()
