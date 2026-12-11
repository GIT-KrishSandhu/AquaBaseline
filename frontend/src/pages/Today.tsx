import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { realApi } from '../lib/realApi';
import { usePreferences, UserRole } from '../lib/preferences';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { PlainStatusBadge } from '../components/PlainStatusBadge';
import { ArrowRight, Play, CheckCircle2, Building2 } from 'lucide-react';

export const Today: React.FC = () => {
  const { role, setRole, feedbackMap, saveFeedback } = usePreferences();
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const navigate = useNavigate();

  const { data: buildingsRes, isLoading: bLoading } = useQuery({
    queryKey: ['real-buildings'],
    queryFn: realApi.getBuildings,
  });

  const { data: eventsRes, isLoading: eLoading } = useQuery({
    queryKey: ['real-events'],
    queryFn: () => realApi.getEvents(),
  });

  const buildings = buildingsRes?.buildings || [];
  const allEvents = eventsRes?.events || [];
  const openEvents = allEvents.filter((ev) => !feedbackMap[ev.id]);
  const topEvents = openEvents.slice(0, 3);

  const overallStatus =
    topEvents.length > 0 ? 'Needs action' : buildings.some((b) => b.unusual_events_count > 0) ? 'Keep an eye' : 'All good';

  const pickRole = (r: UserRole) => {
    setRole(r);
    if (r === 'admin') navigate('/savings');
    else if (r === 'staff') navigate('/problems');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Page Title & One-Line Purpose */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Today</h1>
        <p className="text-base text-ink-muted">
          Is water use normal today, and does any building need attention?
        </p>
      </div>

      {/* Data Source Banner */}
      <DataSourceBanner
        isStandin={buildingsRes?.is_standin ?? true}
        sourceLabel={buildingsRes?.source_label}
      />

      {/* 30-second Skippable Welcome Card (when role not picked yet) */}
      {!role && !welcomeDismissed && (
        <section className="bg-surface border border-hairline rounded-xl p-6 space-y-4 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-lg font-semibold text-ink">
                AquaBaseline spots water waste early, so your college fixes leaks sooner.
              </h2>
              <p className="text-sm text-ink-muted">
                Pick what best describes you to jump straight to what matters, or skip to see today&apos;s summary.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWelcomeDismissed(true)}
              className="text-sm text-ink-muted hover:text-ink underline flex-shrink-0"
            >
              Skip
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => pickRole('admin')}
              className="text-left p-4 rounded-lg border border-hairline hover:border-primary bg-sky-50 transition space-y-1"
            >
              <div className="font-semibold text-ink">I run the college</div>
              <div className="text-sm text-ink-muted">See what this saves and how a 3-building pilot works.</div>
            </button>
            <button
              type="button"
              onClick={() => pickRole('staff')}
              className="text-left p-4 rounded-lg border border-hairline hover:border-primary bg-sky-50 transition space-y-1"
            >
              <div className="font-semibold text-ink">I look after the buildings</div>
              <div className="text-sm text-ink-muted">See which building needs a check and what to inspect.</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('visitor');
                navigate('/learn');
              }}
              className="text-left p-4 rounded-lg border border-hairline hover:border-primary bg-sky-50 transition space-y-1"
            >
              <div className="font-semibold text-ink">I&apos;m a student or just curious</div>
              <div className="text-sm text-ink-muted">Read how it works and why colleges need this.</div>
            </button>
          </div>
        </section>
      )}

      {/* Answer-First Status Card */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <PlainStatusBadge status={overallStatus} />
            <h2 className="text-xl font-semibold text-ink">
              {eLoading
                ? 'Checking recent building readings...'
                : topEvents.length > 0
                ? `${topEvents.length} unusual water-use event${topEvents.length > 1 ? 's' : ''} found across ${buildings.length} buildings.`
                : 'All monitored buildings look normal right now.'}
            </h2>
            <p className="text-sm text-ink-muted">
              {topEvents.length > 0
                ? 'Unusual use is not always a leak. Send staff to check the buildings below and mark what they find.'
                : 'No unusual overnight or daytime spikes need action right now.'}
            </p>
          </div>

          <Link
            to="/practice"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium text-sm transition flex-shrink-0"
          >
            <Play className="w-4 h-4" strokeWidth={1.5} />
            <span>See what a leak looks like</span>
          </Link>
        </div>

        {/* Up to 3 Action Cards */}
        {topEvents.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-hairline">
            <h3 className="text-sm font-semibold text-ink">What needs attention</h3>
            <div className="space-y-3">
              {topEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-lg border border-hairline bg-sky-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="font-semibold text-ink">{ev.building_label}</div>
                    <p className="text-sm text-ink">{ev.plain_summary}.</p>
                    <p className="text-xs text-ink-muted">
                      Check the tanks, float valves, and taps. About {ev.litres_above_usual.toLocaleString()} litres above usual ({ev.notice.toLowerCase()}).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <Link
                      to={`/buildings?id=${ev.building_id}`}
                      className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:border-primary text-sm font-medium text-ink transition"
                    >
                      See why
                    </Link>
                    <button
                      type="button"
                      onClick={() => saveFeedback(ev.id, 'fixed', 'Marked fixed from Today view')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-sm font-medium transition"
                    >
                      <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                      <span>I&apos;ve fixed it</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Building Tiles List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Buildings</h2>
          <Link to="/buildings" className="text-sm font-medium text-primary hover:text-primary-dark inline-flex items-center gap-1">
            <span>Open building charts</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        {bLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-sky-100 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {buildings.map((b) => {
              const bOpen = openEvents.filter((e) => e.building_id === b.id).length;
              const status = bOpen > 0 ? 'Needs action' : 'All good';
              return (
                <Link
                  key={b.id}
                  to={`/buildings?id=${b.id}`}
                  className="bg-surface border border-hairline hover:border-primary rounded-xl p-5 shadow-card transition space-y-3 block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-ink">
                      <Building2 className="w-4 h-4 text-ink-muted" strokeWidth={1.5} />
                      {b.label}
                    </span>
                    <PlainStatusBadge status={status} />
                  </div>
                  <div className="text-sm text-ink-muted space-y-1">
                    <div>
                      Daily average: <span className="font-medium text-ink tabular-nums">{b.mean_daily_litres.toLocaleString()} litres/day</span>
                    </div>
                    <div>
                      Readings received: <span className="font-medium text-ink tabular-nums">{b.availability_pct}%</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
