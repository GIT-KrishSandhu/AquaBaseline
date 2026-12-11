import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { realApi } from '../lib/realApi';
import { usePreferences, ProblemOutcome } from '../lib/preferences';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { CheckCircle2, XCircle, Wrench, Smartphone } from 'lucide-react';

export const Problems: React.FC = () => {
  const { feedbackMap, saveFeedback, resetFeedback, showTechnical } = usePreferences();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data: eventsRes, isLoading } = useQuery({
    queryKey: ['real-events'],
    queryFn: () => realApi.getEvents(),
  });

  const events = eventsRes?.events || [];
  const reviewedCount = events.filter((e) => feedbackMap[e.id]).length;
  const fixedCount = events.filter((e) => feedbackMap[e.id]?.outcome === 'fixed').length;
  const accuracyPct = reviewedCount > 0 ? Math.round((fixedCount / reviewedCount) * 100) : null;

  const fieldUrl =
    typeof window !== 'undefined' && window.location.port === '5173'
      ? 'http://localhost:5174/field/'
      : '/field/';

  const outcomeLabel = (o: ProblemOutcome) => {
    if (o === 'fixed') return 'Checked: Fixed it';
    if (o === 'false_alarm') return 'Checked: False alarm';
    return 'Checked: Meter problem';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Problems and fixes</h1>
          <p className="text-base text-ink-muted">
            What went wrong, who is handling it, and whether the fix worked.
          </p>
        </div>

        <a
          href={fieldUrl}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:border-primary text-sm font-medium text-ink transition self-start"
        >
          <Smartphone className="w-4 h-4 text-primary" strokeWidth={1.5} />
          <span>Open worker mobile app</span>
        </a>
      </div>

      <DataSourceBanner
        isStandin={eventsRes?.is_standin ?? true}
        sourceLabel={eventsRes?.source_label}
      />

      {/* Feedback Summary Strip */}
      <section className="bg-surface border border-hairline rounded-xl p-5 shadow-card flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="space-y-1">
          <div className="font-semibold text-ink">
            {reviewedCount} of {events.length} unusual events checked by you (saved in this browser)
          </div>
          <p className="text-ink-muted">
            {accuracyPct !== null
              ? `How often alerts were real problems: ${accuracyPct}% (${fixedCount} of ${reviewedCount} checked).`
              : 'Mark any event below as Fixed it, False alarm, or Meter problem to track how often alerts are right.'}
          </p>
        </div>
        {reviewedCount > 0 && (
          <button
            type="button"
            onClick={resetFeedback}
            className="text-sm font-medium text-ink-muted hover:text-ink underline"
          >
            Clear my checks
          </button>
        )}
      </section>

      {/* Events List */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-32 bg-sky-100 rounded-xl" />
          <div className="h-32 bg-sky-100 rounded-xl" />
        </div>
      ) : events.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-xl p-8 text-center text-ink-muted">
          No unusual water-use events found in the monitored window.
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((ev) => {
            const fb = feedbackMap[ev.id];
            const progressStep = fb ? 'Checked' : 'Reported';

            return (
              <article
                key={ev.id}
                className="bg-surface border border-hairline rounded-xl p-5 shadow-card space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-base text-ink">{ev.building_label}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-watch-soft text-watch font-medium">
                        {ev.notice}
                      </span>
                    </div>
                    <p className="text-sm text-ink">{ev.plain_summary}.</p>
                    <p className="text-xs text-ink-muted">
                      {new Date(ev.start_time).toUTCString()} · About {ev.litres_above_usual.toLocaleString()} litres above usual
                      {showTechnical && ` · Peak ratio: ${ev.peak_rel}x`}
                    </p>
                  </div>

                  {/* Plain Progress Line */}
                  <div className="text-xs font-medium text-ink-muted bg-sky-50 px-3 py-1.5 rounded-lg border border-hairline flex-shrink-0">
                    <span className={progressStep === 'Reported' ? 'text-primary font-semibold' : ''}>Reported</span>
                    {' > '}
                    <span>Being fixed</span>
                    {' > '}
                    <span className={progressStep === 'Checked' ? 'text-normal font-semibold' : ''}>Checked</span>
                  </div>
                </div>

                {fb ? (
                  <div className="p-3 rounded-lg bg-normal-soft text-normal text-sm font-medium flex flex-wrap items-center justify-between gap-2">
                    <span>{outcomeLabel(fb.outcome)}{fb.note ? `: "${fb.note}"` : ''}</span>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-hairline space-y-3">
                    <input
                      type="text"
                      value={notes[ev.id] || ''}
                      onChange={(e) => setNotes({ ...notes, [ev.id]: e.target.value })}
                      placeholder="Optional note (for example: float valve replaced in rooftop tank)"
                      className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => saveFeedback(ev.id, 'fixed', notes[ev.id] || '')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-normal-soft text-normal hover:bg-green-200 text-sm font-medium transition"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                        <span>Fixed it</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveFeedback(ev.id, 'false_alarm', notes[ev.id] || '')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-watch-soft text-watch hover:bg-amber-200 text-sm font-medium transition"
                      >
                        <XCircle className="w-4 h-4" strokeWidth={1.5} />
                        <span>False alarm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveFeedback(ev.id, 'meter_problem', notes[ev.id] || '')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-hairline bg-sky-50 text-ink hover:border-primary text-sm font-medium transition"
                      >
                        <Wrench className="w-4 h-4" strokeWidth={1.5} />
                        <span>Meter problem</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
