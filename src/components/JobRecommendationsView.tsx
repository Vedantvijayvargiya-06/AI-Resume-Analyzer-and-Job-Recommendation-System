import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ExternalLink } from 'lucide-react';
import { SectionHeading } from './ui/MotionPrimitives';
import type { AnalysisResult, FullRoleCatalogItem } from '../types';

interface JobRecommendationsViewProps {
  result: AnalysisResult | null;
  catalog: FullRoleCatalogItem[];
  targetRole: string;
  dark: boolean;
  onSelectTargetRole: (role: string) => void;
  onOpenAnalyzer: () => void;
}

export function JobRecommendationsView({
  result,
  catalog,
  targetRole,
  dark,
  onSelectTargetRole,
  onOpenAnalyzer,
}: JobRecommendationsViewProps) {
  const [trackFilter, setTrackFilter] = useState<string>('All');
  const [showAll, setShowAll] = useState(false);

  const tracks = useMemo(() => {
    const unique = Array.from(new Set(catalog.map((c) => c.meta.track)));
    return ['All', ...unique];
  }, [catalog]);

  const catalogByRole = useMemo(
    () => new Map(catalog.map((item) => [item.role, item])),
    [catalog]
  );

  if (!result) {
    return (
      <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Job Matches</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          Upload a resume to see job recommendations
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
          Ranks {catalog.length || 15} career profiles transparently using weighted skill coverage (60%) and TF-IDF cosine similarity (40%).
        </p>
        <button
          onClick={onOpenAnalyzer}
          className="mt-6 bg-[#D93800] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
        >
          Go to Resume Analyzer
        </button>
      </div>
    );
  }

  const filtered = result.ranking.filter((r) => {
    if (trackFilter === 'All') return true;
    return catalogByRole.get(r.role)?.meta.track === trackFilter;
  });

  const displayed = showAll ? filtered : filtered.slice(0, 5);
  const chartData = filtered.slice(0, 8).map((r) => ({
    role: r.role.length > 20 ? r.role.slice(0, 19) + '…' : r.role,
    coverage: r.coverage,
    cosine: r.cosine,
    score: r.score,
  }));

  const axisColor = dark ? '#92959C' : '#585A60';
  const gridColor = dark ? 'rgba(244,242,236,0.08)' : 'rgba(12,12,13,0.08)';

  return (
    <div className="space-y-10">
      <SectionHeading
        index="Career & Intelligence"
        title="Job Role Recommendations"
        subtitle="Estimated match = 60% weighted skill coverage (core 2×) + 40% TF-IDF cosine similarity. For career guidance only."
        action={
          <div className="flex flex-wrap border border-black/15 dark:border-white/15">
            {tracks.map((track) => (
              <button
                key={track}
                onClick={() => setTrackFilter(track)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                  trackFilter === track
                    ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                    : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        }
      />

      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <h2 className="font-display text-base font-semibold">Coverage vs. TF-IDF cosine across top roles</h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 16, right: 20 }}>
              <CartesianGrid stroke={gridColor} horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} unit="%" />
              <YAxis dataKey="role" type="category" width={145} tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: dark ? '#0A0B0D' : '#FFFFFF',
                  borderColor: dark ? 'rgba(244,242,236,0.2)' : 'rgba(12,12,13,0.2)',
                  borderRadius: 0,
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="coverage" name="Skill coverage (%)" fill={dark ? '#FF4F17' : '#D93800'} barSize={9} />
              <Bar dataKey="cosine" name="TF-IDF cosine (%)" fill={dark ? '#F4F2EC' : '#0C0C0D'} barSize={9} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
          <h2 className="font-display text-base font-semibold">
            {showAll ? `All ${filtered.length} matching roles` : `Top ${displayed.length} recommended roles`}
          </h2>
          {filtered.length > 5 && (
            <button
              onClick={() => setShowAll((v) => !v)}
              className="link-underline font-mono text-xs text-[#D93800] dark:text-[#FF4F17]"
            >
              {showAll ? 'Show top 5 only' : `Show all ${filtered.length} roles`}
            </button>
          )}
        </div>

        <div className="divide-y divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11]">
          {displayed.map((r) => {
            const meta = catalogByRole.get(r.role)?.meta;
            const isTarget = r.role === targetRole;
            return (
              <div
                key={r.role}
                className={`p-6 transition-colors sm:p-7 ${isTarget ? 'bg-black/[0.025] dark:bg-white/[0.03]' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs tabular-nums text-[#585A60] dark:text-[#92959C]">
                      #{String(r.rank).padStart(2, '0')} · {meta?.track ?? 'Career Profile'} · Coverage {r.coverage.toFixed(1)}% · Cosine {r.cosine.toFixed(1)}%
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold">{r.role}</h3>
                    <p className="mt-1 max-w-2xl text-sm text-[#585A60] dark:text-[#92959C]">{r.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-mono text-3xl font-semibold tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                      {r.score.toFixed(1)}%
                    </span>
                    <button
                      onClick={() => onSelectTargetRole(r.role)}
                      className={`whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isTarget
                          ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                          : 'border border-black/15 hover:border-[#D93800] hover:text-[#D93800] dark:border-white/20 dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]'
                      }`}
                    >
                      {isTarget ? 'Active target' : 'Set as target'}
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#585A60] dark:text-[#92959C]">
                  {r.explanation}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-black/10 pt-4 text-xs dark:border-white/10 md:grid-cols-3">
                  <div>
                    <p className="font-mono text-emerald-700 dark:text-emerald-400">Matched skills</p>
                    <p className="mt-1 text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {[...r.matched_core, ...r.matched_optional].join(', ') || 'None yet'}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-amber-600 dark:text-amber-400">Listed without proof</p>
                    <p className="mt-1 text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {r.partial_skills.join(', ') || 'None'}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[#D93800] dark:text-[#FF4F17]">Missing core skills</p>
                    <p className="mt-1 text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {r.missing_core.join(', ') || 'None'}
                    </p>
                  </div>
                </div>

                {meta && (
                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-black/10 pt-4 text-xs dark:border-white/10 md:grid-cols-2">
                    <div>
                      <p className="font-semibold">Suggested projects</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#585A60] dark:text-[#92959C]">
                        {meta.suggested_projects.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold">Curated resources</p>
                      <ul className="mt-1.5 space-y-1.5">
                        {meta.learning_resources.map((res) => (
                          <li key={res.url}>
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#D93800] hover:underline dark:text-[#FF4F17]"
                            >
                              {res.title}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
