import { useEffect, useState } from 'react';
import { fetchProjectRecommendations } from '../lib/api';
import { SpotlightCard } from './ui/MotionPrimitives';
import type { AnalysisResult, ProjectRecommendation, TargetAnalysis } from '../types';

interface ProjectEngineViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  targetRole: string;
}

export function ProjectEngineView({ result, target, targetRole }: ProjectEngineViewProps) {
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [projects, setProjects] = useState<ProjectRecommendation[]>([]);

  useEffect(() => {
    fetchProjectRecommendations({
      role: targetRole,
      foundSkills: result ? Object.keys(result.found) : [],
      missingCore: target?.missing_core ?? [],
      level,
    })
      .then((res) => setProjects(res.projects))
      .catch(() => undefined);
  }, [result, target, targetRole, level]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Portfolio Project Engine — {targetRole}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tailored builds designed to close your missing core gaps and turn listed keywords into GitHub proof.
          </p>
        </div>
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.06]">
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevel(lvl)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                level === lvl
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0E0F11] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {projects.map((p) => (
          <SpotlightCard key={p.id} className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#D93800] dark:text-[#FF4F17]">
                  {p.difficulty}
                  {p.addresses_missing.length > 0
                    ? ` · Closes gaps: ${p.addresses_missing.join(', ')}`
                    : ''}
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {p.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{p.description}</p>
              </div>
              <div className="text-xs font-mono text-[#D93800] dark:text-[#FF4F17]">
                {p.technologies.join(' · ')}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-100 pt-4 text-xs dark:border-white/[0.07] md:grid-cols-3">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Features to implement</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Milestones</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                  {p.milestones.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">GitHub deliverables</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                  {p.github_deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
