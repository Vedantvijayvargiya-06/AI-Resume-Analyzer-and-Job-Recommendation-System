import { useState } from 'react';
import { Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';
import { fetchResumeFeedback } from '../lib/api';
import type { AiEnvelope, AnalysisResult, ResumeFeedbackPayload, TargetAnalysis } from '../types';

interface AssistantViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  targetRole: string;
  aiConfigured: boolean;
}

export function AssistantView({ result, target, targetRole, aiConfigured }: AssistantViewProps) {
  const [input, setInput] = useState(
    result?.preview_text.slice(0, 2000) ?? ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AiEnvelope<ResumeFeedbackPayload> | null>(null);

  const handleReview = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetchResumeFeedback({
        text: input,
        targetRole,
        missingCore: target?.missing_core ?? [],
        weakSkills: target?.weak ?? [],
      });
      setFeedback(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate feedback.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Resume Improvement Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Improve bullet points and project descriptions for <strong>{targetRole}</strong> without fabricating experience or achievements.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-none border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:bg-[#0E0F11] dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D93800] dark:text-[#FF4F17]" />
        <span>
          {aiConfigured
            ? 'Emails, phone numbers, URLs and protected attributes are automatically redacted on the server before text is sent to the Gemini API (zero-retention mode).'
            : 'No Gemini API key is configured on the server yet, so requests return honest rule-based improvement guidance automatically.'}
        </span>
      </div>

      <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="assistant-input" className="text-sm font-semibold text-slate-900 dark:text-white">
            Bullet points or project descriptions to improve
          </label>
          {result && (
            <button
              onClick={() => setInput(result.preview_text.slice(0, 2500))}
              className="text-xs font-medium text-[#D93800] hover:underline dark:text-[#FF4F17]"
            >
              Load redacted resume text
            </button>
          )}
        </div>
        <textarea
          id="assistant-input"
          rows={7}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="- Helped the team with backend API bug fixes and testing.&#10;- Worked on a machine learning project using Python."
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#D93800] focus:outline-none focus:ring-1 focus:ring-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:text-slate-100 dark:focus:border-[#FF4F17]"
        />
        <div className="mt-4 flex justify-end">
          <button
            disabled={loading || input.trim().length < 15}
            onClick={handleReview}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D93800] dark:bg-[#FF4F17] dark:text-[#070708] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:hover:bg-[#F4F2EC] disabled:opacity-50 "
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Reviewing...' : 'Generate Feedback'}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {feedback && (
        <div className="space-y-6">
          <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {feedback.source === 'gemini' ? 'Gemini Writing Review' : 'Rule-Based Writing Review'}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {feedback.source === 'gemini' ? `Model: ${feedback.model}` : 'Deterministic fallback'}
              </span>
            </div>
            {feedback.notice && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{feedback.notice}</p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {feedback.data.summary}
            </p>
          </div>

          {feedback.data.rewrittenBullets.length > 0 && (
            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Suggested wording (verify before using)
              </h3>
              <div className="mt-4 space-y-4">
                {feedback.data.rewrittenBullets.map((b, i) => (
                  <div key={i} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-white/10">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Verified original</div>
                    <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">{b.original}</p>
                    <div className="mt-2 text-xs font-medium text-[#D93800] dark:text-[#FF4F17]">Suggested rewrite</div>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{b.suggestedWording}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Stronger action verbs
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {feedback.data.actionVerbSuggestions.map((item, i) => (
                  <li key={i} className="flex justify-between gap-4 border-b border-slate-100 pb-2 dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">"{item.weakPhrase}"</span>
                    <span className="text-right font-medium text-slate-900 dark:text-white">
                      {item.strongerAlternatives.join(' / ')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-none border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Section advice &amp; keyword reminders
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                {feedback.data.sectionAdvice.map((s, i) => (
                  <li key={i}>
                    <strong className="text-slate-900 dark:text-white">{s.section}:</strong> {s.advice}
                  </li>
                ))}
              </ul>
              {feedback.data.keywordSuggestions.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Keywords to add only if genuinely practiced:
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">
                    {feedback.data.keywordSuggestions.join(' · ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
