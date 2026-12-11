import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { FileText, ChevronDown, ChevronUp } from 'lucide-react';

export const Savings: React.FC = () => {
  // College savings calculator inputs (all defaults explicitly labelled assumed)
  const [buildingsCount, setBuildingsCount] = useState<number>(3);
  const [dailyLitresPerBuilding, setDailyLitresPerBuilding] = useState<number>(40000);
  const [costPer1000L, setCostPer1000L] = useState<number>(45);
  const [targetCutPct, setTargetCutPct] = useState<number>(10);
  const [showNumbers, setShowNumbers] = useState<boolean>(false);

  const { data: metrics } = useQuery({
    queryKey: ['metrics'],
    queryFn: api.getMetrics,
  });

  const dailySavedL = buildingsCount * dailyLitresPerBuilding * (targetCutPct / 100);
  const annualSavedL = dailySavedL * 365;
  const annualSavedRs = (annualSavedL / 1000) * costPer1000L;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Savings and impact</h1>
        <p className="text-base text-ink-muted">
          What this could save your college, and what it takes to start a small pilot.
        </p>
      </div>

      {/* Step 1: What we found */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-2 max-w-4xl">
        <div className="text-sm font-medium text-primary">Step 1: What we found</div>
        <h2 className="text-xl font-semibold text-ink">
          Monthly bills hide overnight leaks
        </h2>
        <p className="text-sm text-ink-muted max-w-2xl">
          A 2-hour overnight leak adds only a small fraction to a building&apos;s daily total, so monthly water bills and daily-total rules miss it. Comparing each hour against that building&apos;s own usual pattern catches night-time waste within hours.
        </p>
      </section>

      {/* Step 2: What it could save (College Calculator) */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-6">
        <div className="space-y-1 max-w-2xl">
          <div className="text-sm font-medium text-primary">Step 2: What it could save</div>
          <h2 className="text-xl font-semibold text-ink">Estimate water and bill savings for your campus</h2>
          <p className="text-sm text-ink-muted">
            Every default below is an assumed planning number. Enter your college&apos;s own numbers to see an estimate.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <label htmlFor="calc-bldgs" className="block text-sm font-medium text-ink mb-1">
                Number of buildings (assumed default: 3)
              </label>
              <input
                id="calc-bldgs"
                type="number"
                min={1}
                max={100}
                value={buildingsCount}
                onChange={(e) => setBuildingsCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="calc-daily" className="block text-sm font-medium text-ink mb-1">
                Average daily water use per building in litres (assumed: 40,000)
              </label>
              <input
                id="calc-daily"
                type="number"
                min={1000}
                step={1000}
                value={dailyLitresPerBuilding}
                onChange={(e) => setDailyLitresPerBuilding(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="calc-cost" className="block text-sm font-medium text-ink mb-1">
                Local water and pumping cost per 1,000 litres in Rs (assumed: 45)
              </label>
              <input
                id="calc-cost"
                type="number"
                min={1}
                value={costPer1000L}
                onChange={(e) => setCostPer1000L(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-sm text-ink tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="calc-cut" className="block text-sm font-medium text-ink mb-1">
                Target saving from fixing leaks sooner: <span className="font-semibold text-primary">{targetCutPct}%</span> (assumed)
              </label>
              <input
                id="calc-cut"
                type="range"
                min={2}
                max={25}
                value={targetCutPct}
                onChange={(e) => setTargetCutPct(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          </div>

          <div className="bg-sky-50 border border-hairline rounded-xl p-6 flex flex-col justify-center space-y-5">
            <div>
              <div className="text-sm text-ink-muted">Estimated water saved per year (assumed)</div>
              <div className="text-3xl font-semibold text-ink tabular-nums mt-1">
                {Math.round(annualSavedL).toLocaleString()} litres/year
              </div>
              <div className="text-sm text-ink-muted mt-1">
                About {Math.round(dailySavedL).toLocaleString()} litres/day across {buildingsCount} buildings
              </div>
            </div>

            <div className="pt-4 border-t border-hairline">
              <div className="text-sm text-ink-muted">Estimated cost saved per year (assumed)</div>
              <div className="text-3xl font-semibold text-primary tabular-nums mt-1">
                Rs {Math.round(annualSavedRs).toLocaleString()}/year
              </div>
              <div className="text-xs text-ink-muted mt-1">
                Indicative estimate based on your inputs; real savings depend on actual pipe leaks found.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Step 3: How to start + Meter Guide PDF (Place 2) */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-6">
        <div className="space-y-1">
          <div className="text-sm font-medium text-primary">Step 3: How to start</div>
          <h2 className="text-xl font-semibold text-ink">Start small with 3 buildings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">1. Choose 3 buildings</div>
            <p className="text-ink-muted">Pick high-use sites such as a hostel, canteen, and main academic block.</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-2">
            <div className="font-semibold text-ink">2. Fit meters</div>
            <p className="text-ink-muted">
              Not sure which meter to buy? Read our one-page meter guide.
            </p>
            <div>
              <a
                href="/docs/AquaBaseline_Meter_Brief.pdf"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page), opens in a new tab"
                className="inline-flex items-start gap-1.5 text-primary hover:text-primary-dark font-medium underline underline-offset-2"
              >
                <FileText className="w-4 h-4 mt-0.5 flex-shrink-0" strokeWidth={1.5} />
                <span>Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page)</span>
              </a>
              <div className="text-xs text-ink-muted mt-1">Prices checked Nov 2026</div>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">3. Try for 2 months and review</div>
            <p className="text-ink-muted">Collect a 4-week usual pattern, review alerts with plumbers, and check accuracy before adding more buildings.</p>
          </div>
        </div>

        {/* Meter at a glance card */}
        <div className="p-4 rounded-lg border border-hairline bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
          <div className="space-y-1">
            <div className="font-semibold text-ink">Meter at a glance</div>
            <p className="text-ink-muted">
              DN50 ultrasonic bulk meter, low-flow range R400-R500, pulse output, LoRaWAN. 3-building pilot cost: about Rs 1.2-2.7 lakh (budget route).
            </p>
            <p className="text-xs text-ink-muted">Indicative prices, not quotes (Nov 2026).</p>
          </div>
        </div>
      </section>

      {/* Impact Report (Six Measures behind "See the numbers") */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <button
          type="button"
          onClick={() => setShowNumbers(!showNumbers)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <h2 className="text-lg font-semibold text-ink">Impact report (environment, people, accountability)</h2>
            <p className="text-sm text-ink-muted">
              Six measures for green audits and campus reports. Baselines are assumed until a 4-week campus trial runs.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-primary flex-shrink-0 ml-4">
            <span>{showNumbers ? 'Hide the numbers' : 'See the numbers'}</span>
            {showNumbers ? <ChevronUp className="w-4 h-4" strokeWidth={1.5} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
          </span>
        </button>

        {showNumbers && metrics?.esg_metrics && (
          <div className="pt-4 border-t border-hairline overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-sky-50 text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Area</th>
                  <th className="py-2.5 px-3 font-medium">Measure</th>
                  <th className="py-2.5 px-3 font-medium">Current (demo / assumed)</th>
                  <th className="py-2.5 px-3 font-medium">Goal (assumed)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {metrics.esg_metrics.map((m, i) => (
                  <tr key={i}>
                    <td className="py-2.5 px-3 text-ink-muted">
                      {m.pillar === 'E' ? 'Environment' : m.pillar === 'S' ? 'People' : 'Accountability'}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-ink">{m.name}</td>
                    <td className="py-2.5 px-3 tabular-nums text-ink">{m.current_value}</td>
                    <td className="py-2.5 px-3 tabular-nums text-normal font-medium">{m.expected_value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
