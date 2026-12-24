import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Trash2, Upload } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import type {
  AnalysisResult,
  AppView,
  HistoryEntry,
  SampleResumeSummary,
  TargetAnalysis,
} from '../types';
import { AnimatedCounter, SectionHeading, SpotlightCard } from './ui/MotionPrimitives';

interface DashboardViewProps {
  result: AnalysisResult | null;
  target: TargetAnalysis | null;
  samples: SampleResumeSummary[];
  history: HistoryEntry[];
  dark: boolean;
  onClearHistory: () => void;
  onTrySample: (sampleId: string) => void;
  onNavigate: (view: AppView) => void;
  onSelectTargetRole: (role: string) => void;
}

export function DashboardView({
  result,
  target,
  samples,
  history,
  dark,
  onClearHistory,
  onTrySample,
  onNavigate,
  onSelectTargetRole,
}: DashboardViewProps) {
  if (!result) {
    return (
      <div className="space-y-12">
        <SectionHeading
          index="Overview"
          title="Career Intelligence Operating System"
          subtitle="Upload a PDF or DOCX resume to unlock real skill extraction, 15-role matching, readiness radar, ATS estimates, and tailored learning plans."
          action={
            <button
              onClick={() => onNavigate('analyzer')}
              className="inline-flex items-center gap-2 bg-[#D93800] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Resume</span>
            </button>
          }
        />

        {/* Asymmetric Empty State */}
        <div className="grid gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-white p-8 dark:bg-[#0E0F11] sm:p-12 lg:col-span-7 lg:border-r lg:border-black/10 dark:lg:border-white/10">
            <div>
              <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
                No resume loaded yet
              </p>
              <h3 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Start with your resume — or inspect a synthetic profile.
              </h3>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#585A60] dark:text-[#92959C]">
                Nothing here is fabricated. Every metric, role score, gap priority, and constellation node appears only after we parse a real document in memory.
              </p>
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('analyzer')}
                className="inline-flex items-center gap-2.5 bg-[#0C0C0D] px-6 py-3 text-xs font-semibold text-[#F4F2EC] transition-colors hover:bg-[#D93800] dark:bg-[#F4F2EC] dark:text-[#070708] dark:hover:bg-[#FF4F17]"
              >
                <span>Open Resume Analyzer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onNavigate('paths')}
                className="border border-black/15 px-5 py-3 text-xs font-semibold transition-colors hover:border-[#0C0C0D] dark:border-white/20 dark:hover:border-[#F4F2EC]"
              >
                Explore Career Paths
              </button>
            </div>
          </div>

          <div className="bg-[#FAF9F6] dark:bg-[#0B0C0E] lg:col-span-5">
            <p className="border-b border-black/10 px-6 py-4 font-mono text-[11px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
              Instant synthetic samples (zero upload required)
            </p>
            <div className="divide-y divide-black/10 dark:divide-white/10">
              {samples.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => onTrySample(s.id)}
                  className="group flex w-full items-center justify-between px-6 py-5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <div>
                    <p className="font-mono text-[11px] tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                      0{i + 1} · {s.targetRole}
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {s.label}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#585A60] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D93800] dark:text-[#92959C] dark:group-hover:text-[#FF4F17]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalSkills = Object.keys(result.found).length;
  const topRoles = result.ranking.slice(0, 5);
  const categoryData = Object.entries(result.by_category)
    .map(([name, items]) => ({ name, count: items.length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const scoreValue = target?.score ?? result.ranking[0]?.score ?? 0;
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, scoreValue)) / 100);

  return (
    <div className="space-y-10">
      <SectionHeading
        index={`Active session · ${result.filename}`}
        title={target ? `${target.role} Command Deck` : 'Career Command Deck'}
        subtitle="Real-time deterministic diagnostics computed from your parsed resume text. Match scores are automated estimates for learning guidance."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('report')}
              className="border border-black/15 px-4 py-2 text-xs font-semibold transition-colors hover:border-[#0C0C0D] dark:border-white/20 dark:hover:border-[#F4F2EC]"
            >
              Export PDF
            </button>
            <button
              onClick={() => onNavigate('copilot')}
              className="bg-[#D93800] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              Ask Copilot
            </button>
          </div>
        }
      />

      {/* Asymmetric Hero Telemetry Grid */}
      <div className="grid gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
        {/* Dominant Score Ring Block */}
        <SpotlightCard className="flex flex-col justify-between border-0 border-b border-black/10 p-8 dark:border-white/10 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between text-xs text-[#585A60] dark:text-[#92959C]">
            <span className="font-mono">Target Role Alignment</span>
            <span className="font-mono">{target?.label ?? 'Estimate'}</span>
          </div>
          <div className="my-8 flex items-center gap-8">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke={dark ? 'rgba(244,242,236,0.1)' : 'rgba(12,12,13,0.1)'}
                  strokeWidth="6"
                />
                <motion.circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke={dark ? '#FF4F17' : '#D93800'}
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <AnimatedCounter
                  value={scoreValue}
                  decimals={1}
                  suffix="%"
                  className="font-mono text-2xl font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]"
                />
                <span className="text-[10px] text-[#585A60] dark:text-[#92959C]">est. fit</span>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Coverage</p>
                <p className="font-mono text-lg font-medium tabular-nums">
                  {Math.round(target?.coverage ?? 0)}%
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">TF-IDF Cosine</p>
                <p className="font-mono text-lg font-medium tabular-nums">
                  {Math.round(target?.cosine ?? 0)}%
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#585A60] dark:text-[#92959C]">
            {target?.explanation}
          </p>
        </SpotlightCard>

        {/* Right Asymmetric Metric Matrix */}
        <div className="grid grid-cols-2 divide-x divide-y divide-black/10 bg-[#FAF9F6] dark:divide-white/10 dark:bg-[#0B0C0E] lg:col-span-7">
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Resume Quality</span>
            <div className="mt-6">
              <AnimatedCounter
                value={result.quality.overall_score}
                suffix="/100"
                className="font-display text-4xl font-semibold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-5xl"
              />
              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">
                {result.quality.detected_sections.length} standard sections detected
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Skills Detected</span>
            <div className="mt-6">
              <AnimatedCounter
                value={totalSkills}
                className="font-display text-4xl font-semibold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-5xl"
              />
              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">
                {result.technical_skills.length} technical · {result.soft_skills.length} soft
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Core Gaps</span>
            <div className="mt-6">
              <AnimatedCounter
                value={target?.missing_core.length ?? 0}
                className="font-display text-4xl font-semibold tracking-tight text-[#D93800] dark:text-[#FF4F17] sm:text-5xl"
              />
              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">
                {target?.total_roadmap_hours ?? 0}h estimated roadmap
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Evidence Ratio</span>
            <div className="mt-6">
              <AnimatedCounter
                value={Math.round(target?.evidence_ratio ?? 0)}
                suffix="%"
                className="font-display text-4xl font-semibold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-5xl"
              />
              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">
                {result.weak.length} listed without project proof
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Role Ranking Ledger & Category Distribution */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-4 dark:border-white/10">
            <h3 className="font-display text-base font-semibold">Top 5 Recommended Roles</h3>
            <button
              onClick={() => onNavigate('roles')}
              className="link-underline text-xs font-medium text-[#D93800] dark:text-[#FF4F17]"
            >
              Inspect all 15
            </button>
          </div>
          <div className="divide-y divide-black/10 dark:divide-white/10">
            {topRoles.map((role, idx) => {
              const isSelected = role.role === target?.role;
              return (
                <button
                  key={role.role}
                  onClick={() => onSelectTargetRole(role.role)}
                  className={`group flex w-full items-center gap-5 px-6 py-4 text-left transition-colors ${
                    isSelected
                      ? 'bg-black/[0.03] dark:bg-white/[0.04]'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.025]'
                  }`}
                >
                  <span className="font-mono text-xs tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="truncate font-display text-sm font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
                        {role.role}
                      </p>
                      <span className="font-mono text-xs font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">
                        {role.score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full bg-black/10 dark:bg-white/10">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: role.score / 100 }}
                        transition={{ duration: 0.6, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: 'left' }}
                        className={`h-full ${
                          idx === 0
                            ? 'bg-[#D93800] dark:bg-[#FF4F17]'
                            : 'bg-[#0C0C0D] dark:bg-[#F4F2EC]'
                        }`}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-4 dark:border-white/10">
            <h3 className="font-display text-base font-semibold">Strongest Skill Domains</h3>
            <button
              onClick={() => onNavigate('radar')}
              className="link-underline text-xs font-medium text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]"
            >
              Open Radar
            </button>
          </div>
          <div className="h-[270px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 4 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fontSize: 11, fill: dark ? '#92959C' : '#585A60' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                  contentStyle={{
                    backgroundColor: dark ? '#0A0B0D' : '#FFFFFF',
                    borderColor: dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)',
                    borderRadius: 0,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" barSize={14}>
                  {categoryData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={i === 0 ? (dark ? '#FF4F17' : '#D93800') : dark ? '#F4F2EC' : '#0C0C0D'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Action Strip & History */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="grid grid-cols-1 divide-y divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
          {[
            { label: 'Run ATS Simulation', desc: 'Check formatting, verbs & metrics', view: 'ats' as AppView },
            { label: 'Explore Skill Gaps', desc: `${target?.missing_core.length ?? 0} core priorities flagged`, view: 'skill-gap' as AppView },
            { label: 'Build Action Roadmap', desc: 'Track weekly learning milestones', view: 'roadmap' as AppView },
          ].map((a) => (
            <button
              key={a.view}
              onClick={() => onNavigate(a.view)}
              className="group flex flex-col justify-between p-6 text-left transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
            >
              <ArrowUpRight className="h-4 w-4 text-[#D93800] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-[#FF4F17]" />
              <div className="mt-8">
                <p className="font-display text-sm font-semibold">{a.label}</p>
                <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">{a.desc}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-4 dark:border-white/10">
            <h3 className="font-display text-sm font-semibold">Recent Analyses</h3>
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 text-xs text-[#585A60] hover:text-[#D93800] dark:text-[#92959C] dark:hover:text-[#FF4F17]"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="px-6 py-6 text-xs text-[#585A60] dark:text-[#92959C]">
              Session analyses will appear here locally in your browser.
            </p>
          ) : (
            <div className="divide-y divide-black/10 dark:divide-white/10">
              {history.slice(0, 4).map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-4 px-6 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {h.filename}
                    </p>
                    <p className="truncate text-[#585A60] dark:text-[#92959C]">
                      {h.topRole} · {h.skillCount} skills
                    </p>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                    {h.topScore.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
