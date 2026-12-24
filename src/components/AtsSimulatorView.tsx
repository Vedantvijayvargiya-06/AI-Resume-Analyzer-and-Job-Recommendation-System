import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, AlertCircle } from 'lucide-react';
import { simulateAtsApi } from '../lib/api';
import { AnimatedCounter, SectionHeading } from './ui/MotionPrimitives';
import type { AnalysisResult, AtsSimulationResult } from '../types';

interface AtsSimulatorViewProps {
  result: AnalysisResult | null;
  targetRole: string;
  onOpenAnalyzer: () => void;
}

export function AtsSimulatorView({ result, targetRole, onOpenAnalyzer }: AtsSimulatorViewProps) {
  const [jdText, setJdText] = useState('');
  const [ats, setAts] = useState<AtsSimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const runSimulation = async (jd?: string) => {
    if (!result) return;
    const reqId = ++reqIdRef.current;
    setError(null);
    setLoading(true);
    try {
      const res = await simulateAtsApi(result, targetRole, jd);
      if (reqId === reqIdRef.current) setAts(res.ats);
    } catch (err) {
      if (reqId === reqIdRef.current) {
        setError(err instanceof Error ? err.message : 'ATS simulation failed. Please retry.');
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (result) {
      void runSimulation(jdText || undefined);
    }
  }, [result, targetRole]);

  if (!result) {
    return (
      <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">ATS Simulator</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          Upload a resume to run the ATS Screening Simulator
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
          Inspect formatting checks, keyword coverage, section headings, action verbs, and quantified impact.
        </p>
        <button
          onClick={onOpenAnalyzer}
          className="mt-6 bg-[#D93800] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
        >
          Upload Resume
        </button>
      </div>
    );
  }

  const score = ats?.overall_score ?? 0;
  const ringOffset = 283 - (283 * Math.min(100, Math.max(0, score))) / 100;

  return (
    <div className="space-y-10">
      <SectionHeading
        index="02. Resume & Screening"
        title="ATS Resume Simulator"
        subtitle={`Screening estimate for ${result.filename} targeting ${targetRole}. Heuristic check only — never a hiring guarantee.`}
      />

      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <label htmlFor="ats-jd" className="block font-mono text-xs text-[#585A60] dark:text-[#92959C]">
          Optional: paste a job description to override default role keywords
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <textarea
            id="ats-jd"
            rows={2}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste job requirements here..."
            className="flex-1 border border-black/15 bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-xs text-[#0C0C0D] focus:border-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:text-[#F4F2EC] dark:focus:border-[#FF4F17]"
          />
          <button
            disabled={loading}
            onClick={() => runSimulation(jdText)}
            className="shrink-0 self-end whitespace-nowrap bg-[#D93800] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] disabled:opacity-50 dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
          >
            {loading ? 'Screening...' : 'Re-run Simulation'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/[0.06] px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {ats && (
        <>
          <div className="grid grid-cols-1 gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center border-b border-black/10 bg-white p-8 dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-4 lg:border-b-0 lg:border-r">
              <div className="relative h-40 w-40">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="currentColor"
                    className="text-black/10 dark:text-white/10"
                    strokeWidth="6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="currentColor"
                    className="text-[#D93800] transition-all duration-700 dark:text-[#FF4F17]"
                    strokeWidth="6"
                    strokeDasharray="283"
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-3xl font-semibold">
                    <AnimatedCounter value={ats.overall_score} suffix="%" />
                  </span>
                  <span className="font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">estimate</span>
                </div>
              </div>
              <p className="mt-4 text-center font-display text-base font-semibold">{ats.label}</p>
              <p className="mt-1 text-center font-mono text-[11px] tabular-nums text-[#585A60] dark:text-[#92959C]">
                {ats.action_verb_count} verbs · {ats.quantified_bullets} metrics
              </p>
            </div>

            <div className="bg-[#FAF9F6] p-6 dark:bg-[#0B0C0E] sm:p-8 lg:col-span-8">
              <h2 className="font-display text-base font-semibold">Component breakdown</h2>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {[
                  { label: 'Keyword Coverage (35%)', value: ats.keyword_coverage },
                  { label: 'Section Completeness (25%)', value: ats.section_score },
                  { label: 'Formatting Cleanliness (15%)', value: ats.formatting_score },
                  { label: 'Impact & Metrics (15%)', value: ats.impact_score },
                  { label: 'Readability (10%)', value: ats.readability_score },
                ].map((sub) => (
                  <div key={sub.label}>
                    <div className="flex justify-between text-xs font-medium">
                      <span>{sub.label}</span>
                      <span className="font-mono tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                        {sub.value}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full bg-[#0C0C0D] transition-all duration-500 dark:bg-[#F4F2EC]"
                        style={{ width: `${sub.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 grid grid-cols-1 gap-4 border-t border-black/10 pt-5 text-xs dark:border-white/10 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-emerald-700 dark:text-emerald-400">
                    Matched keywords ({ats.matched_keywords.length})
                  </p>
                  <p className="mt-1 text-[#383A40] dark:text-[#C5C7CD]">
                    {ats.matched_keywords.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[#D93800] dark:text-[#FF4F17]">
                    Missing keywords ({ats.missing_keywords.length})
                  </p>
                  <p className="mt-1 text-[#383A40] dark:text-[#C5C7CD]">
                    {ats.missing_keywords.join(', ') || 'None'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
            <div className="border-b border-black/10 px-6 py-4 dark:border-white/10">
              <h2 className="font-display text-base font-semibold">Screening audit checklist</h2>
            </div>
            <div className="divide-y divide-black/10 dark:divide-white/10">
              {ats.checks.map((chk) => (
                <div key={chk.id} className="flex items-start justify-between gap-4 px-6 py-4">
                  <div className="flex items-start gap-3">
                    {chk.status === 'pass' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : chk.status === 'warn' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93800] dark:text-[#FF4F17]" />
                    )}
                    <div>
                      <p className="text-sm font-medium">{chk.label}</p>
                      <p className="text-xs text-[#585A60] dark:text-[#92959C]">{chk.detail}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                    {chk.category}
                  </span>
                </div>
              ))}
            </div>
            <p className="border-t border-black/10 px-6 py-3.5 text-xs text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
              {ats.disclaimer}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
