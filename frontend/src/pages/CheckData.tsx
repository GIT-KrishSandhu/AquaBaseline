import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api, DataQualityReport } from '../lib/api';
import { UploadCloud, FileSpreadsheet, Download, AlertCircle } from 'lucide-react';

export const CheckData: React.FC = () => {
  const [report, setReport] = useState<DataQualityReport | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.validateCsv(file),
    onSuccess: (data) => setReport(data),
  });

  const sampleMutation = useMutation({
    mutationFn: api.getSampleDataQuality,
    onSuccess: (data) => setReport(data),
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) uploadMutation.mutate(e.target.files[0]);
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AquaBaseline_DataCheck_${report.filename}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">Check my data</h1>
          <p className="text-base text-ink-muted">
            Upload a CSV water file to check for missing hours, impossible jumps, and math mismatches.
          </p>
        </div>

        <button
          type="button"
          onClick={() => sampleMutation.mutate()}
          disabled={sampleMutation.isPending}
          className="px-4 py-2 rounded-lg border border-hairline bg-surface hover:border-primary text-sm font-medium text-ink transition self-start"
        >
          {sampleMutation.isPending ? 'Checking...' : 'Try sample public dataset (500 rows)'}
        </button>
      </div>

      <div className="bg-surface border-2 border-dashed border-hairline rounded-xl p-8 text-center space-y-3">
        <UploadCloud className="w-8 h-8 text-primary mx-auto" strokeWidth={1.5} />
        <div className="text-sm text-ink-muted">Upload a CSV file (up to 10 MB) to run automated checks.</div>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-sm font-medium cursor-pointer transition">
          <FileSpreadsheet className="w-4 h-4" strokeWidth={1.5} />
          <span>Choose CSV file</span>
          <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
        </label>
      </div>

      {report && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="bg-surface border border-hairline rounded-xl p-5 shadow-card">
              <div className="text-ink-muted">Share of readings that passed</div>
              <div className="text-2xl font-semibold text-ink tabular-nums mt-1">{report.passed_pct}%</div>
              <div className="text-xs text-ink-muted mt-1">{report.total_rows} rows, {report.total_columns} columns</div>
            </div>
            <div className="bg-surface border border-hairline rounded-xl p-5 shadow-card">
              <div className="text-ink-muted">Missing cells &amp; duplicates</div>
              <div className="text-2xl font-semibold text-ink tabular-nums mt-1">
                {report.issues_summary.missing_cells + report.issues_summary.duplicate_rows}
              </div>
            </div>
            <div className="bg-surface border border-hairline rounded-xl p-5 shadow-card">
              <div className="text-ink-muted">Impossible population rows</div>
              <div className="text-2xl font-semibold text-alert tabular-nums mt-1">
                {report.issues_summary.implied_population_violations}
              </div>
            </div>
          </div>

          {report.implied_population_findings.length > 0 && (
            <div className="p-5 rounded-xl bg-alert-soft border border-alert/20 space-y-2 text-sm text-ink">
              <div className="flex items-center gap-2 font-semibold text-alert">
                <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                <span>Math mismatch found in this dataset</span>
              </div>
              <p className="text-ink-muted">
                Comparing total water use with litres per person per day implies roughly 5 billion people per country. That shows why automated data checks are needed before trusting public figures.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-hairline bg-surface hover:border-primary text-sm font-medium text-ink"
            >
              <Download className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Download report (JSON)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
