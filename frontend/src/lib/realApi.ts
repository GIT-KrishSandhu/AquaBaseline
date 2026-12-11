export interface RealBuildingSummary {
  id: string;
  label: string;
  availability_pct: number;
  longest_gap_hours: number;
  stuck_hours: number;
  negative_hours: number;
  mean_daily_litres: number;
  weekday_weekend_ratio: number;
  night_minimum_l_h: number;
  unusual_events_count: number;
  status_plain: 'All good' | 'Keep an eye' | 'Needs action';
  window_start: string;
  window_end: string;
  is_standin: boolean;
}

export interface RealBuildingsResponse {
  is_standin: boolean;
  source_label: string;
  citation: string;
  buildings: RealBuildingSummary[];
}

export interface RealSeriesPoint {
  t: string;
  litres: number | null;
  usual: number;
  expected_lo: number;
  expected_hi: number;
  score_100: number;
  flag: boolean;
}

export interface RealSeriesResponse {
  building_id: string;
  building_label: string;
  is_standin: boolean;
  source_label: string;
  points: RealSeriesPoint[];
}

export interface RealEventItem {
  id: string;
  building_id: string;
  building_label: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  peak_rel: number;
  litres_above_usual: number;
  is_overnight: boolean;
  plain_summary: string;
  notice: string;
  source: 'real' | 'stand_in';
}

export interface RealEventsResponse {
  is_standin: boolean;
  source_label: string;
  events: RealEventItem[];
}

export interface RealNightTrendResponse {
  building_id: string;
  is_standin: boolean;
  series: Array<{
    date: string;
    night_min_litres: number;
    rolling_median: number;
    creeping_up: boolean;
  }>;
}

export interface RealValidationResponse {
  timestamp: string;
  is_standin: boolean;
  honesty_note: string;
  building_results: Array<{
    building_id: string;
    building_label: string;
    availability_pct: number;
    events_per_month_workload: number;
    caught_1000_lh: number;
    tested_nights: number;
  }>;
  sensitivity_by_leak_size: Array<{
    leak_l_per_hour: number;
    caught: number;
    total: number;
    catch_pct: number;
    daily_iqr_catch_pct: number;
    flat_threshold_catch_pct: number;
  }>;
}

export interface PracticeFaultResponse {
  building_id: string;
  fault_type: string;
  magnitude_l_h: number;
  nights: number;
  caught: boolean;
  caught_hours: number;
  daily_total_rule_caught: boolean;
  label: string;
  plain_result: string;
  points: Array<{
    t: string;
    litres: number | null;
    baseline_litres: number | null;
    usual: number;
    expected_lo: number;
    expected_hi: number;
    flag: boolean;
    is_pretend_fault: boolean;
  }>;
}

const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export const realApi = {
  getBuildings: (): Promise<RealBuildingsResponse> =>
    fetchJson<RealBuildingsResponse>(`${BASE}/real/buildings`),

  getSeries: (building: string, limit = 168): Promise<RealSeriesResponse> =>
    fetchJson<RealSeriesResponse>(`${BASE}/real/series?building=${encodeURIComponent(building)}&limit=${limit}`),

  getEvents: (building?: string): Promise<RealEventsResponse> =>
    fetchJson<RealEventsResponse>(`${BASE}/real/events${building ? `?building=${encodeURIComponent(building)}` : ''}`),

  getNightTrend: (building: string): Promise<RealNightTrendResponse> =>
    fetchJson<RealNightTrendResponse>(`${BASE}/real/night-trend?building=${encodeURIComponent(building)}`),

  getValidation: (): Promise<RealValidationResponse> =>
    fetchJson<RealValidationResponse>(`${BASE}/real/validation`),

  runPracticeFault: (payload: { building_id: string; fault_type: string; magnitude_l_h: number; nights: number }): Promise<PracticeFaultResponse> =>
    fetchJson<PracticeFaultResponse>(`${BASE}/real/practice-fault`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
