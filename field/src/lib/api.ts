export interface WorkerItem {
  id: string;
  name: string;
  role: 'worker' | 'supervisor';
  language: 'en' | 'hi';
  phone_masked: string;
  buildings: string[];
  on_duty: boolean;
}

export interface MeterItem {
  id: string;
  building_id: string;
  qr_code: string;
  location_hint: string;
  kind: 'inlet' | 'tank' | 'pump';
}

export interface WorkOrderEventItem {
  id: number;
  work_order_id: string;
  actor_id: string;
  from_status: string | null;
  to_status: string;
  at: string;
  note: string | null;
}

export interface EvidenceItem {
  id: number;
  work_order_id: string;
  kind: 'photo' | 'note';
  path_or_text: string;
  created_at: string;
}

export interface SeriesPoint {
  t: string;
  hour: number;
  flow: number;
  expected_lo: number;
  expected_hi: number;
  rel: number;
  flag: boolean;
  alert: boolean;
}

export interface WorkOrderSummary {
  id: string;
  alert_id: number | null;
  building_id: string;
  building_name: string;
  type: 'night_leak' | 'tank_overflow' | 'stuck_meter' | 'data_gap';
  title: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  status: string;
  escalated: boolean;
  assignee_id: string;
  assignee_name: string;
  created_at: string;
  acknowledged_at: string | null;
  arrived_at: string | null;
  resolved_at: string | null;
  verified_at: string | null;
  outcome: string | null;
  cause: string | null;
  parts: string | null;
  notes: string | null;
  verification_result: string | null;
  sla_ack_seconds: number;
  is_simulated: boolean;
}

export interface WorkOrderDetail extends WorkOrderSummary {
  series: SeriesPoint[];
  events: WorkOrderEventItem[];
  evidence: EvidenceItem[];
}

export interface NotificationItem {
  id: number;
  worker_id: string;
  work_order_id: string;
  channel: 'app' | 'telegram_preview' | 'whatsapp_preview' | 'sms_preview';
  title: string;
  body: string;
  language: string;
  sent_at: string;
  read_at: string | null;
  is_preview: boolean;
}

export interface SupervisorSummary {
  open_jobs: number;
  unacknowledged_jobs: number;
  reopened_jobs: number;
  escalated_jobs: number;
  avg_ack_seconds: number | null;
  avg_fix_seconds: number | null;
  verified_rate_pct: number;
  repeat_leaks_7d: number;
  is_demo_values: boolean;
}

const BASE = import.meta.env.VITE_API_BASE_URL || '/api/field';

async function handleRes<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Error ${res.status}`);
  }
  return res.json();
}

export const fieldApi = {
  getWorkers: (): Promise<WorkerItem[]> =>
    fetch(`${BASE}/workers`).then((r) => handleRes<WorkerItem[]>(r)),

  login: (workerId: string) =>
    fetch(`${BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ worker_id: workerId }),
    }).then((r) => handleRes<{ token: string; worker: WorkerItem; demo_note: string }>(r)),

  getWorkOrders: (params?: { assignee_id?: string; status?: string; building_id?: string }): Promise<WorkOrderSummary[]> => {
    const q = new URLSearchParams();
    if (params?.assignee_id) q.append('assignee_id', params.assignee_id);
    if (params?.status) q.append('status', params.status);
    if (params?.building_id) q.append('building_id', params.building_id);
    const qs = q.toString();
    return fetch(`${BASE}/work-orders${qs ? `?${qs}` : ''}`).then((r) => handleRes<WorkOrderSummary[]>(r));
  },

  getWorkOrder: (id: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}`).then((r) => handleRes<WorkOrderDetail>(r)),

  acknowledge: (id: string, workerId: string, clientUuid?: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}/acknowledge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ worker_id: workerId, client_uuid: clientUuid }),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  changeStatus: (id: string, to: string, actorId: string, note?: string, clientUuid?: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, actor_id: actorId, note, client_uuid: clientUuid }),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  scanMeter: (id: string, qrCode: string, actorId: string) =>
    fetch(`${BASE}/work-orders/${id}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qr_code: qrCode, actor_id: actorId }),
    }).then((r) => handleRes<{ status: string; meter: MeterItem; work_order: WorkOrderDetail }>(r)),

  uploadPhoto: (id: string, file: File): Promise<WorkOrderDetail> => {
    const fd = new FormData();
    fd.append('file', file);
    return fetch(`${BASE}/work-orders/${id}/evidence`, { method: 'POST', body: fd }).then((r) => handleRes<WorkOrderDetail>(r));
  },

  addNote: (id: string, note: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}/evidence-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  resolve: (
    id: string,
    payload: { outcome: string; actor_id: string; cause?: string; parts?: string; notes?: string; client_uuid?: string }
  ): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  getVerification: (id: string) =>
    fetch(`${BASE}/work-orders/${id}/verification`).then((r) =>
      handleRes<{ result: 'pending' | 'verified' | 'reopened' | 'none'; explanation: string; work_order: WorkOrderDetail }>(r)
    ),

  reassign: (id: string, assigneeId: string, actorId: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/work-orders/${id}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignee_id: assigneeId, actor_id: actorId }),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  getNotifications: (workerId?: string): Promise<NotificationItem[]> =>
    fetch(`${BASE}/notifications${workerId ? `?worker_id=${workerId}` : ''}`).then((r) => handleRes<NotificationItem[]>(r)),

  markNotificationRead: (id: number): Promise<NotificationItem> =>
    fetch(`${BASE}/notifications/${id}/read`, { method: 'POST' }).then((r) => handleRes<NotificationItem>(r)),

  getSupervisorSummary: (): Promise<SupervisorSummary> =>
    fetch(`${BASE}/supervisor/summary`).then((r) => handleRes<SupervisorSummary>(r)),

  syncOffline: (actions: Array<{ client_uuid: string; type: string; work_order_id: string; payload: Record<string, unknown>; at: string }>) =>
    fetch(`${BASE}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actions }),
    }).then((r) => handleRes<{ synced: number; results: unknown[] }>(r)),

  getMeters: (): Promise<MeterItem[]> =>
    fetch(`${BASE}/meters`).then((r) => handleRes<MeterItem[]>(r)),

  triggerDemo: (buildingId: string, type: string): Promise<WorkOrderDetail> =>
    fetch(`${BASE}/demo/trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ building_id: buildingId, type }),
    }).then((r) => handleRes<WorkOrderDetail>(r)),

  setSpeed: (factor: number) =>
    fetch(`${BASE}/demo/speed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ factor }),
    }).then((r) => handleRes<{ speed_factor: number }>(r)),

  forceVerification: (result: 'verified' | 'reopened' | null) =>
    fetch(`${BASE}/demo/force-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result }),
    }).then((r) => handleRes<{ forced_verification: string | null }>(r)),

  resetDemo: () =>
    fetch(`${BASE}/demo/reset`, { method: 'POST' }).then((r) => handleRes<{ status: string }>(r)),
};

