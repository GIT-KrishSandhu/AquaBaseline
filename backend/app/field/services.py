"""Business logic services for AquaBaseline Field (Mode A)."""

import json
import uuid
import datetime
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional, Tuple
from fastapi import HTTPException

from ..db import get_db_connection, submit_feedback, get_alerts, set_scenario
from ..sim import BUILDINGS, simulate_raw, aggregate_hourly
from ..model import train_and_score
from .db import (
    BUILDING_NAMES, DEMO_STATE, ensure_field_db_ready, get_worker_by_id,
    get_meters, default_assignee_for_building, is_uuid_applied, mark_uuid_applied, utc_now_iso,
)
from .state_machine import validate_transition

PRIORITY_BY_TYPE = {"night_leak": "high", "tank_overflow": "high", "stuck_meter": "medium", "data_gap": "low"}
OUTCOME_TO_ALERT_FEEDBACK = {"real_leak_fixed": "real_leak", "false_alarm": "false_alarm", "meter_error": "meter_error"}


def _plain_reason(building_id: str, issue_type: str, scored_df: pd.DataFrame) -> Tuple[str, str]:
    b_name = BUILDING_NAMES.get(building_id, building_id)
    if issue_type == "night_leak":
        night_df = scored_df[(scored_df["day"] >= 28) & (scored_df["hour"].isin([2, 3]))]
        max_rel = float(night_df["rel"].max()) if len(night_df) > 0 else 9.8
        mult = max(2.5, round(max_rel, 1))
        return (f"Leak alert: {b_name}", f"Night flow about {mult}x usual since 02:00")
    if issue_type == "tank_overflow":
        return (f"Tank overflow alert: {b_name}", "Steady high flow overnight (00:00-06:00), possible tank overflow")
    if issue_type == "stuck_meter":
        return (f"Meter check: {b_name}", "Meter readings repeated the same value for 6 hours")
    return (f"Data gap: {b_name}", "No readings received from meter gateway for 4 hours")


def _extract_24h_series(scored_df: pd.DataFrame, day_num: int = 30) -> List[Dict[str, Any]]:
    day_df = scored_df[scored_df["day"] == day_num]
    if len(day_df) == 0:
        day_df = scored_df.tail(24)
    return [
        {
            "t": r["t"].isoformat() if hasattr(r["t"], "isoformat") else str(r["t"]),
            "hour": int(r["hour"]),
            "flow": round(float(r["flow"]), 1) if pd.notna(r["flow"]) else 0.0,
            "expected_lo": round(float(r["expected_lo"]), 1),
            "expected_hi": round(float(r["expected_hi"]), 1),
            "rel": round(float(r["rel"]), 2),
            "flag": bool(r["flag"]),
            "alert": bool(r["alert"]),
        }
        for _, r in day_df.iterrows()
    ]


def _create_notifications_for_job(conn, worker_id: str, work_order_id: str, title: str, body: str, language: str = "en") -> None:
    now = utc_now_iso()
    for ch in ["app", "telegram_preview", "whatsapp_preview", "sms_preview"]:
        ch_body = body if ch == "app" else f"[{ch.replace('_preview', '').upper()} PREVIEW] {body}"
        conn.execute(
            "INSERT INTO notifications (worker_id, work_order_id, channel, title, body, language, sent_at, read_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)",
            (worker_id, work_order_id, ch, title, ch_body, language, now),
        )


def sync_aquabaseline_alerts_to_work_orders() -> int:
    ensure_field_db_ready()
    alerts = get_alerts()
    conn = get_db_connection()
    created = 0
    for a in alerts:
        if conn.execute("SELECT id FROM work_orders WHERE alert_id = ?", (a["id"],)).fetchone():
            continue
        b_id = a["building_id"]
        wo_id = f"WO-{uuid.uuid4().hex[:6].upper()}"
        assignee = default_assignee_for_building(b_id)
        now = utc_now_iso()
        raw = simulate_raw(b_id, days=35, seed=7, scenario={"building_id": b_id, "type": "night_leak", "start_day": 30, "nights": 3})
        h = aggregate_hourly(raw)
        scored, _, _ = train_and_score(h, hour_aware=True)
        series = _extract_24h_series(scored, 30)
        title = f"Leak alert: {a['building_name']}"
        reason = a["reason"]
        conn.execute(
            "INSERT INTO work_orders (id, alert_id, building_id, type, title, reason, priority, status, escalated, assignee_id, created_at, series_json, sla_ack_seconds) VALUES (?, ?, ?, 'night_leak', ?, ?, 'high', 'new', 0, ?, ?, ?, 900)",
            (wo_id, a["id"], b_id, title, reason, assignee, now, json.dumps(series)),
        )
        conn.execute(
            "INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, 'system', NULL, 'new', ?, 'Created from AquaBaseline Alert')",
            (wo_id, now),
        )
        _create_notifications_for_job(conn, assignee, wo_id, title, reason)
        created += 1
    conn.commit()
    conn.close()
    return created


def trigger_demo_scenario(building_id: str, issue_type: str, magnitude: Optional[float] = None) -> Dict[str, Any]:
    ensure_field_db_ready()
    if building_id not in BUILDINGS:
        raise HTTPException(status_code=404, detail=f"Unknown building '{building_id}'")
    if issue_type not in PRIORITY_BY_TYPE:
        raise HTTPException(status_code=400, detail=f"Unknown issue type '{issue_type}'")

    alert_id = None
    if issue_type in ("night_leak", "tank_overflow"):
        set_scenario({"building_id": building_id, "type": issue_type, "start_day": 30, "nights": 3, "magnitude": magnitude})
        matching = [a for a in get_alerts() if a["building_id"] == building_id]
        if matching:
            alert_id = matching[0]["id"]

    raw = simulate_raw(building_id, days=35, seed=7, scenario={"building_id": building_id, "type": issue_type, "start_day": 30, "nights": 3, "magnitude": magnitude})
    h = aggregate_hourly(raw)
    scored, _, _ = train_and_score(h, hour_aware=True)
    title, reason = _plain_reason(building_id, issue_type, scored)
    series = _extract_24h_series(scored, 30)

    wo_id = f"WO-{uuid.uuid4().hex[:6].upper()}"
    priority = PRIORITY_BY_TYPE[issue_type]
    assignee = default_assignee_for_building(building_id)
    now = utc_now_iso()

    conn = get_db_connection()
    conn.execute(
        "INSERT INTO work_orders (id, alert_id, building_id, type, title, reason, priority, status, escalated, assignee_id, created_at, series_json, sla_ack_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, 'new', 0, ?, ?, ?, 900)",
        (wo_id, alert_id, building_id, issue_type, title, reason, priority, assignee, now, json.dumps(series)),
    )
    conn.execute(
        "INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, 'system', NULL, 'new', ?, ?)",
        (wo_id, now, f"Triggered simulated {issue_type}"),
    )
    _create_notifications_for_job(conn, assignee, wo_id, title, reason)
    conn.commit()
    conn.close()
    return get_work_order_detail(wo_id)


def check_and_escalate_overdue_jobs() -> int:
    ensure_field_db_ready()
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM work_orders WHERE status = 'new' AND escalated = 0").fetchall()
    now_dt = datetime.datetime.now(datetime.timezone.utc)
    speed = max(float(DEMO_STATE.get("speed_factor", 15.0)), 1.0)
    escalated_count = 0

    for r in rows:
        created_dt = datetime.datetime.fromisoformat(r["created_at"])
        if created_dt.tzinfo is None:
            created_dt = created_dt.replace(tzinfo=datetime.timezone.utc)
        if (now_dt - created_dt).total_seconds() >= (float(r["sla_ack_seconds"]) / speed):
            conn.execute("UPDATE work_orders SET escalated = 1 WHERE id = ?", (r["id"],))
            conn.execute(
                "INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, 'sla_monitor', 'new', 'new', ?, 'Escalated to supervisor after SLA timeout')",
                (r["id"], utc_now_iso()),
            )
            _create_notifications_for_job(conn, "sup_sunita", r["id"], f"Escalated: {r['title']}", f"Job {r['id']} was not accepted within SLA window.")
            escalated_count += 1

    conn.commit()
    conn.close()
    return escalated_count


def _format_work_order_row(r) -> Dict[str, Any]:
    w = get_worker_by_id(r["assignee_id"])
    return {
        "id": r["id"],
        "alert_id": r["alert_id"],
        "building_id": r["building_id"],
        "building_name": BUILDING_NAMES.get(r["building_id"], r["building_id"]),
        "type": r["type"],
        "title": r["title"],
        "reason": r["reason"],
        "priority": r["priority"],
        "status": r["status"],
        "escalated": bool(r["escalated"]),
        "assignee_id": r["assignee_id"],
        "assignee_name": w["name"] if w else r["assignee_id"],
        "created_at": r["created_at"],
        "acknowledged_at": r["acknowledged_at"],
        "arrived_at": r["arrived_at"],
        "resolved_at": r["resolved_at"],
        "verified_at": r["verified_at"],
        "outcome": r["outcome"],
        "cause": r["cause"],
        "parts": r["parts"],
        "notes": r["notes"],
        "verification_result": r["verification_result"],
        "sla_ack_seconds": r["sla_ack_seconds"],
        "is_simulated": True,
    }


def list_work_orders(assignee_id: Optional[str] = None, status: Optional[str] = None, building_id: Optional[str] = None) -> List[Dict[str, Any]]:
    check_and_escalate_overdue_jobs()
    conn = get_db_connection()
    query = "SELECT * FROM work_orders WHERE 1=1"
    params: List[Any] = []
    if assignee_id:
        query += " AND assignee_id = ?"
        params.append(assignee_id)
    if status:
        query += " AND status = ?"
        params.append(status)
    if building_id:
        query += " AND building_id = ?"
        params.append(building_id)
    query += " ORDER BY created_at DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [_format_work_order_row(r) for r in rows]


def get_work_order_detail(wo_id: str) -> Dict[str, Any]:
    check_and_escalate_overdue_jobs()
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Work order '{wo_id}' not found.")
    events = [dict(e) for e in conn.execute("SELECT * FROM work_order_events WHERE work_order_id = ? ORDER BY id ASC", (wo_id,)).fetchall()]
    evidence = [dict(ev) for ev in conn.execute("SELECT * FROM evidence WHERE work_order_id = ? ORDER BY id ASC", (wo_id,)).fetchall()]
    conn.close()
    base = _format_work_order_row(r)
    base["series"] = json.loads(r["series_json"] or "[]")
    base["events"] = events
    base["evidence"] = evidence
    return base


def acknowledge_work_order(wo_id: str, worker_id: str = "w_ramesh", client_uuid: Optional[str] = None) -> Dict[str, Any]:
    if is_uuid_applied(client_uuid):
        return get_work_order_detail(wo_id)
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    validate_transition(r["status"], "acknowledged")
    now = utc_now_iso()
    conn.execute("UPDATE work_orders SET status = 'acknowledged', acknowledged_at = COALESCE(acknowledged_at, ?) WHERE id = ?", (now, wo_id))
    conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, ?, ?, 'acknowledged', ?, 'Accepted by worker')", (wo_id, worker_id, r["status"], now))
    conn.commit()
    conn.close()
    mark_uuid_applied(client_uuid)
    return get_work_order_detail(wo_id)


def change_work_order_status(wo_id: str, to_status: str, actor_id: str = "w_ramesh", note: Optional[str] = None, client_uuid: Optional[str] = None) -> Dict[str, Any]:
    if is_uuid_applied(client_uuid):
        return get_work_order_detail(wo_id)
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    validate_transition(r["status"], to_status)
    now = utc_now_iso()
    if to_status == "inspecting":
        conn.execute("UPDATE work_orders SET status = ?, arrived_at = COALESCE(arrived_at, ?) WHERE id = ?", (to_status, now, wo_id))
    else:
        conn.execute("UPDATE work_orders SET status = ? WHERE id = ?", (to_status, wo_id))
    conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, ?, ?, ?, ?, ?)", (wo_id, actor_id, r["status"], to_status, now, note))
    conn.commit()
    conn.close()
    mark_uuid_applied(client_uuid)
    return get_work_order_detail(wo_id)


def scan_meter_qr(wo_id: str, qr_code: str, actor_id: str = "w_ramesh") -> Dict[str, Any]:
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    matched = next((m for m in get_meters() if m["qr_code"] == qr_code or m["id"] == qr_code), None)
    if not matched:
        conn.close()
        raise HTTPException(status_code=422, detail=f"Unrecognized meter QR code '{qr_code}'.")
    if matched["building_id"] != r["building_id"]:
        conn.close()
        raise HTTPException(status_code=422, detail=f"Wrong building! Meter {matched['id']} belongs to {BUILDING_NAMES.get(matched['building_id'])}, not {BUILDING_NAMES.get(r['building_id'])}.")
    now = utc_now_iso()
    if r["status"] in ("acknowledged", "en_route"):
        validate_transition(r["status"], "inspecting")
        conn.execute("UPDATE work_orders SET status = 'inspecting', arrived_at = COALESCE(arrived_at, ?) WHERE id = ?", (now, wo_id))
        conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, ?, ?, 'inspecting', ?, ?)", (wo_id, actor_id, r["status"], now, f"Confirmed meter {matched['id']} via QR scan"))
    conn.commit()
    conn.close()
    return {"status": "confirmed", "meter": matched, "work_order": get_work_order_detail(wo_id)}


def add_evidence(wo_id: str, kind: str, path_or_text: str) -> Dict[str, Any]:
    conn = get_db_connection()
    if not conn.execute("SELECT id FROM work_orders WHERE id = ?", (wo_id,)).fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    conn.execute("INSERT INTO evidence (work_order_id, kind, path_or_text, created_at) VALUES (?, ?, ?, ?)", (wo_id, kind, path_or_text, utc_now_iso()))
    conn.commit()
    conn.close()
    return get_work_order_detail(wo_id)


def resolve_work_order(wo_id: str, outcome: str, actor_id: str = "w_ramesh", cause: Optional[str] = None, parts: Optional[str] = None, notes: Optional[str] = None, client_uuid: Optional[str] = None) -> Dict[str, Any]:
    if outcome not in OUTCOME_TO_ALERT_FEEDBACK:
        raise HTTPException(status_code=400, detail=f"Invalid outcome '{outcome}'.")
    if is_uuid_applied(client_uuid):
        return get_work_order_detail(wo_id)
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")

    target_status = "fixed_pending_verification" if outcome == "real_leak_fixed" else ("closed_false_alarm" if outcome == "false_alarm" else "closed_meter_error")
    verif_state = "pending" if outcome == "real_leak_fixed" else None
    validate_transition(r["status"], target_status)
    now = utc_now_iso()
    conn.execute("UPDATE work_orders SET status = ?, resolved_at = ?, outcome = ?, cause = ?, parts = ?, notes = ?, verification_result = ? WHERE id = ?",
                 (target_status, now, outcome, cause, parts, notes, verif_state, wo_id))
    conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, ?, ?, ?, ?, ?)",
                 (wo_id, actor_id, r["status"], target_status, now, f"Outcome: {outcome}"))
    conn.commit()
    alert_id = r["alert_id"]
    conn.close()

    if alert_id is not None:
        submit_feedback(alert_id=int(alert_id), outcome=OUTCOME_TO_ALERT_FEEDBACK[outcome], note=f"[Field {wo_id}] {cause or ''} {notes or ''}".strip())

    mark_uuid_applied(client_uuid)
    return get_work_order_detail(wo_id)


def run_verification_check(wo_id: str) -> Dict[str, Any]:
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    if r["status"] == "verified":
        conn.close()
        return {"result": "verified", "explanation": "Water flow returned to normal baseline.", "work_order": get_work_order_detail(wo_id)}
    if r["status"] == "reopened":
        conn.close()
        return {"result": "reopened", "explanation": "Flow still high at 03:00. Job reopened and supervisor notified.", "work_order": get_work_order_detail(wo_id)}
    if r["status"] != "fixed_pending_verification":
        conn.close()
        return {"result": r["verification_result"] or "none", "explanation": f"Job is currently '{r['status']}'.", "work_order": get_work_order_detail(wo_id)}

    forced = DEMO_STATE.get("forced_verification")
    b_id = r["building_id"]
    if forced == "reopened":
        is_normal, high_hour = False, "03:00"
    elif forced == "verified":
        is_normal, high_hour = True, ""
    else:
        raw = simulate_raw(b_id, days=35, seed=99, scenario=None)
        scored, _, _ = train_and_score(aggregate_hourly(raw), hour_aware=True)
        post = scored[scored["day"] == 34].head(6)
        is_normal = (float(post["rel"].max()) < 2.0) and (not bool(post["flag"].any())) if len(post) > 0 else True
        high_hour = "03:00"

    now = utc_now_iso()
    if is_normal:
        conn.execute("UPDATE work_orders SET status = 'verified', verified_at = ?, verification_result = 'verified' WHERE id = ?", (now, wo_id))
        conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, 'verifier', 'fixed_pending_verification', 'verified', ?, 'Post-fix flow returned to normal')", (wo_id, now))
        explanation, res_str = "Verified: 6-hour post-fix flow returned to normal (< 2.0x usual).", "verified"
    else:
        conn.execute("UPDATE work_orders SET status = 'reopened', verification_result = 'reopened' WHERE id = ?", (wo_id,))
        conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, 'verifier', 'fixed_pending_verification', 'reopened', ?, 'Flow still high at 03:00; reopened')", (wo_id, now))
        _create_notifications_for_job(conn, "sup_sunita", wo_id, f"Reopened: {r['title']}", f"Flow still high at {high_hour} after repair report.")
        explanation, res_str = f"Flow still high at {high_hour}. Job reopened and supervisor notified.", "reopened"

    conn.commit()
    conn.close()
    return {"result": res_str, "explanation": explanation, "work_order": get_work_order_detail(wo_id)}


def reassign_work_order(wo_id: str, new_assignee_id: str, actor_id: str = "sup_sunita") -> Dict[str, Any]:
    actor = get_worker_by_id(actor_id)
    if not actor or actor["role"] != "supervisor":
        raise HTTPException(status_code=403, detail="Only supervisors can reassign work orders.")
    target = get_worker_by_id(new_assignee_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"Worker '{new_assignee_id}' not found.")
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM work_orders WHERE id = ?", (wo_id,)).fetchone()
    if not r:
        conn.close()
        raise HTTPException(status_code=404, detail="Work order not found.")
    now = utc_now_iso()
    conn.execute("UPDATE work_orders SET assignee_id = ? WHERE id = ?", (new_assignee_id, wo_id))
    conn.execute("INSERT INTO work_order_events (work_order_id, actor_id, from_status, to_status, at, note) VALUES (?, ?, ?, ?, ?, ?)", (wo_id, actor_id, r["status"], r["status"], now, f"Reassigned to {target['name']}"))
    _create_notifications_for_job(conn, new_assignee_id, wo_id, f"Assigned: {r['title']}", r["reason"])
    conn.commit()
    conn.close()
    return get_work_order_detail(wo_id)


def get_notifications(worker_id: Optional[str] = None) -> List[Dict[str, Any]]:
    check_and_escalate_overdue_jobs()
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM notifications WHERE worker_id = ? ORDER BY id DESC", (worker_id,)).fetchall() if worker_id else conn.execute("SELECT * FROM notifications ORDER BY id DESC").fetchall()
    conn.close()
    return [{**dict(r), "is_preview": r["channel"] != "app"} for r in rows]


def mark_notification_read(notif_id: int) -> Dict[str, Any]:
    conn = get_db_connection()
    conn.execute("UPDATE notifications SET read_at = ? WHERE id = ?", (utc_now_iso(), notif_id))
    conn.commit()
    row = conn.execute("SELECT * FROM notifications WHERE id = ?", (notif_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return {**dict(row), "is_preview": row["channel"] != "app"}


def get_supervisor_summary() -> Dict[str, Any]:
    check_and_escalate_overdue_jobs()
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM work_orders").fetchall()
    conn.close()
    open_statuses = {"new", "acknowledged", "en_route", "inspecting", "fixed_pending_verification", "reopened"}
    open_jobs = sum(1 for r in rows if r["status"] in open_statuses)
    unack = sum(1 for r in rows if r["status"] == "new")
    reopened = sum(1 for r in rows if r["status"] == "reopened")
    escalated = sum(1 for r in rows if bool(r["escalated"]) and r["status"] in open_statuses)

    ack_secs, fix_secs = [], []
    fixed_attempts, verified_count = 0, 0
    building_leaks: Dict[str, int] = {}

    for r in rows:
        created = datetime.datetime.fromisoformat(r["created_at"])
        if r["acknowledged_at"]:
            ack_secs.append(max(0.0, (datetime.datetime.fromisoformat(r["acknowledged_at"]) - created).total_seconds()))
        if r["resolved_at"]:
            fix_secs.append(max(0.0, (datetime.datetime.fromisoformat(r["resolved_at"]) - created).total_seconds()))
        if r["outcome"] == "real_leak_fixed":
            fixed_attempts += 1
            if r["status"] == "verified":
                verified_count += 1
            building_leaks[r["building_id"]] = building_leaks.get(r["building_id"], 0) + 1

    return {
        "open_jobs": open_jobs,
        "unacknowledged_jobs": unack,
        "reopened_jobs": reopened,
        "escalated_jobs": escalated,
        "avg_ack_seconds": round(float(np.mean(ack_secs)), 1) if ack_secs else None,
        "avg_fix_seconds": round(float(np.mean(fix_secs)), 1) if fix_secs else None,
        "verified_rate_pct": round((verified_count / float(fixed_attempts)) * 100.0, 1) if fixed_attempts > 0 else 100.0,
        "repeat_leaks_7d": sum(1 for cnt in building_leaks.values() if cnt >= 2),
        "is_demo_values": True,
    }


def reset_field_demo() -> Dict[str, Any]:
    ensure_field_db_ready()
    DEMO_STATE["speed_factor"] = 15.0
    DEMO_STATE["forced_verification"] = None
    conn = get_db_connection()
    for tbl in ("work_order_events", "evidence", "notifications", "sync_log", "work_orders"):
        conn.execute(f"DELETE FROM {tbl}")
    conn.commit()
    conn.close()
    sample = trigger_demo_scenario("hostel", "night_leak", 1000.0)
    return {"status": "reset", "seeded_work_order_id": sample["id"]}

