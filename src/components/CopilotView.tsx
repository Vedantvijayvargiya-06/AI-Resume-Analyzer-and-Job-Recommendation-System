import { useEffect, useRef, useState } from 'react';
import { Send, Trash2, ShieldCheck } from 'lucide-react';
import { sendCopilotMessage } from '../lib/api';
import { SafeMarkdown, SectionHeading } from './ui/MotionPrimitives';
import type { AnalysisResult, ChatMessage, TargetAnalysis } from '../types';

interface CopilotViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  targetRole: string;
  aiConfigured: boolean;
}

const STORAGE_KEY = 'careerlens_copilot_history_v1';

const SUGGESTED_PROMPTS = [
  'Which career should I choose?',
  'What skills am I missing right now?',
  'Which portfolio project should I build next?',
  'How do I prepare for interviews?',
  'How can I improve my resume bullets?',
];

export function CopilotView({ result, target, targetRole, aiConfigured }: CopilotViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ChatMessage[]) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore storage errors
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const ask = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const userMsg: ChatMessage = { id: uid('u'), role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await sendCopilotMessage({
        question: trimmed,
        history: nextHistory
          .filter((m) => !m.isError && !m.outOfScope)
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content })),
        resumeContext: result
          ? {
              targetRole,
              topRoles: result.ranking.slice(0, 5).map((r) => ({ role: r.role, score: r.score })),
              skills: Object.keys(result.found),
              missingCore: target?.missing_core ?? [],
              weakSkills: target?.weak ?? [],
              qualityScore: result.quality.overall_score,
            }
          : null,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: uid('a'),
          role: 'assistant',
          content: res.data.reply,
          source: res.source,
          notice: res.notice,
          outOfScope: res.outOfScope,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: uid('e'),
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong. Please retry.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeading
        index="Career & Intelligence"
        title="AI Career Copilot"
        subtitle={
          result
            ? `Grounded in ${result.filename} · ${Object.keys(result.found).length} skills · Target: ${targetRole}`
            : 'Ask any career question. Upload a resume for gap-aware mentoring.'
        }
        action={
          messages.length > 0 ? (
            <button
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[#D93800] hover:underline dark:text-[#FF4F17]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear history
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D93800] dark:text-[#FF4F17]" />
          <span>
            {aiConfigured
              ? 'PII-redacted context sent to Gemini server-side with store: false.'
              : 'No GEMINI_API_KEY configured — answers use transparent deterministic logic.'}
          </span>
        </div>
        <span>Scope: resume, careers &amp; CareerLens AI only</span>
      </div>

      <div className="flex h-[560px] flex-col border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-xl font-semibold">How can I help plan your next move?</p>
              <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => ask(p)}
                    className="border border-black/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium transition-colors hover:border-[#D93800] hover:text-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-5 py-3.5 ${
                    m.role === 'user'
                      ? 'bg-[#0C0C0D] text-sm text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                      : m.isError
                        ? 'border border-red-500/40 bg-red-500/[0.06] text-sm text-red-700 dark:text-red-300'
                        : m.outOfScope
                          ? 'border border-amber-500/45 bg-amber-500/[0.08] text-sm text-amber-900 dark:text-amber-200'
                          : 'border border-black/10 bg-[#FAF9F6] dark:border-white/10 dark:bg-[#070708]'
                  }`}
                >
                  {m.role === 'user' || m.isError ? (
                    <p>{m.content}</p>
                  ) : m.outOfScope ? (
                    <>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        Out of scope
                      </p>
                      <p className="mt-1">{m.content}</p>
                    </>
                  ) : (
                    <>
                      <SafeMarkdown text={m.content} />
                      {(m.source || m.notice) && (
                        <p className="mt-2.5 border-t border-black/10 pt-2 font-mono text-[10px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
                          {m.source === 'gemini' ? 'Gemini response' : 'Rule-based fallback'}
                          {m.notice ? ` · ${m.notice}` : ''}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Processing...</p>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-0 border-t border-black/10 dark:border-white/10"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your resume, careers, skills, interviews, or how CareerLens AI works..."
            className="flex-1 bg-transparent px-5 py-4 text-sm text-[#0C0C0D] focus:outline-none dark:text-[#F4F2EC]"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 2}
            className="inline-flex items-center gap-2 bg-[#D93800] px-6 py-4 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] disabled:opacity-45 dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
