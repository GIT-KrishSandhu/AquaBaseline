"""SQLite schema and seeding for AquaBaseline Field."""

import os
import json
import datetime
from typing import Dict, Any, List, Optional

from ..db import get_db_connection

if os.environ.get("VERCEL"):
    UPLOAD_DIR = "/tmp/field_uploads"
else:
    UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "uploads")

DEMO_STATE: Dict[str, Any] = {
    "speed_factor": 15.0,
    "forced_verification": None,
}

BUILDING_NAMES = {
    "hostel": "Hostel Block A",
    "canteen": "Canteen",
    "academic": "Academic Block B",
}

SEED_WORKERS = [
    {"id": "w_ramesh", "name": "Ramesh Kumar (Demo)", "role": "worker", "language": "en", "phone_masked": "+91-98***-***12", "buildings": ["hostel", "academic"], "on_duty": True},
    {"id": "w_anita", "name": "Anita Devi (Demo)", "role": "worker", "language": "hi", "phone_masked": "+91-98***-***34", "buildings": ["canteen", "hostel"], "on_duty": True},
    {"id": "w_vikram", "name": "Vikram Singh (Demo)", "role": "worker", "language": "en", "phone_masked": "+91-98***-***56", "buildings": ["academic", "canteen"], "on_duty": False},
    {"id": "sup_sunita", "name": "Sunita Sharma (Demo)", "role": "supervisor", "language": "en", "phone_masked": "+91-98***-***01", "buildings": ["hostel", "canteen", "academic"], "on_duty": True},
]

SEED_METERS = [
    {"id": "M-HST-01", "building_id": "hostel", "qr_code": "AQUA:M-HST-01", "location_hint": "Main inlet valve, Ground Floor East", "kind": "inlet"},
    {"id": "M-HST-02", "building_id": "hostel", "qr_code": "AQUA:M-HST-02", "location_hint": "Overhead tank riser, Roof Terrace", "kind": "tank"},
    {"id": "M-CNT-01", "building_id": "canteen", "qr_code": "AQUA:M-CNT-01", "location_hint": "Kitchen supply line, Rear Courtyard", "kind": "inlet"},
    {"id": "M-CNT-02", "building_id": "canteen", "qr_code": "AQUA:M-CNT-02", "location_hint": "Booster pump room, Basement", "kind": "pump"},
    {"id": "M-ACD-01", "building_id": "academic", "qr_code": "AQUA:M-ACD-01", "location_hint": "Main riser shaft, Ground Floor", "kind": "inlet"},
    {"id": "M-ACD-02", "building_id": "academic", "qr_code": "AQUA:M-ACD-02", "location_hint": "North wing sump pump, Utility Yard", "kind": "pump"},
]


def utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def init_field_db() -> None:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    conn = get_db_connection()
    c = conn.cursor()

    c.execute("""CREATE TABLE IF NOT EXISTS workers (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'en', phone_masked TEXT NOT NULL,
        buildings_json TEXT NOT NULL, on_duty INTEGER NOT NULL DEFAULT 1);""")
    c.execute("""CREATE TABLE IF NOT EXISTS meters (
        id TEXT PRIMARY KEY, building_id TEXT NOT NULL, qr_code TEXT NOT NULL,
        location_hint TEXT NOT NULL, kind TEXT NOT NULL);""")
    c.execute("""CREATE TABLE IF NOT EXISTS work_orders (
        id TEXT PRIMARY KEY, alert_id INTEGER, building_id TEXT NOT NULL,
        type TEXT NOT NULL, title TEXT NOT NULL, reason TEXT NOT NULL,
        priority TEXT NOT NULL, status TEXT NOT NULL, escalated INTEGER NOT NULL DEFAULT 0,
        assignee_id TEXT NOT NULL, created_at TEXT NOT NULL, acknowledged_at TEXT,
        arrived_at TEXT, resolved_at TEXT, verified_at TEXT, outcome TEXT, cause TEXT,
        parts TEXT, notes TEXT, verification_result TEXT,
        series_json TEXT NOT NULL DEFAULT '[]', sla_ack_seconds INTEGER NOT NULL DEFAULT 900);""")
    c.execute("""CREATE TABLE IF NOT EXISTS work_order_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, work_order_id TEXT NOT NULL, actor_id TEXT NOT NULL,
        from_status TEXT, to_status TEXT NOT NULL, at TEXT NOT NULL, note TEXT);""")
    c.execute("""CREATE TABLE IF NOT EXISTS evidence (
        id INTEGER PRIMARY KEY AUTOINCREMENT, work_order_id TEXT NOT NULL, kind TEXT NOT NULL,
        path_or_text TEXT NOT NULL, created_at TEXT NOT NULL);""")
    c.execute("""CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT, worker_id TEXT NOT NULL, work_order_id TEXT NOT NULL,
        channel TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'en', sent_at TEXT NOT NULL, read_at TEXT);""")
    c.execute("""CREATE TABLE IF NOT EXISTS sync_log (
        client_uuid TEXT PRIMARY KEY, applied_at TEXT NOT NULL);""")

    if c.execute("SELECT COUNT(*) FROM workers").fetchone()[0] == 0:
        for w in SEED_WORKERS:
            c.execute("INSERT INTO workers VALUES (?, ?, ?, ?, ?, ?, ?)",
                      (w["id"], w["name"], w["role"], w["language"], w["phone_masked"], json.dumps(w["buildings"]), 1 if w["on_duty"] else 0))

    if c.execute("SELECT COUNT(*) FROM meters").fetchone()[0] == 0:
        for m in SEED_METERS:
            c.execute("INSERT INTO meters VALUES (?, ?, ?, ?, ?)",
                      (m["id"], m["building_id"], m["qr_code"], m["location_hint"], m["kind"]))

    conn.commit()
    conn.close()


def ensure_field_db_ready() -> None:
    conn = get_db_connection()
    row = conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='workers'").fetchone()
    conn.close()
    if not row:
        init_field_db()


def get_workers() -> List[Dict[str, Any]]:
    ensure_field_db_ready()
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM workers").fetchall()
    conn.close()
    return [{"id": r["id"], "name": r["name"], "role": r["role"], "language": r["language"], "phone_masked": r["phone_masked"], "buildings": json.loads(r["buildings_json"]), "on_duty": bool(r["on_duty"])} for r in rows]


def get_worker_by_id(worker_id: str) -> Optional[Dict[str, Any]]:
    return next((w for w in get_workers() if w["id"] == worker_id), None)


def get_meters(building_id: Optional[str] = None) -> List[Dict[str, Any]]:
    ensure_field_db_ready()
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM meters WHERE building_id = ?", (building_id,)).fetchall() if building_id else conn.execute("SELECT * FROM meters").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def default_assignee_for_building(building_id: str) -> str:
    workers = get_workers()
    for w in workers:
        if w["role"] == "worker" and w["on_duty"] and building_id in w["buildings"]:
            return w["id"]
    return "w_ramesh"


def is_uuid_applied(client_uuid: Optional[str]) -> bool:
    if not client_uuid:
        return False
    ensure_field_db_ready()
    conn = get_db_connection()
    row = conn.execute("SELECT 1 FROM sync_log WHERE client_uuid = ?", (client_uuid,)).fetchone()
    conn.close()
    return row is not None


def mark_uuid_applied(client_uuid: Optional[str]) -> None:
    if not client_uuid:
        return
    conn = get_db_connection()
    conn.execute("INSERT OR IGNORE INTO sync_log (client_uuid, applied_at) VALUES (?, ?)", (client_uuid, utc_now_iso()))
    conn.commit()
    conn.close()
