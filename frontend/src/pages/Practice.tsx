import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { realApi, PracticeFaultResponse } from '../lib/realApi';
import { DataSourceBanner } from '../components/DataSourceBanner';
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Play } from 'lucide-react';

export const Practice: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [buildingId, setBuildingId] = useState<string>(searchParams.get('building') || 'bldg_1');
  const [faultType, setFaultType] = useState<string>('night_leak');
  const [magnitude, setMagnitude] = useState<number>(1000);
  const [nights, setNights] = useState<number>(3);
  const [result, setResult] = useState<PracticeFaultResponse | null>(null);

  const { data: buildingsRes } = useQuery({
    queryKey: ['real-buildings'],
    queryFn: realApi.getBuildings,
  });

  const practiceMutation = useMutation({
    mutationFn: () =>
      realApi.runPracticeFault({
        building_id: buildingId,
        fault_type: faultType,
        magnitude_l_h: magnitude,
        nights,
      }),
    onSuccess: (data) => setResult(data),
  });

  const buildings = buildingsRes?.buildings || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Practice mode: try a leak</h1>
        <p className="text-base text-ink-muted">
          Add a pretend leak to a quiet week of building data to see how the pattern checker catches it.
        </p>
      </div>

      <DataSourceBanner
        isStandin={buildingsRes?.is_standin ?? true}
        mode="practice"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4 text-sm">
          <h2 className="text-base font-semibold text-ink">Choose a pretend problem</h2>

          <div>
            <label htmlFor="prac-bldg" className="block font-medium text-ink mb-1">Building</label>
            <select
              id="prac-bldg"
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-ink"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prac-type" className="block font-medium text-ink mb-1">Problem type</label>
            <select
              id="prac-type"
              value={faultType}
              onChange={(e) => setFaultType(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-sky-50 px-3 py-2 text-ink"
            >
              <option value="night_leak">Night leak (02:00-04:00 AM)</option>
              <option value="tank_overflow">Tank overflow (00:00-06:00 AM)</option>
              <option value="stuck_meter">Stuck meter (repeats 40 L/h)</option>
            </select>
          </div>

          {faultType !== 'stuck_meter' && (
            <div>
              <label htmlFor="prac-mag" className="block font-medium text-ink mb-1">
                Extra water lost: <span className="font-semibold text-primary">+{magnitude} litres/hour</span>
              </label>
              <input
                id="prac-mag"
                type="range"
                min={250}
                max={2000}
                step={250}
                value={magnitude}
                onChange={(e) => setMagnitude(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          )}

          <div>
            <label htmlFor="prac-nights" className="block font-medium text-ink mb-1">
              Duration: <span className="font-semibold text-primary">{nights} night(s)</span>
            </label>
            <input
              id="prac-nights"
              type="range"
              min={1}
              max={4}
              value={nights}
              onChange={(e) => setNights(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </div>

          <button
            type="button"
            onClick={() => practiceMutation.mutate()}
            disabled={practiceMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium transition"
          >
            <Play className="w-4 h-4" strokeWidth={1.5} />
            <span>{practiceMutation.isPending ? 'Checking...' : 'Add a pretend leak'}</span>
          </button>
        </div>

        {/* Result & Chart */}
        <div className="lg:col-span-2 bg-surface border border-hairline rounded-xl p-6 shadow-card space-y-4">
          {!result ? (
            <div className="py-16 text-center text-ink-muted text-sm">
              Pick a building and click &quot;Add a pretend leak&quot; to test detection on a quiet week.
            </div>
          ) : (
            <>
              <div className={`p-4 rounded-lg border text-sm ${result.caught ? 'bg-normal-soft border-normal/30 text-ink' : 'bg-watch-soft border-watch/30 text-ink'}`}>
                <div className="font-semibold">{result.plain_result}</div>
                <div className="text-xs text-ink-muted mt-1">{result.label}</div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={result.points} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8F3F8" />
                    <XAxis
                      dataKey="t"
                      tickFormatter={(v) => {
                        const d = new Date(v);
                        return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}:00`;
                      }}
                      stroke="#475569"
                      fontSize={11}
                      minTickGap={40}
                    />
                    <YAxis stroke="#475569" fontSize={11} unit=" L/h" width={72} />
                    <Tooltip />
                    <Area type="monotone" dataKey="expected_hi" fill="#DCFCE7" stroke="transparent" name="Usual upper level" fillOpacity={0.75} />
                    <Area type="monotone" dataKey="expected_lo" fill="#F6FAFC" stroke="transparent" name="Usual lower level" fillOpacity={1} />
                    <Line
                      type="monotone"
                      dataKey="litres"
                      stroke="#0D9488"
                      strokeWidth={2}
                      connectNulls={false}
                      name="Practice flow (L/h)"
                      dot={(props: { cx?: number; cy?: number; payload?: { flag?: boolean; litres?: number | null }; index?: number }) => {
                        const p = props.payload;
                        if (!p || !p.flag || p.litres === null || props.cx === undefined || props.cy === undefined) return <g key={props.index} />;
                        return <circle key={props.index} cx={props.cx} cy={props.cy} r={4.5} fill="#B91C1C" stroke="#FFFFFF" strokeWidth={1.5} />;
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
