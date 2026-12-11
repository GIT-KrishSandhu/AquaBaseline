"""FastAPI Router for AquaBaseline Field (/api/field/*)."""

import os
import uuid
from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from fastapi.responses import FileResponse, Response
from typing import Optional, List

from .schemas import (
    WorkerItem, LoginRequest, LoginResponse, MeterItem, WorkOrderSummary, WorkOrderDetail,
    AcknowledgeRequest, StatusChangeRequest, ScanRequest, NoteEvidenceRequest, ResolveRequest,
    ReassignRequest, NotificationItem, SupervisorSummary, SyncRequest, DemoTriggerRequest,
    DemoSpeedRequest, ForceVerificationRequest,
)
from .db import DEMO_STATE, UPLOAD_DIR, ensure_field_db_ready, get_workers, get_worker_by_id, get_meters
from .services import (
    list_work_orders, get_work_order_detail, acknowledge_work_order, change_work_order_status,
    scan_meter_qr, add_evidence, resolve_work_order, run_verification_check, reassign_work_order,
    get_notifications, mark_notification_read, get_supervisor_summary, trigger_demo_scenario,
    reset_field_demo, sync_aquabaseline_alerts_to_work_orders,
)

router = APIRouter(prefix="/api/field", tags=["AquaBaseline Field"])


@router.get("/health")
def field_health():
    ensure_field_db_ready()
    return {"status": "healthy", "service": "AquaBaseline Field", "mode": "A", "simulated": True}


@router.get("/workers", response_model=List[WorkerItem])
def api_get_workers():
    return get_workers()


@router.post("/login", response_model=LoginResponse)
def api_demo_login(req: LoginRequest):
    w = get_worker_by_id(req.worker_id)
    if not w:
        raise HTTPException(status_code=404, detail=f"Persona '{req.worker_id}' not found.")
    return {"token": f"demo-unsigned-{w['id']}", "worker": w, "demo_note": "Demo persona switch only; not real authentication."}


@router.get("/work-orders", response_model=List[WorkOrderSummary])
def api_list_work_orders(assignee_id: Optional[str] = Query(None), status: Optional[str] = Query(None), building_id: Optional[str] = Query(None)):
    sync_aquabaseline_alerts_to_work_orders()
    return list_work_orders(assignee_id=assignee_id, status=status, building_id=building_id)


@router.get("/work-orders/{wo_id}", response_model=WorkOrderDetail)
def api_get_work_order(wo_id: str):
    return get_work_order_detail(wo_id)


@router.post("/work-orders/{wo_id}/acknowledge", response_model=WorkOrderDetail)
def api_acknowledge(wo_id: str, req: AcknowledgeRequest):
    return acknowledge_work_order(wo_id, worker_id=req.worker_id or "w_ramesh", client_uuid=req.client_uuid)


@router.post("/work-orders/{wo_id}/status", response_model=WorkOrderDetail)
def api_change_status(wo_id: str, req: StatusChangeRequest):
    return change_work_order_status(wo_id, to_status=req.to, actor_id=req.actor_id or "w_ramesh", note=req.note, client_uuid=req.client_uuid)


@router.post("/work-orders/{wo_id}/scan")
def api_scan_meter(wo_id: str, req: ScanRequest):
    return scan_meter_qr(wo_id, qr_code=req.qr_code, actor_id=req.actor_id or "w_ramesh")


@router.post("/work-orders/{wo_id}/evidence", response_model=WorkOrderDetail)
async def api_upload_evidence(wo_id: str, file: Optional[UploadFile] = File(None), note: Optional[str] = Query(None)):
    if file is not None:
        if file.content_type not in ("image/jpeg", "image/png", "image/jpg"):
            raise HTTPException(status_code=400, detail="Only JPEG and PNG photos are allowed.")
        data = await file.read()
        if len(data) > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Photo exceeds 5 MB limit.")
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        ext = ".png" if "png" in (file.content_type or "") else ".jpg"
        safe_name = f"{wo_id}_{uuid.uuid4().hex[:8]}{ext}"
        with open(os.path.join(UPLOAD_DIR, safe_name), "wb") as f:
            f.write(data)
        return add_evidence(wo_id, "photo", f"/api/field/uploads/{safe_name}")
    if note:
        return add_evidence(wo_id, "note", note)
    raise HTTPException(status_code=400, detail="Provide either a photo file or a note.")


@router.post("/work-orders/{wo_id}/evidence-note", response_model=WorkOrderDetail)
def api_add_note_evidence(wo_id: str, req: NoteEvidenceRequest):
    return add_evidence(wo_id, "note", req.note)


@router.get("/uploads/{filename}")
def api_serve_upload(filename: str):
    path = os.path.join(UPLOAD_DIR, os.path.basename(filename))
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Photo not found.")
    return FileResponse(path)


@router.post("/work-orders/{wo_id}/resolve", response_model=WorkOrderDetail)
def api_resolve(wo_id: str, req: ResolveRequest):
    return resolve_work_order(wo_id, outcome=req.outcome, actor_id=req.actor_id or "w_ramesh", cause=req.cause, parts=req.parts, notes=req.notes, client_uuid=req.client_uuid)


@router.get("/work-orders/{wo_id}/verification")
def api_verification(wo_id: str):
    return run_verification_check(wo_id)


@router.post("/work-orders/{wo_id}/reassign", response_model=WorkOrderDetail)
def api_reassign(wo_id: str, req: ReassignRequest):
    return reassign_work_order(wo_id, new_assignee_id=req.assignee_id, actor_id=req.actor_id or "sup_sunita")


@router.get("/notifications", response_model=List[NotificationItem])
def api_get_notifications(worker_id: Optional[str] = Query(None)):
    return get_notifications(worker_id=worker_id)


@router.post("/notifications/{notif_id}/read", response_model=NotificationItem)
def api_read_notification(notif_id: int):
    return mark_notification_read(notif_id)


@router.get("/supervisor/summary", response_model=SupervisorSummary)
def api_supervisor_summary():
    return get_supervisor_summary()


@router.post("/sync")
def api_sync_offline(req: SyncRequest):
    results = []
    for act in req.actions:
        if act.type == "acknowledge":
            wo = acknowledge_work_order(act.work_order_id, worker_id=act.payload.get("worker_id", "w_ramesh"), client_uuid=act.client_uuid)
            results.append({"client_uuid": act.client_uuid, "status": "applied", "work_order_status": wo["status"]})
        elif act.type == "status":
            wo = change_work_order_status(act.work_order_id, to_status=act.payload["to"], actor_id=act.payload.get("actor_id", "w_ramesh"), note=act.payload.get("note"), client_uuid=act.client_uuid)
            results.append({"client_uuid": act.client_uuid, "status": "applied", "work_order_status": wo["status"]})
        elif act.type == "resolve":
            wo = resolve_work_order(act.work_order_id, outcome=act.payload["outcome"], actor_id=act.payload.get("actor_id", "w_ramesh"), cause=act.payload.get("cause"), parts=act.payload.get("parts"), notes=act.payload.get("notes"), client_uuid=act.client_uuid)
            results.append({"client_uuid": act.client_uuid, "status": "applied", "work_order_status": wo["status"]})
        else:
            results.append({"client_uuid": act.client_uuid, "status": "skipped"})
    return {"synced": len(results), "results": results}


@router.get("/meters", response_model=List[MeterItem])
def api_get_meters(building_id: Optional[str] = Query(None)):
    return get_meters(building_id=building_id)


@router.get("/meters/{meter_id}/qr.svg")
def api_meter_qr_svg(meter_id: str):
    m = next((x for x in get_meters() if x["id"] == meter_id), None)
    if not m:
        raise HTTPException(status_code=404, detail="Meter not found.")
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="#FFFFFF" stroke="#0D9488" stroke-width="4" rx="16"/>
  <text x="100" y="96" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#0B2E3B">{m['qr_code']}</text>
  <text x="100" y="116" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#4F6B78">{m['id']}</text>
</svg>"""
    return Response(content=svg, media_type="image/svg+xml")


@router.post("/demo/trigger", response_model=WorkOrderDetail)
def api_demo_trigger(req: DemoTriggerRequest):
    return trigger_demo_scenario(building_id=req.building_id, issue_type=req.type, magnitude=req.magnitude)


@router.post("/demo/speed")
def api_demo_speed(req: DemoSpeedRequest):
    DEMO_STATE["speed_factor"] = max(1.0, float(req.factor))
    return {"speed_factor": DEMO_STATE["speed_factor"]}


@router.post("/demo/force-verification")
def api_demo_force_verification(req: ForceVerificationRequest):
    if req.result not in (None, "verified", "reopened"):
        raise HTTPException(status_code=400, detail="result must be verified, reopened, or null")
    DEMO_STATE["forced_verification"] = req.result
    return {"forced_verification": DEMO_STATE["forced_verification"]}


@router.post("/demo/reset")
def api_demo_reset():
    return reset_field_demo()

