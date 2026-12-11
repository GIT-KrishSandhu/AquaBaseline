import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { realApi } from '../lib/realApi';
import { FileText, ArrowRight } from 'lucide-react';

const GLOSSARY = [
  { term: 'Usual level', meaning: 'The typical water flow for a building at that specific hour and day of the week, learned from past readings.' },
  { term: 'Unusual water use', meaning: 'Hours where water flow is much higher or different from that building’s usual pattern. It is a clue to check, not a confirmed leak.' },
  { term: 'Pattern checker', meaning: 'The software model (Isolation Forest) that compares each hour’s flow against the building’s usual pattern.' },
  { term: 'Night-minimum flow', meaning: 'The lowest water flow recorded between 02:00 and 05:00 AM, when most taps should be closed.' },
  { term: 'Readings received', meaning: 'The share of hours where the water meter sent a valid reading. Missing hours are kept blank, never guessed.' },
];

const FAQS = [
  { q: 'Do we need new software skills?', a: 'No. The app is built for facility staff and administrators in plain words, with a simple phone view for plumbers.' },
  { q: 'Do we need to replace all our meters?', a: 'No. Start with the main inlet of three buildings. Our one-page meter guide explains what to buy and why low-flow accuracy matters.' },
  { q: 'What does it cost to start?', a: 'About Rs 1.2 to 2.7 lakh for a 3-building pilot at the budget end, or Rs 3.5 to 4.2 lakh with premium meters (indicative web prices, not quotes).' },
  { q: 'Is student or staff personal data collected?', a: 'No. Meters measure whole-building water use only. No individual student or staff tracking is used.' },
  { q: 'What if the software is wrong?', a: 'It will sometimes flag normal events like tank cleaning. Staff confirm Fixed it, False alarm, or Meter problem so alerts improve over time.' },
  { q: 'How do we know it works?', a: 'We test it by adding pretend leaks to real campus-style hourly data and measuring how many are caught compared with a daily-total rule.' },
  { q: 'Does it work without internet?', a: 'Meters and alerts need a connection to send readings, while the worker mobile app queues repair updates offline and syncs when signal returns.' },
  { q: 'Who looks after it?', a: 'A facility manager reviews alerts, plumbers check flagged buildings, and college administrators view the monthly impact report.' },
];

export const Learn: React.FC = () => {
  const { data: valData } = useQuery({
    queryKey: ['real-validation'],
    queryFn: realApi.getValidation,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Learn</h1>
        <p className="text-base text-ink-muted">
          How AquaBaseline works, why it matters for colleges, and what the evidence shows.
        </p>
      </div>

      {/* Why Colleges Need This */}
      <section id="why-colleges" className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-6">
        <div className="space-y-2 max-w-3xl">
          <h2 className="text-xl sm:text-2xl font-semibold text-ink">
            Find water waste in your campus early, and prove what you save
          </h2>
          <p className="text-sm text-ink-muted">
            Most campuses see water as one monthly bill. A leaking tank or a tap left running can waste water for weeks before anyone notices. AquaBaseline watches each building&apos;s water meter and learns what is usual for that building. When water use looks unusual, it tells the right person and checks that the fix worked.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Earlier fixes</div>
            <p className="text-ink-muted">Problems show up within hours of the meter reading, not at the next monthly bill (not yet tested on KIET meters).</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Fewer wasted trips</div>
            <p className="text-ink-muted">Staff are sent to a specific building with a clear reason, instead of walking the whole campus.</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Proof for green reports</div>
            <p className="text-ink-muted">Simple numbers for campus green audits and sustainability reports.</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Student learning</div>
            <p className="text-ink-muted">A practical example of environmental data and applied software for campus sustainability.</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Low start-up effort</div>
            <p className="text-ink-muted">Start with 3 buildings; the meter guide shows a pilot of roughly Rs 1.2-2.7 lakh at the low end (indicative, not quotes).</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
            <div className="font-semibold text-ink">Honest limits</div>
            <p className="text-ink-muted">Not yet tested on KIET&apos;s own meters. Savings shown are estimates, and unusual use is not always a leak.</p>
          </div>
        </div>
      </section>

      {/* How it works in 4 steps */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <h2 className="text-xl font-semibold text-ink">How it works in 4 steps</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-4 rounded-lg border border-hairline space-y-1">
            <div className="font-semibold text-primary">1. Watch each meter</div>
            <p className="text-ink-muted">Log water flow at each building inlet instead of waiting for one monthly campus bill.</p>
          </div>
          <div className="p-4 rounded-lg border border-hairline space-y-1">
            <div className="font-semibold text-primary">2. Learn what is usual</div>
            <p className="text-ink-muted">Build a separate usual range for every hour of the week, because hostels and labs differ.</p>
          </div>
          <div className="p-4 rounded-lg border border-hairline space-y-1">
            <div className="font-semibold text-primary">3. Flag unusual hours</div>
            <p className="text-ink-muted">Spot when water keeps running overnight, even if the daily total still looks normal.</p>
          </div>
          <div className="p-4 rounded-lg border border-hairline space-y-1">
            <div className="font-semibold text-primary">4. Act and confirm</div>
            <p className="text-ink-muted">Staff check the pipe, report what they found, and the meter checks that flow returned to normal.</p>
          </div>
        </div>
      </section>

      {/* Is it proven? (Validation on real / stand-in data) */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-ink">Is it proven? (Pretend-leak tests)</h2>
          <p className="text-sm text-ink-muted">
            {valData?.honesty_note || 'No confirmed leaks exist in this dataset, so we test by adding pretend leaks to quiet nights.'}
          </p>
        </div>

        {valData?.sensitivity_by_leak_size && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-sky-50 text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Pretend leak size</th>
                  <th className="py-2.5 px-3 font-medium">Pattern checker caught</th>
                  <th className="py-2.5 px-3 font-medium">Daily-total rule caught</th>
                  <th className="py-2.5 px-3 font-medium">Flat threshold caught</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {valData.sensitivity_by_leak_size.map((r) => (
                  <tr key={r.leak_l_per_hour}>
                    <td className="py-2.5 px-3 font-medium text-ink tabular-nums">+{r.leak_l_per_hour} litres/hour</td>
                    <td className="py-2.5 px-3 font-semibold text-primary tabular-nums">{r.catch_pct}% ({r.caught}/{r.total})</td>
                    <td className="py-2.5 px-3 text-ink-muted tabular-nums">{r.daily_iqr_catch_pct}%</td>
                    <td className="py-2.5 px-3 text-ink-muted tabular-nums">{r.flat_threshold_catch_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Downloads (Meter Guide PDF Place 1) & Tools */}
      <section id="downloads" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-3">
          <h2 className="text-lg font-semibold text-ink">Downloads</h2>
          <p className="text-sm text-ink-muted">
            Share this one-page guide with your campus estate office or meter supplier.
          </p>
          <div>
            <a
              href="/docs/AquaBaseline_Meter_Brief.pdf"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page), opens in a new tab"
              className="inline-flex items-start gap-2 text-primary hover:text-primary-dark font-medium underline underline-offset-2 text-sm"
            >
              <FileText className="w-4 h-4 mt-1 flex-shrink-0" strokeWidth={1.5} />
              <span>Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page)</span>
            </a>
            <div className="text-xs text-ink-muted mt-1">Prices checked Nov 2026</div>
          </div>
        </div>

        <div className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-3">
          <h2 className="text-lg font-semibold text-ink">Tools</h2>
          <div className="space-y-2 text-sm">
            <Link to="/practice" className="flex items-center justify-between p-3 rounded-lg bg-sky-50 border border-hairline hover:border-primary transition">
              <span className="font-medium text-ink">Practice mode: try a pretend leak</span>
              <ArrowRight className="w-4 h-4 text-primary" strokeWidth={1.5} />
            </Link>
            <Link to="/check-data" className="flex items-center justify-between p-3 rounded-lg bg-sky-50 border border-hairline hover:border-primary transition">
              <span className="font-medium text-ink">Check my data (CSV quality tool)</span>
              <ArrowRight className="w-4 h-4 text-primary" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </section>

      {/* Plain-word Glossary */}
      <section id="glossary" className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <h2 className="text-xl font-semibold text-ink">Plain-word glossary</h2>
        <dl className="divide-y divide-hairline text-sm">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <dt className="font-semibold text-ink">{g.term}</dt>
              <dd className="sm:col-span-2 text-ink-muted">{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* FAQ */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
        <h2 className="text-xl font-semibold text-ink">Frequently asked questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {FAQS.map((f) => (
            <div key={f.q} className="p-4 rounded-lg bg-sky-50 border border-hairline space-y-1">
              <div className="font-semibold text-ink">{f.q}</div>
              <p className="text-ink-muted">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Credits & AI tools */}
      <section className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-2 text-sm text-ink-muted">
        <h2 className="text-lg font-semibold text-ink">Credits and tools used</h2>
        <p>
          <strong>Author:</strong> Krish Sandhu, KIET Group of Institutions, Uttar Pradesh (1M1B Green Skills and Applied AI for Climate Action).
        </p>
        <p>
          <strong>Dataset &amp; Design Credits:</strong> Tethys dataset pipeline by Amaxilatis, Sarantakos, Mylonas, and Chatzigiannakis (arXiv:2609.22358, CC BY 4.0). Unslop UI and repository cleaning method by Damir Sokolovsky (CC BY 4.0).
        </p>
        <p>
          <strong>Software &amp; AI Assistants:</strong> Python, FastAPI, scikit-learn (Isolation Forest), React, TypeScript, Recharts. AI assistants Claude (research drafting) and Google Antigravity (application engineering) were used under student direction.
        </p>
      </section>
    </div>
  );
};
