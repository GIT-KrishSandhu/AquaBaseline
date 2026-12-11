import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { realApi } from '../lib/realApi';
import { usePreferences } from '../lib/preferences';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { PlainStatusBadge } from '../components/PlainStatusBadge';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Play } from 'lucide-react';

export const Buildings: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || 'bldg_1';
  const [selectedId, setSelectedId] = useState<string>(initialId);
  const [daysWindow, setDaysWindow] = useState<number>(7);
  const { showTechnical, setShowTechnical } = usePreferences();

  useEffect(() => {
    const paramId = searchParams.get('id');
    if (paramId && paramId !== selectedId) setSelectedId(paramId);
  }, [searchParams, selectedId]);

  const { data: buildingsRes } = useQuery({
    queryKey: ['real-buildings'],
    queryFn: realApi.getBuildings,
  });

  const { data: seriesRes, isLoading: sLoading } = useQuery({
    queryKey: ['real-series', selectedId, daysWindow],
    queryFn: () => realApi.getSeries(selectedId, daysWindow * 24),
  });

  const { data: trendRes } = useQuery({
    queryKey: ['real-night-trend', selectedId],
    queryFn: () => realApi.getNightTrend(selectedId),
  });

  const { data: eventsRes } = useQuery({
    queryKey: ['real-events', selectedId],
    queryFn: () => realApi.getEvents(selectedId),
  });

  const buildings = buildingsRes?.buildings || [];
  const current = buildings.find((b) => b.id === selectedId);
  const points = seriesRes?.points || [];
  const bEvents = eventsRes?.events || [];
  const creepingDays = (trendRes?.series || []).filter((d) => d.creeping_up).length;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setSearchParams({ id });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Buildings</h1>
          <p className="text-base text-ink-muted">
            How is each building using water compared with its usual pattern?
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {buildings.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelect(b.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition ${
                selectedId === b.id
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface text-ink border-hairline hover:border-primary'
              }`}
            >
              {b.label.replace(' (anonymised)', '')}
            </button>
          ))}
        </div>
      </div>

      <DataSourceBanner
        isStandin={buildingsRes?.is_standin ?? true}
        sourceLabel={buildingsRes?.source_label}
      />

      {/* Plain Sentence Summary First */}
      {current && (
        <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-ink">{current.label}</h2>
                <PlainStatusBadge status={bEvents.length > 0 ? 'Needs action' : 'All good'} />
              </div>
              <p className="text-sm text-ink-muted">
                Uses an average of <span className="font-medium text-ink tabular-nums">{current.mean_daily_litres.toLocaleString()} litres per day</span>. Meter data is available for <span className="font-medium text-ink tabular-nums">{current.availability_pct}%</span> of hours (blank hours are kept blank, never guessed).
              </p>
            </div>

            <Link
              to={`/practice?building=${current.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-sm font-medium transition"
            >
              <Play className="w-4 h-4" strokeWidth={1.5} />
              <span>Practice: add a pretend leak</span>
            </Link>
          </div>
        </section>
      )}

      {/* Signature Chart: Water Used Each Hour vs Usual Range Band */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Water used each hour vs the usual level</h2>
            <p className="text-sm text-ink-muted">
              Green band shows the usual range for that hour of the week. Red dots mark hours that looked unusual.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-hairline p-1 bg-sky-50 self-start">
            {[
              { days: 2, label: '48 hours' },
              { days: 7, label: '7 days' },
              { days: 30, label: '30 days' },
            ].map((w) => (
              <button
                key={w.days}
                type="button"
                onClick={() => setDaysWindow(w.days)}
                className={`px-3 py-1 rounded-md text-sm font-medium transition ${
                  daysWindow === w.days ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {sLoading ? (
          <div className="h-72 bg-sky-50 rounded-lg animate-pulse" />
        ) : (
          <div className="h-80 w-full" aria-label="Hourly water use compared with usual range">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F3F8" />
                <XAxis
                  dataKey="t"
                  tickFormatter={(v) => {
                    const d = new Date(v);
                    return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}:00`;
                  }}
                  stroke="#475569"
                  fontSize={12}
                  minTickGap={45}
                />
                <YAxis stroke="#475569" fontSize={12} unit=" L/h" width={72} />
                <Tooltip
                  formatter={(val, name) => {
                    if (val === null || val === undefined) return ['Missing reading', String(name)];
                    return [`${val} L/h`, String(name)];
                  }}
                  labelFormatter={(v) => new Date(v).toUTCString()}
                />
                <Area
                  type="monotone"
                  dataKey="expected_hi"
                  fill="#DCFCE7"
                  stroke="transparent"
                  name="Usual upper level"
                  fillOpacity={0.75}
                />
                <Area
                  type="monotone"
                  dataKey="expected_lo"
                  fill="#F6FAFC"
                  stroke="transparent"
                  name="Usual lower level"
                  fillOpacity={1}
                />
                <Line
                  type="monotone"
                  dataKey="litres"
                  stroke="#0D9488"
                  strokeWidth={2}
                  connectNulls={false}
                  name="Water used (L/h)"
                  dot={(props: { cx?: number; cy?: number; payload?: { flag?: boolean; litres?: number | null }; index?: number }) => {
                    const p = props.payload;
                    if (!p || !p.flag || p.litres === null || props.cx === undefined || props.cy === undefined) {
                      return <g key={props.index} />;
                    }
                    return <circle key={props.index} cx={props.cx} cy={props.cy} r={4.5} fill="#B91C1C" stroke="#FFFFFF" strokeWidth={1.5} />;
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Plain-word What this means / What to do */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-hairline text-sm">
          <div className="space-y-1">
            <div className="font-semibold text-ink">What this means</div>
            <p className="text-ink-muted">
              {bEvents.length > 0
                ? bEvents[0].plain_summary + '.'
                : 'Hourly readings stayed within this building’s usual range.'}
              {creepingDays > 3 && ' Night-time base use crept up on several recent nights.'}
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-ink">What to do</div>
            <p className="text-ink-muted">
              {bEvents.length > 0
                ? 'Open Problems and fixes to ask staff to check the tank float valves, taps, and pipe joints.'
                : 'No action needed today. You can test how leaks are caught using Practice mode.'}
            </p>
          </div>
        </div>
      </section>

      {/* Progressive Disclosure: Show technical details */}
      <section className="bg-surface border border-hairline rounded-xl p-5 shadow-card space-y-4">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="font-medium text-sm text-ink">Show technical details (pattern checker, data gaps, scores)</span>
          <input
            type="checkbox"
            checked={showTechnical}
            onChange={(e) => setShowTechnical(e.target.checked)}
            className="w-4 h-4 accent-primary"
          />
        </label>

        {showTechnical && current && (
          <div className="pt-4 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-ink-muted">Night minimum (02-05h)</div>
              <div className="font-semibold text-ink tabular-nums">{current.night_minimum_l_h} L/h</div>
            </div>
            <div>
              <div className="text-ink-muted">Weekday / weekend ratio</div>
              <div className="font-semibold text-ink tabular-nums">{current.weekday_weekend_ratio}x</div>
            </div>
            <div>
              <div className="text-ink-muted">Longest data gap</div>
              <div className="font-semibold text-ink tabular-nums">{current.longest_gap_hours} hours</div>
            </div>
            <div>
              <div className="text-ink-muted">Stuck / negative hours</div>
              <div className="font-semibold text-ink tabular-nums">{current.stuck_hours} / {current.negative_hours}</div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
