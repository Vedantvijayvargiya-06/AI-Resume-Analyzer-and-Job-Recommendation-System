import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { motion } from 'framer-motion';
import { Check, RotateCcw } from 'lucide-react';
import { SectionHeading } from './ui/MotionPrimitives';
import type { AnalysisResult, TargetAnalysis } from '../types';

interface SkillGapViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  dark: boolean;
  onOpenAnalyzer: () => void;
  onOpenRoadmap: () => void;
}

type StatusFilter = 'all' | 'strong' | 'partial' | 'missing_core' | 'missing_optional';

export function SkillGapView({
  result,
  target,
  dark,
  onOpenAnalyzer,
  onOpenRoadmap,
}: SkillGapViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [simulated, setSimulated] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSimulated({});
  }, [result?.filename, target?.role]);

  const sim = useMemo(() => {
    if (!target) {
      return {
        addedCount: 0,
        newCoverage: 0,
        newScore: 0,
        deltaScore: 0,
        deltaCoverage: 0,
      };
    }
    const coreTotal = target.matched_core.length + target.missing_core.length;
    const optTotal = target.matched_optional.length + target.missing_optional.length;
    const totalWeight = coreTotal * 2 + optTotal;
    const baseWeight = target.matched_core.length * 2 + target.matched_optional.length;

    let bonusWeight = 0;
    let addedCount = 0;
    for (const skill of target.missing_core) {
      if (simulated[skill]) {
        bonusWeight += 2;
        addedCount += 1;
      }
    }
    for (const skill of target.missing_optional) {
      if (simulated[skill]) {
        bonusWeight += 1;
        addedCount += 1;
      }
    }

    const newCoverage = totalWeight > 0 ? Math.min(100, ((baseWeight + bonusWeight) / totalWeight) * 100) : target.coverage;
    const newScore = Math.min(100, Math.round((newCoverage * 0.6 + target.cosine * 0.4) * 10) / 10);
    return {
      addedCount,
      newCoverage,
      newScore,
      deltaCoverage: newCoverage - target.coverage,
      deltaScore: newScore - target.score,
    };
  }, [target, simulated]);

  if (!result || !target) {
    return (
      <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Skill Gaps</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          Upload a resume to analyze skill gaps
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
          Inspect which target role skills are backed by projects, listed without evidence, or missing — and simulate learning them live.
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

  const weakSet = new Set(target.weak);
  const coreMatchedSet = new Set(target.matched_core);

  const toggleSim = (skill: string) => {
    setSimulated((prev) => ({ ...prev, [skill]: !prev[skill] }));
  };

  const rows: Array<{
    skill: string;
    tier: 'Core' | 'Nice to have';
    status: Exclude<StatusFilter, 'all'>;
    label: string;
    note: string;
  }> = [
    ...target.matched.map((skill) => {
      const isPartial = weakSet.has(skill);
      return {
        skill,
        tier: coreMatchedSet.has(skill) ? ('Core' as const) : ('Nice to have' as const),
        status: isPartial ? ('partial' as const) : ('strong' as const),
        label: isPartial ? 'Needs evidence' : 'Backed',
        note: isPartial
          ? 'Listed in skills/summary, not mentioned in Experience or Projects.'
          : `Detected ${result.found[skill] ?? 1}× with supporting context.`,
      };
    }),
    ...target.missing_core.map((skill) => ({
      skill,
      tier: 'Core' as const,
      status: 'missing_core' as const,
      label: 'Missing core',
      note: 'High-priority gap (2× coverage weight). Toggle in sandbox above to preview impact.',
    })),
    ...target.missing_optional.map((skill) => ({
      skill,
      tier: 'Nice to have' as const,
      status: 'missing_optional' as const,
      label: 'Missing optional',
      note: 'Differentiator skill (1× coverage weight).',
    })),
  ];

  const filteredRows = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const strongCount = rows.filter((r) => r.status === 'strong').length;
  const partialCount = rows.filter((r) => r.status === 'partial').length;

  const chartData = [
    { group: 'Backed', count: strongCount, color: dark ? '#F4F2EC' : '#0C0C0D' },
    { group: 'Needs Evidence', count: partialCount, color: '#F59E0B' },
    { group: 'Missing Core', count: Math.max(0, target.missing_core.length - target.missing_core.filter((s) => simulated[s]).length), color: dark ? '#FF4F17' : '#D93800' },
    { group: 'Simulated', count: sim.addedCount, color: '#10B981' },
  ];

  const allMissing = [
    ...target.missing_core.map((s) => ({ skill: s, weight: 2 as const })),
    ...target.missing_optional.map((s) => ({ skill: s, weight: 1 as const })),
  ];

  return (
    <div className="space-y-10">
      <SectionHeading
        index="Growth & Export"
        title={`Skill Gap Analysis — ${target.role}`}
        subtitle="Audit evidenced skills and test hypothetical learning paths in the live What-If Simulator below."
        action={
          <button
            onClick={onOpenRoadmap}
            className="whitespace-nowrap bg-[#D93800] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
          >
            View Learning Roadmap
          </button>
        }
      />

      {/* Interactive What-If Skill Simulator */}
      {allMissing.length > 0 && (
        <div className="border border-black/10 bg-[#0A0B0D] text-[#F4F2EC] dark:border-white/15">
          <div className="grid gap-0 lg:grid-cols-12">
            <div className="border-b border-white/10 p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
              <p className="font-mono text-[11px] text-[#FF4F17]">
                What-If Skill Simulator
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold">
                Preview your score before committing study weeks.
              </h2>
              <div className="mt-6 flex items-end gap-6">
                <div>
                  <p className="font-mono text-[10px] text-[#92959C]">Simulated fit</p>
                  <p className="font-mono text-4xl font-semibold tabular-nums text-[#F4F2EC]">
                    {sim.newScore.toFixed(1)}%
                  </p>
                </div>
                {sim.deltaScore > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="pb-1 font-mono text-sm font-semibold tabular-nums text-emerald-400"
                  >
                    +{sim.deltaScore.toFixed(1)}% est.
                  </motion.div>
                )}
              </div>
              <div className="mt-4 h-1.5 w-full bg-white/10">
                <motion.div
                  className="h-full bg-[#FF4F17]"
                  animate={{ width: `${Math.min(100, sim.newScore)}%` }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <p className="mt-3 font-mono text-[11px] text-[#92959C]">
                Weighted coverage: {target.coverage.toFixed(1)}% → {sim.newCoverage.toFixed(1)}% · TF-IDF cosine held constant ({target.cosine.toFixed(1)}%)
              </p>
              {sim.addedCount > 0 && (
                <button
                  onClick={() => setSimulated({})}
                  className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-[#F4F2EC]/80 hover:text-[#FF4F17]"
                >
                  <RotateCcw className="h-3 w-3" /> Reset simulation ({sim.addedCount})
                </button>
              )}
            </div>

            <div className="p-6 sm:p-8 lg:col-span-7">
              <p className="font-mono text-[11px] text-[#92959C]">
                Toggle missing skills to simulate mastering them (core skills carry 2× weight)
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {allMissing.map(({ skill, weight }) => {
                  const active = Boolean(simulated[skill]);
                  return (
                    <button
                      key={skill}
                      onClick={() => toggleSim(skill)}
                      className={`inline-flex items-center gap-2 border px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#FF4F17] bg-[#FF4F17] text-[#070708]'
                          : 'border-white/15 bg-white/[0.03] text-[#F4F2EC] hover:border-white/40'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{skill}</span>
                      <span className={`font-mono text-[10px] ${active ? 'text-[#070708]/75' : 'text-[#92959C]'}`}>
                        {weight}×
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <h2 className="font-display text-base font-semibold">Coverage distribution (live with simulation)</h2>
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ left: 0, right: 16 }}>
              <CartesianGrid
                stroke={dark ? 'rgba(244,242,236,0.08)' : 'rgba(12,12,13,0.08)'}
                vertical={false}
                strokeDasharray="3 3"
              />
              <XAxis dataKey="group" tick={{ fill: dark ? '#92959C' : '#585A60', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: dark ? '#92959C' : '#585A60', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: dark ? '#0A0B0D' : '#FFFFFF',
                  borderColor: dark ? 'rgba(244,242,236,0.2)' : 'rgba(12,12,13,0.2)',
                  borderRadius: 0,
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Skills" barSize={46}>
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 px-6 py-4 dark:border-white/10">
          <h2 className="font-display text-base font-semibold">
            Skill status matrix ({filteredRows.length})
          </h2>
          <div className="flex flex-wrap border border-black/15 dark:border-white/15">
            {(
              [
                ['all', 'All'],
                ['strong', 'Backed'],
                ['partial', 'Needs evidence'],
                ['missing_core', 'Missing core'],
                ['missing_optional', 'Optional'],
              ] as Array<[StatusFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === id
                    ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                    : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 font-mono text-[11px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
              <tr>
                <th className="px-6 py-3 font-medium">Skill</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/10">
              {filteredRows.map((row) => {
                const isSim = Boolean(simulated[row.skill]);
                return (
                  <tr key={`${row.tier}-${row.skill}`} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="px-6 py-3 font-medium">{row.skill}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#585A60] dark:text-[#92959C]">
                      {row.tier}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-xs font-medium ${
                        isSim
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.status === 'strong'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.status === 'partial'
                              ? 'text-amber-600 dark:text-amber-400'
                              : row.status === 'missing_core'
                                ? 'text-[#D93800] dark:text-[#FF4F17]'
                                : 'text-[#585A60] dark:text-[#92959C]'
                      }`}
                    >
                      {isSim ? 'Simulated ✓' : row.label}
                    </td>
                    <td className="px-6 py-3 text-xs text-[#585A60] dark:text-[#92959C]">{row.note}</td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-[#585A60] dark:text-[#92959C]">
                    No skills match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
