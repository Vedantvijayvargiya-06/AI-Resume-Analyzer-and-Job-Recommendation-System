import { useRef, useState } from 'react';
import { UploadCloud, AlertCircle, Sparkles, CheckSquare, Square } from 'lucide-react';
import { matchJobDescriptionApi } from '../lib/api';
import type { AiEnvelope, AnalysisResult, JdInsightPayload, JobDescriptionMatch } from '../types';

interface JobMatcherViewProps {
  result: AnalysisResult | null;
  aiConfigured: boolean;
  onOpenAnalyzer: () => void;
}

export function JobMatcherView({ result, aiConfigured, onOpenAnalyzer }: JobMatcherViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [jdText, setJdText] = useState('');
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [includeAi, setIncludeAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<JobDescriptionMatch | null>(null);
  const [aiInsights, setAiInsights] = useState<AiEnvelope<JdInsightPayload> | null>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  if (!result) {
    return (
      <div className="rounded-none border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Upload your resume first to compare a job description
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Once your resume is analyzed, paste or upload any job posting to inspect matching requirements, missing skills and an actionable prep checklist.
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

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await matchJobDescriptionApi({
        foundSkills: Object.keys(result.found),
        weakSkills: result.weak,
        jobDescription: jdFile ? undefined : jdText,
        file: jdFile,
        includeAi,
      });
      setMatch(response.match);
      setAiInsights(response.aiInsights);
      setChecked({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze job description.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Job Description Matcher
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Comparing against <strong>{result.filename}</strong> ({Object.keys(result.found).length} detected skills).
        </p>
      </div>

      <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="jd-textarea" className="text-sm font-semibold text-slate-900 dark:text-white">
            Paste job description or upload a file (.pdf, .docx, .txt)
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={(e) => {
                setJdFile(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {jdFile ? jdFile.name : 'Upload JD file'}
            </button>
            {jdFile && (
              <button
                onClick={() => {
                  setJdFile(null);
                  if (fileRef.current) fileRef.current.value = '';
                }}
                className="text-xs text-slate-500 hover:text-red-600"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <textarea
          id="jd-textarea"
          rows={7}
          disabled={Boolean(jdFile)}
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Example:&#10;Requirements:&#10;- Strong Python, SQL and FastAPI experience&#10;- Hands-on Docker and PostgreSQL&#10;&#10;Preferred:&#10;- Experience with Kubernetes and AWS"
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#D93800] focus:outline-none focus:ring-1 focus:ring-[#D93800] disabled:opacity-50 dark:border-white/15 dark:bg-[#070708] dark:text-slate-100 dark:focus:border-[#FF4F17]"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={includeAi}
              onChange={(e) => setIncludeAi(e.target.checked)}
              className="rounded border-slate-300 text-[#D93800] focus:ring-[#D93800]"
            />
            <span>
              Include Gemini analysis {aiConfigured ? '(redacted text sent server-side)' : '(fallback notes if key unset)'}
            </span>
          </label>
          <button
            disabled={loading || (!jdFile && jdText.trim().length < 25)}
            onClick={handleSubmit}
            className="whitespace-nowrap rounded-lg bg-[#D93800] dark:bg-[#FF4F17] dark:text-[#070708] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:hover:bg-[#F4F2EC] disabled:opacity-50 "
          >
            {loading ? 'Comparing...' : 'Compare with Resume'}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {match && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-none border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0E0F11]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Compatibility Estimate</div>
              <div className="mt-2 font-mono text-3xl font-bold text-[#D93800] dark:text-[#FF4F17] tabular-nums">
                {match.compatibility_score.toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">{match.label}</div>
            </div>
            <div className="rounded-none border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0E0F11]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Required Skills Matched</div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {match.matched_required.length}/{match.required_skills.length}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Weighted coverage {match.coverage.toFixed(0)}%
              </div>
            </div>
            <div className="rounded-none border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0E0F11]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Preferred Skills Matched</div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {match.matched_preferred.length}/{match.preferred_skills.length}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                TF-IDF similarity {match.cosine.toFixed(0)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Requirement comparison
              </h2>
              <div className="mt-4 space-y-4 text-xs">
                <div>
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400">Matched required</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {match.matched_required.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-red-700 dark:text-red-400">Missing required</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {match.missing_required.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400">Matched preferred</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {match.matched_preferred.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-amber-700 dark:text-amber-400">Missing preferred</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {match.missing_preferred.join(', ') || 'None'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Preparation checklist
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {match.checklist.map((item, idx) => {
                  const done = Boolean(checked[idx]);
                  return (
                    <li key={idx}>
                      <button
                        onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className="flex w-full items-start gap-2.5 text-left"
                      >
                        {done ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}>
                          {item}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {aiInsights && (
            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#D93800] dark:text-[#FF4F17]" />
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {aiInsights.source === 'gemini' ? 'Gemini Deep Analysis' : 'Rule-Based JD Notes'}
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {aiInsights.source === 'gemini' ? `Model: ${aiInsights.model}` : 'Deterministic fallback'}
                </span>
              </div>
              {aiInsights.notice && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{aiInsights.notice}</p>
              )}
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{aiInsights.data.roleSummary}</p>
              <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Interview focus areas</div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                    {aiInsights.data.interviewFocusAreas.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Tailoring suggestions</div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                    {aiInsights.data.tailoringSuggestions.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
