import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { fieldApi } from '../lib/api';
import { Printer, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const QRSheet: React.FC = () => {
  const navigate = useNavigate();
  const { data: meters } = useQuery({
    queryKey: ['meters'],
    queryFn: fieldApi.getMeters,
  });

  const [qrUrls, setQrUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!meters) return;
    Promise.all(
      meters.map(async (m) => {
        const url = await QRCode.toDataURL(m.qr_code, { width: 180, margin: 1, color: { dark: '#0B2E3B', light: '#FFFFFF' } });
        return [m.id, url] as const;
      })
    ).then((entries) => {
      setQrUrls(Object.fromEntries(entries));
    });
  }, [meters]);

  return (
    <div className="min-h-screen bg-sky-50 p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface border border-hairline text-xs font-bold text-ink"
        >
          <ArrowLeft className="w-4 h-4" /> Back to App
        </button>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-bold shadow-sm"
        >
          <Printer className="w-4 h-4" /> Print QR Sheet
        </button>
      </div>

      <div className="text-center space-y-1">
        <h1 className="font-heading font-extrabold text-2xl text-ink">
          AquaBaseline Field · Printable Meter QR Codes
        </h1>
        <p className="text-xs text-ink-muted">
          Simulated meter tags for campus pilot demos. Scan or use &quot;Simulate scan&quot; inside the app.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {(meters || []).map((m) => (
          <div
            key={m.id}
            className="bg-surface rounded-2xl p-5 border border-hairline shadow-card flex flex-col items-center text-center space-y-2"
          >
            {qrUrls[m.id] && <img src={qrUrls[m.id]} alt={`QR code for ${m.id}`} className="w-36 h-36" />}
            <div className="font-heading font-extrabold text-base text-ink">{m.id}</div>
            <div className="text-xs font-bold text-primary uppercase">{m.building_id} · {m.kind}</div>
            <div className="text-xs text-ink-muted">{m.location_hint}</div>
            <code className="text-[11px] bg-sky-50 px-2 py-0.5 rounded border border-hairline font-mono">{m.qr_code}</code>
          </div>
        ))}
      </div>
    </div>
  );
};
