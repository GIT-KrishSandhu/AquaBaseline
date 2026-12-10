"""Pydantic v2 schemas for AquaBaseline Field API (/api/field)."""

from pydantic import BaseModel
from typing import List, Optional, Dict, Any


class WorkerItem(BaseModel):
    id: str
    name: str
    role: str
    language: str
    phone_masked: str
    buildings: List[str]
    on_duty: bool


class LoginRequest(BaseModel):
    worker_id: str


class LoginResponse(BaseModel):
    token: str
    worker: WorkerItem
    demo_note: str


class MeterItem(BaseModel):
    id: str
    building_id: str
    qr_code: str
    location_hint: str
    kind: str


class WorkOrderEventItem(BaseModel):
    id: int
    work_order_id: str
    actor_id: str
    from_status: Optional[str]
    to_status: str
    at: str
    note: Optional[str] = None


class EvidenceItem(BaseModel):
    id: int
    work_order_id: str
    kind: str
    path_or_text: str
    created_at: str


class WorkOrderSummary(BaseModel):
    id: str
    alert_id: Optional[int] = None
    building_id: str
    building_name: str
    type: str
    title: str
    reason: str
    priority: str
    status: str
    escalated: bool
    assignee_id: str
    assignee_name: str
    created_at: str
    acknowledged_at: Optional[str] = None
    arrived_at: Optional[str] = None
    resolved_at: Optional[str] = None
    verified_at: Optional[str] = None
    outcome: Optional[str] = None
    cause: Optional[str] = None
    parts: Optional[str] = None
    notes: Optional[str] = None
    verification_result: Optional[str] = None
    sla_ack_seconds: int = 900
    is_simulated: bool = True


class WorkOrderDetail(WorkOrderSummary):
    series: List[Dict[str, Any]]
    events: List[WorkOrderEventItem]
    evidence: List[EvidenceItem]


class AcknowledgeRequest(BaseModel):
    worker_id: Optional[str] = "w_ramesh"
    client_uuid: Optional[str] = None


class StatusChangeRequest(BaseModel):
    to: str
    actor_id: Optional[str] = "w_ramesh"
    note: Optional[str] = None
    client_uuid: Optional[str] = None


class ScanRequest(BaseModel):
    qr_code: str
    actor_id: Optional[str] = "w_ramesh"


class NoteEvidenceRequest(BaseModel):
    note: str


class ResolveRequest(BaseModel):
    outcome: str
    actor_id: Optional[str] = "w_ramesh"
    cause: Optional[str] = None
    parts: Optional[str] = None
    notes: Optional[str] = None
    client_uuid: Optional[str] = None


class ReassignRequest(BaseModel):
    assignee_id: str
    actor_id: Optional[str] = "sup_sunita"


class NotificationItem(BaseModel):
    id: int
    worker_id: str
    work_order_id: str
    channel: str
    title: str
    body: str
    language: str
    sent_at: str
    read_at: Optional[str] = None
    is_preview: bool


class SupervisorSummary(BaseModel):
    open_jobs: int
    unacknowledged_jobs: int
    reopened_jobs: int
    escalated_jobs: int
    avg_ack_seconds: Optional[float] = None
    avg_fix_seconds: Optional[float] = None
    verified_rate_pct: float
    repeat_leaks_7d: int
    is_demo_values: bool = True


class OfflineAction(BaseModel):
    client_uuid: str
    type: str
    work_order_id: str
    payload: Dict[str, Any]
    at: Optional[str] = None


class SyncRequest(BaseModel):
    actions: List[OfflineAction]


class DemoTriggerRequest(BaseModel):
    building_id: str = "hostel"
    type: str = "night_leak"
    magnitude: Optional[float] = None


class DemoSpeedRequest(BaseModel):
    factor: float = 15.0


class ForceVerificationRequest(BaseModel):
    result: Optional[str] = None
