import { useState } from 'react';
import { CheckSquare, Square, ExternalLink, Sparkles } from 'lucide-react';
import { fetchRoadmapGuide } from '../lib/api';
import { SectionHeading } from './ui/MotionPrimitives';
import type { AiEnvelope, RoadmapCoachPayload, TargetAnalysis } from '../types';

interface RoadmapViewProps {
  target: TargetAnalysis | null;
  completedIds: Record<string, boolean>;
  aiConfigured: boolean;
  onToggleComplete: (id: string) => void;
  onOpenAnalyzer: () => void;
}

export function RoadmapView({
  target,
  completedIds,
  aiConfigured,
  onToggleComplete,
  onOpenAnalyzer,
}: RoadmapViewProps) {
  const [coach, setCoach] = useState<AiEnvelope<RoadmapCoachPayload> | null>(null);
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  if (!target) {
    return (
      <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Learning Hub</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          Upload a resume to generate a learning roadmap
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
          Your weekly roadmap sequences core skill gaps first, paired with practice tasks, milestones, and verified resources.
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

  const total = target.roadmap.length;
  const doneCount = target.roadmap.filter((item) => completedIds[item.id]).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 100;

  const handleLoadCoach = async () => {
    setCoachError(null);
    setLoadingCoach(true);
    try {
      const missing = target.roadmap.map((r) => r.skill);
      const res = await fetchRoadmapGuide(target.role, missing);
      setCoach(res);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Could not load study strategy right now.');
    } finally {
      setLoadingCoach(false);
    }
  };

  return (
    <div className="space-y-10">
      <SectionHeading
        index="Growth & Export"
        title={`Learning Roadmap — ${target.role}`}
        subtitle={`${total} prioritized milestones · approximately ${target.total_roadmap_hours} study hours. Progress saves locally in your browser.`}
        action={
          total > 0 ? (
            <button
              disabled={loadingCoach}
              onClick={handleLoadCoach}
              className="inline-flex items-center gap-2 whitespace-nowrap border border-black/15 px-4 py-2 text-xs font-semibold transition-colors hover:border-[#D93800] hover:text-[#D93800] disabled:opacity-50 dark:border-white/20 dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loadingCoach ? 'Generating...' : aiConfigured ? 'Explain strategy with Gemini' : 'Explain study strategy'}
            </button>
          ) : undefined
        }
      />

      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex items-center justify-between text-sm">
          <span className="font-display font-semibold">Completion progress</span>
          <span className="font-mono text-xs tabular-nums text-[#D93800] dark:text-[#FF4F17]">
            {doneCount}/{total} completed ({pct}%)
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full bg-black/10 dark:bg-white/10">
          <div
            className="h-full bg-[#D93800] transition-all duration-300 dark:bg-[#FF4F17]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {coachError && (
        <div className="border border-red-500/40 bg-red-500/[0.06] px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {coachError}
        </div>
      )}

      {coach && (
        <div className="border border-black/10 bg-[#FAF9F6] p-6 dark:border-white/10 dark:bg-[#0B0C0E]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">
              {coach.source === 'gemini' ? 'Gemini Study Strategy' : 'Study Strategy Overview'}
            </h2>
            <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
              {coach.source === 'gemini' ? coach.model : 'Rule-based fallback'}
            </span>
          </div>
          {coach.notice && (
            <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">{coach.notice}</p>
          )}
          <p className="mt-3 text-sm leading-relaxed text-[#383A40] dark:text-[#C5C7CD]">
            {coach.data.strategyOverview}
          </p>
          <p className="mt-3 text-xs text-[#585A60] dark:text-[#92959C]">
            <strong className="text-[#0C0C0D] dark:text-[#F4F2EC]">Suggested capstone:</strong> {coach.data.capstoneIdea}
          </p>
        </div>
      )}

      {total === 0 ? (
        <div className="border border-emerald-500/40 bg-emerald-500/[0.06] p-6 text-sm text-emerald-800 dark:text-emerald-200">
          All mapped skills for {target.role} are already present on your resume. Focus on adding measurable project outcomes and practicing system design or interviews.
        </div>
      ) : (
        <div className="divide-y divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11]">
          {target.roadmap.map((item, idx) => {
            const done = Boolean(completedIds[item.id]);
            return (
              <div
                key={item.id}
                className={`p-6 transition-colors ${done ? 'bg-black/[0.02] opacity-75 dark:bg-white/[0.02]' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <button
                    onClick={() => onToggleComplete(item.id)}
                    className="flex items-start gap-4 text-left"
                  >
                    {done ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#D93800] dark:text-[#FF4F17]" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#585A60] dark:text-[#92959C]" />
                    )}
                    <div>
                      <p className="font-mono text-[11px] tabular-nums text-[#585A60] dark:text-[#92959C]">
                        {String(idx + 1).padStart(2, '0')} · {item.weeks} · {item.priority} · ~{item.hours} hrs
                      </p>
                      <h3
                        className={`mt-0.5 font-display text-lg font-semibold ${
                          done ? 'line-through text-[#585A60] dark:text-[#92959C]' : ''
                        }`}
                      >
                        {item.skill}
                      </h3>
                    </div>
                  </button>
                  {item.resource_url && (
                    <a
                      href={item.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-[#D93800] hover:underline dark:text-[#FF4F17]"
                    >
                      {item.resource_title}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 pl-9 text-xs text-[#585A60] dark:text-[#92959C] md:grid-cols-3">
                  <div>
                    <p className="font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">Study topic</p>
                    <p className="mt-1">{item.topic}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">Practice exercise</p>
                    <p className="mt-1">{item.practice}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">Milestone</p>
                    <p className="mt-1">{item.milestone}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
