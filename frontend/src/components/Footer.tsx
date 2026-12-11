import React from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-surface border-t border-hairline mt-16 py-10 text-sm text-ink-muted">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="font-semibold text-base text-ink">AquaBaseline</div>
            <p className="max-w-sm">
              Campus water monitoring that spots unusual water use early. Built by Krish Sandhu (KIET Group of Institutions, 1M1B capstone).
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-ink">Explore</div>
            <ul className="space-y-1.5">
              <li><Link to="/practice" className="hover:text-primary">Practice mode: try a leak</Link></li>
              <li><Link to="/learn" className="hover:text-primary">Why colleges need this</Link></li>
              <li><Link to="/check-data" className="hover:text-primary">Check my data (CSV tool)</Link></li>
              <li><Link to="/learn#glossary" className="hover:text-primary">Plain-word glossary</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-ink">For installers and partners</div>
            <p>
              <a
                href="/docs/AquaBaseline_Meter_Brief.pdf"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page), opens in a new tab"
                className="inline-flex items-start gap-2 text-primary hover:text-primary-dark font-medium underline underline-offset-2"
              >
                <FileText className="w-4 h-4 mt-1 flex-shrink-0" strokeWidth={1.5} />
                <span>Meter guide: what to buy, what it costs, how to fit it (PDF, 1 page)</span>
              </a>
            </p>
            <p className="text-xs text-ink-muted">Prices checked Nov 2026 (indicative, not quotes)</p>
          </div>
        </div>

        <div className="pt-6 border-t border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <span>
            Credits: Tethys dataset pipeline by Amaxilatis et al. (CC BY 4.0); Unslop design method by Damir Sokolovsky (CC BY 4.0).
          </span>
          <span>Not yet tested on physical KIET meters.</span>
        </div>
      </div>
    </footer>
  );
};
