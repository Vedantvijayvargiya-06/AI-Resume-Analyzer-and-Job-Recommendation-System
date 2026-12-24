import { useEffect, useState } from 'react';
import { FileDown, FileText, AlertCircle } from 'lucide-react';
import { downloadPdfReport, downloadTextReport } from '../lib/api';
import type { AnalysisResult, TargetAnalysis } from '../types';

interface ReportViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  onOpenAnalyzer: () => void;
}

export function ReportView({ result, target, onOpenAnalyzer }: ReportViewProps) {
  const [preview, setPreview] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!result || !target) return;
    let active = true;
    downloadTextReport(result, target.role)
      .then((txt) => {
        if (active) {
          setPreview(txt);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setPreview('');
          setError(err instanceof Error ? err.message : 'Could not generate report preview.');
        }
      });
    return () => {
      active = false;
    };
  }, [result, target]);

  if (!result || !target) {
    return (
      <div className="rounded-none border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Upload a resume to generate downloadable reports
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Export a formatted multi-page PDF report with embedded charts, skill gaps and a learning schedule, or download a plain-text summary.
        </p>
        <button
          onClick={onOpenAnalyzer}
          className="mt-5 rounded-lg bg-[#D93800] dark:bg-[#FF4F17] dark:text-[#070708] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C0C0D] dark:hover:bg-[#F4F2EC] "
        >
          Upload Resume
        </button>
      </div>
    );
  }

  const handleDownloadPdf = async () => {
    setError(null);
    setDownloadingPdf(true);
    try {
      const blob = await downloadPdfReport(result, target.role);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careerlens_report_${target.role.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadTxt = () => {
    if (!preview) return;
    const blob = new Blob([preview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'careerlens_analysis_report.txt';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Report Generator — {target.role}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Includes executive summary, vector bar chart of top roles, extracted skills, skill gap analysis, improvement tips, and roadmap.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDownloadTxt}
            disabled={!preview}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-[#0E0F11] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileText className="h-4 w-4" />
            Download .txt
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#D93800] dark:bg-[#FF4F17] dark:text-[#070708] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C0C0D] dark:hover:bg-[#F4F2EC] disabled:opacity-50 "
          >
            <FileDown className="h-4 w-4" />
            {downloadingPdf ? 'Generating PDF...' : 'Download PDF Report'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Text report preview
        </h2>
        <pre className="mt-3 max-h-[520px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-white/10 dark:bg-[#070708] dark:text-slate-200">
          {preview || (error ? 'Preview unavailable — see error above.' : 'Generating preview...')}
        </pre>
      </div>
    </div>
  );
}
