import { useEffect, useState } from 'react';
import { evaluateInterviewApi, fetchIntelligenceMeta } from '../lib/api';
import { SectionHeading } from './ui/MotionPrimitives';
import type { AiEnvelope, InterviewEvalPayload, InterviewQuestion } from '../types';

interface InterviewStudioViewProps {
  targetRole: string;
}

export function InterviewStudioView({ targetRole }: InterviewStudioViewProps) {
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<AiEnvelope<InterviewEvalPayload> | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    fetchIntelligenceMeta(targetRole)
      .then((res) => {
        if (!active) return;
        setQuestions(res.questions);
        setSelectedId(res.questions[0]?.id ?? '');
        setEvaluation(null);
        setAnswer('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load interview question bank.');
      });
    return () => {
      active = false;
    };
  }, [targetRole]);

  const activeQ = questions.find((q) => q.id === selectedId) ?? questions[0];

  const handleEvaluate = async () => {
    if (!activeQ) return;
    setError(null);
    setLoading(true);
    try {
      const res = await evaluateInterviewApi({
        role: targetRole,
        category: activeQ.category,
        question: activeQ.question,
        answer,
      });
      setEvaluation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <SectionHeading
        index="Career & Intelligence"
        title={`Interview Studio — ${targetRole}`}
        subtitle="Practice Technical, Coding, Behavioral, and HR prompts with structured feedback. Scores are study estimates only."
      />

      <div className="grid grid-cols-1 gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
        <div className="border-b border-black/10 bg-[#FAF9F6] dark:border-white/10 dark:bg-[#0B0C0E] lg:col-span-5 lg:border-b-0 lg:border-r">
          <p className="border-b border-black/10 px-6 py-4 font-mono text-[11px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
            Question bank ({questions.length})
          </p>
          <div className="divide-y divide-black/10 dark:divide-white/10">
            {questions.map((q) => {
              const active = q.id === activeQ?.id;
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setSelectedId(q.id);
                    setEvaluation(null);
                    setAnswer('');
                  }}
                  className={`w-full px-6 py-4 text-left transition-colors ${
                    active
                      ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                      : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <p className={`font-mono text-[10px] ${active ? 'text-[#FF4F17] dark:text-[#D93800]' : 'text-[#D93800] dark:text-[#FF4F17]'}`}>
                    {q.category} · {q.focus}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed">{q.question}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col bg-white dark:bg-[#0E0F11] lg:col-span-7">
          {activeQ && (
            <div className="p-6 sm:p-8">
              <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
                {activeQ.category} Prompt
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold">{activeQ.question}</h2>
              <textarea
                rows={7}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write your answer (context, technical trade-offs, and verified outcome)..."
                className="mt-5 w-full border border-black/15 bg-[#FAF9F6] p-4 font-mono text-xs leading-relaxed text-[#0C0C0D] focus:border-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:text-[#F4F2EC] dark:focus:border-[#FF4F17]"
              />
              {error && <p className="mt-2 text-xs text-[#D93800] dark:text-[#FF4F17]">{error}</p>}
              <div className="mt-4 flex justify-end">
                <button
                  disabled={loading || answer.trim().length < 10}
                  onClick={handleEvaluate}
                  className="bg-[#D93800] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] disabled:opacity-45 dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
                >
                  {loading ? 'Evaluating...' : 'Evaluate Answer'}
                </button>
              </div>
            </div>
          )}

          {evaluation && (
            <div className="border-t border-black/10 bg-[#FAF9F6] p-6 dark:border-white/10 dark:bg-[#0B0C0E] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold">Practice feedback</h3>
                <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                  {evaluation.source === 'gemini' ? `Gemini (${evaluation.model})` : 'Rule-based fallback'}
                </span>
              </div>
              {evaluation.notice && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">{evaluation.notice}</p>
              )}

              <div className="mt-5 grid grid-cols-3 divide-x divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11]">
                {[
                  { label: 'Clarity', val: evaluation.data.clarity },
                  { label: 'Technical Depth', val: evaluation.data.technicalDepth },
                  { label: 'Structure', val: evaluation.data.structure },
                ].map((m) => (
                  <div key={m.label} className="p-4 text-center">
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                      {Math.round(m.val)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#585A60] dark:text-[#92959C]">{m.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-mono text-emerald-700 dark:text-emerald-400">Strengths</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#383A40] dark:text-[#C5C7CD]">
                    {evaluation.data.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-amber-600 dark:text-amber-400">Improvements</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#383A40] dark:text-[#C5C7CD]">
                    {evaluation.data.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="mt-5 border-t border-black/10 pt-3 text-xs text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
                <strong className="text-[#0C0C0D] dark:text-[#F4F2EC]">Suggested follow-up:</strong>{' '}
                {evaluation.data.followUpQuestion}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
