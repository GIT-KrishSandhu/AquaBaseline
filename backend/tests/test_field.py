"""Comprehensive pytest suite for AquaBaseline Field (Mode A)."""

import os
import json
import datetime
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db import init_db, seed_all_buildings, get_db_connection
from app.field.db import init_field_db
from app.field.services import reset_field_demo

init_db()
init_field_db()
seed_all_buildings()

client = TestClient(app)


def test_field_health_and_seed():
    r = client.get("/api/field/health")
    assert r.status_code == 200
    assert r.json()["mode"] == "A"
    assert r.json()["simulated"] is True

    workers = client.get("/api/field/workers").json()
    assert len(workers) == 4
    meters = client.get("/api/field/meters").json()
    assert len(meters) == 6


def test_state_machine_and_illegal_transition_409():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "hostel", "type": "night_leak"})
    assert tr.status_code == 200
    wo_id = tr.json()["id"]
    assert tr.json()["status"] == "new"

    bad = client.post(f"/api/field/work-orders/{wo_id}/status", json={"to": "inspecting"})
    assert bad.status_code == 409

    ack = client.post(f"/api/field/work-orders/{wo_id}/acknowledge", json={"worker_id": "w_ramesh"})
    assert ack.status_code == 200
    assert ack.json()["status"] == "acknowledged"

    en_route = client.post(f"/api/field/work-orders/{wo_id}/status", json={"to": "en_route"})
    assert en_route.status_code == 200
    assert en_route.json()["status"] == "en_route"


def test_qr_scan_mismatch_422():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "hostel", "type": "night_leak"})
    wo_id = tr.json()["id"]
    client.post(f"/api/field/work-orders/{wo_id}/acknowledge", json={"worker_id": "w_ramesh"})

    bad_scan = client.post(f"/api/field/work-orders/{wo_id}/scan", json={"qr_code": "AQUA:M-CNT-01"})
    assert bad_scan.status_code == 422

    ok_scan = client.post(f"/api/field/work-orders/{wo_id}/scan", json={"qr_code": "AQUA:M-HST-01"})
    assert ok_scan.status_code == 200
    assert ok_scan.json()["work_order"]["status"] == "inspecting"


def test_evidence_upload_limits():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "canteen", "type": "tank_overflow"})
    wo_id = tr.json()["id"]

    bad_file = client.post(
        f"/api/field/work-orders/{wo_id}/evidence",
        files={"file": ("test.txt", b"hello", "text/plain")},
    )
    assert bad_file.status_code == 400

    ok_file = client.post(
        f"/api/field/work-orders/{wo_id}/evidence",
        files={"file": ("leak.jpg", b"\xff\xd8\xff\xe0dummyjpeg", "image/jpeg")},
    )
    assert ok_file.status_code == 200
    assert len(ok_file.json()["evidence"]) == 1


def test_verification_both_outcomes_and_alert_feedback():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "hostel", "type": "night_leak"})
    wo_id = tr.json()["id"]
    alert_id = tr.json()["alert_id"]

    client.post(f"/api/field/work-orders/{wo_id}/acknowledge", json={"worker_id": "w_ramesh"})
    client.post(f"/api/field/work-orders/{wo_id}/scan", json={"qr_code": "AQUA:M-HST-01"})

    res = client.post(
        f"/api/field/work-orders/{wo_id}/resolve",
        json={"outcome": "real_leak_fixed", "cause": "float_valve", "parts": "New brass float"},
    )
    assert res.status_code == 200
    assert res.json()["status"] == "fixed_pending_verification"

    if alert_id is not None:
        alerts = client.get("/api/alerts").json()
        linked = next(a for a in alerts if a["id"] == alert_id)
        assert linked["status"] == "real_leak"

    client.post("/api/field/demo/force-verification", json={"result": "reopened"})
    v1 = client.get(f"/api/field/work-orders/{wo_id}/verification")
    assert v1.status_code == 200
    assert v1.json()["result"] == "reopened"
    assert v1.json()["work_order"]["status"] == "reopened"

    client.post(f"/api/field/work-orders/{wo_id}/resolve", json={"outcome": "real_leak_fixed", "cause": "pipe_joint"})
    client.post("/api/field/demo/force-verification", json={"result": "verified"})
    v2 = client.get(f"/api/field/work-orders/{wo_id}/verification")
    assert v2.status_code == 200
    assert v2.json()["result"] == "verified"
    assert v2.json()["work_order"]["status"] == "verified"


def test_idempotent_offline_sync():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "academic", "type": "night_leak"})
    wo_id = tr.json()["id"]

    sync_payload = {
        "actions": [
            {
                "client_uuid": "uuid-sync-test-1",
                "type": "acknowledge",
                "work_order_id": wo_id,
                "payload": {"worker_id": "w_ramesh"},
            }
        ]
    }
    s1 = client.post("/api/field/sync", json=sync_payload)
    assert s1.status_code == 200
    s2 = client.post("/api/field/sync", json=sync_payload)
    assert s2.status_code == 200

    detail = client.get(f"/api/field/work-orders/{wo_id}").json()
    ack_events = [e for e in detail["events"] if e["to_status"] == "acknowledged"]
    assert len(ack_events) == 1


def test_reassign_permissions_and_sla_escalation():
    reset_field_demo()
    tr = client.post("/api/field/demo/trigger", json={"building_id": "hostel", "type": "night_leak"})
    wo_id = tr.json()["id"]

    bad_re = client.post(f"/api/field/work-orders/{wo_id}/reassign", json={"assignee_id": "w_anita", "actor_id": "w_ramesh"})
    assert bad_re.status_code == 403

    ok_re = client.post(f"/api/field/work-orders/{wo_id}/reassign", json={"assignee_id": "w_anita", "actor_id": "sup_sunita"})
    assert ok_re.status_code == 200
    assert ok_re.json()["assignee_id"] == "w_anita"

    old_time = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=5)).isoformat()
    conn = get_db_connection()
    conn.execute("UPDATE work_orders SET created_at = ? WHERE id = ?", (old_time, wo_id))
    conn.commit()
    conn.close()

    summary = client.get("/api/field/supervisor/summary").json()
    assert summary["escalated_jobs"] >= 1
    wo = client.get(f"/api/field/work-orders/{wo_id}").json()
    assert wo["escalated"] is True


def test_i18n_en_hi_key_parity():
    pack_i18n = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "..", "AquaBaseline_Field_Pack", "spec", "i18n_en_hi.json")
    )
    if os.path.exists(pack_i18n):
        with open(pack_i18n, "r", encoding="utf-8") as f:
            data = json.load(f)
        en_keys = set(data["en"].keys())
        hi_keys = set(data["hi"].keys())
        assert en_keys == hi_keys, f"Missing keys: {en_keys ^ hi_keys}"

