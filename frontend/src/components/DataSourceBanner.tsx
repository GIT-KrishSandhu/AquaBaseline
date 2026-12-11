import React, { useState } from 'react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';

interface DataSourceBannerProps {
  isStandin?: boolean;
  sourceLabel?: string;
  mode?: 'real' | 'practice' | 'demo';
}

export const DataSourceBanner: React.FC<DataSourceBannerProps> = ({
  isStandin = true,
  sourceLabel,
  mode = 'real',
}) => {
  const [open, setOpen] = useState(false);

  const label =
    mode === 'practice'
      ? isStandin
        ? 'Stand-in campus data plus a pretend leak'
        : 'Real data plus a pretend leak'
      : mode === 'demo'
      ? 'Demo data (made up)'
      : sourceLabel ||
        (isStandin
          ? 'Stand-in campus data (Tethys schema, CC BY 4.0 pipeline)'
          : 'Real data: campus buildings, anonymised, CC BY 4.0');

  return (
    <div className="bg-surface border border-hairline rounded-xl px-4 py-3 text-sm text-ink">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-primary flex-shrink-0" strokeWidth={1.5} />
          <span className="font-medium">{label}</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-dark focus:outline-none focus:ring-2 focus:ring-primary rounded-md px-2 py-1"
        >
          <span>About this data</span>
          {open ? <ChevronUp className="w-4 h-4" strokeWidth={1.5} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
        </button>
      </div>

      {open && (
        <div className="mt-3 pt-3 border-t border-hairline text-sm text-ink-muted space-y-1.5 max-w-3xl">
          <p>
            <strong>What it is:</strong>{' '}
            {isStandin
              ? 'Hourly water readings matching the Tethys campus dataset format (6 anonymised buildings, 24 months, missing hours kept blank).'
              : 'Hourly water meter readings from the Tethys dataset (Amaxilatis et al., arXiv:2609.22358, CC BY 4.0), covering anonymised non-residential buildings.'}
          </p>
          <p>
            <strong>What is missing:</strong> No building headcount is included, and no confirmed leak labels exist in the dataset.
          </p>
          <p>
            <strong>What we cannot know:</strong> Flagged events show unusual water use, not confirmed leaks. On campus, maintenance staff confirm whether an alert was a real leak.
          </p>
        </div>
      )}
    </div>
  );
};
