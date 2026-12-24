import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { simulateAtsApi } from '../lib/api';
import { SectionHeading } from './ui/MotionPrimitives';
import type { AnalysisResult, RadarAxis } from '../types';

interface CareerRadarViewProps {
  result: AnalysisResult | null;
  targetRole: string;
  dark: boolean;
  onOpenAnalyzer: () => void;
}

export function CareerRadarView({
  result,
  targetRole,
  dark,
  onOpenAnalyzer,
}: CareerRadarViewProps) {
  const [axes, setAxes] = useState<RadarAxis[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hoveredSkill, setHoveredSkill] = useState<{ skill: string; category: string; count: number } | null>(null);
  const [focusCategory, setFocusCategory] = useState<string>('All');

  useEffect(() => {
    if (!result) return;
    let active = true;
    setError(null);
    simulateAtsApi(result, targetRole)
      .then((res) => {
        if (!active) return;
        setAxes(res.radar.axes);
        setDisclaimer(res.radar.disclaimer);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load readiness radar data.');
      });
    return () => {
      active = false;
    };
  }, [result, targetRole]);

  const constellation = useMemo(() => {
    if (!result) return { hubs: [], nodes: [] };
    const entries = Object.entries(result.by_category);
    const cx = 360;
    const cy = 200;
    const hubRadius = 115;

    const hubs = entries.map(([category, skills], idx) => {
      const angle = (idx / Math.max(1, entries.length)) * Math.PI * 2 - Math.PI / 2;
      const hx = cx + Math.cos(angle) * hubRadius;
      const hy = cy + Math.sin(angle) * (hubRadius * 0.78);
      return { category, skills, hx, hy, angle };
    });

    const nodes: Array<{
      id: string;
      skill: string;
      category: string;
      x: number;
      y: number;
      hx: number;
      hy: number;
      count: number;
      isWeak: boolean;
    }> = [];
    const weakSet = new Set(result.weak);

    hubs.forEach((h) => {
      const spread = Math.min(1.1, 0.35 + h.skills.length * 0.14);
      h.skills.slice(0, 5).forEach((skill, sIdx) => {
        const subAngle =
          h.angle +
          (sIdx - (Math.min(h.skills.length, 5) - 1) / 2) *
            (spread / Math.max(1, Math.min(h.skills.length, 5) - 1));
        const dist = 54 + (sIdx % 2) * 18;
        nodes.push({
          id: `${h.category}-${skill}`,
          skill,
          category: h.category,
          x: Math.max(38, Math.min(682, h.hx + Math.cos(subAngle) * dist)),
          y: Math.max(26, Math.min(374, h.hy + Math.sin(subAngle) * dist)),
          hx: h.hx,
          hy: h.hy,
          count: result.found[skill] ?? 1,
          isWeak: weakSet.has(skill),
        });
      });
    });

    return { hubs, nodes };
  }, [result]);

  if (!result) {
    return (
      <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
        <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Career Radar</p>
        <h1 className="mt-2 font-display text-2xl font-semibold">
          Upload a resume to unlock your Radar &amp; Skill Constellation
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
          Visualize 7 transparent readiness axes and an interactive cluster map of every detected skill in your profile.
        </p>
        <button
          onClick={onOpenAnalyzer}
          className="mt-6 bg-[#D93800] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
        >
          Go to Resume Analyzer
        </button>
      </div>
    );
  }

  const accentHex = dark ? '#FF4F17' : '#D93800';
  const inkHex = dark ? '#F4F2EC' : '#0C0C0D';

  return (
    <div className="space-y-10">
      <SectionHeading
        index={`Overview · ${result.filename}`}
        title="Career Readiness Radar & Skill Constellation"
        subtitle={`Computed live targeting ${targetRole}. Heuristic estimates for learning guidance only.`}
      />

      {error && (
        <div className="border border-red-500/40 bg-red-500/[0.06] px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
        <div className="border-b border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-6 lg:border-b-0 lg:border-r">
          <h2 className="font-display text-base font-semibold">7-Axis Readiness Radar</h2>
          <div className="mt-3 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={axes}>
                <PolarGrid stroke={dark ? 'rgba(244,242,236,0.12)' : 'rgba(12,12,13,0.12)'} />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: dark ? '#C5C7CD' : '#383A40', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: dark ? '#767980' : '#585A60', fontSize: 10 }}
                />
                <Radar
                  name="Readiness"
                  dataKey="score"
                  stroke={accentHex}
                  fill={accentHex}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: dark ? '#0A0B0D' : '#FFFFFF',
                    borderColor: dark ? 'rgba(244,242,236,0.2)' : 'rgba(12,12,13,0.2)',
                    borderRadius: 0,
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-[#585A60] dark:text-[#92959C]">{disclaimer}</p>
        </div>

        <div className="bg-[#FAF9F6] p-6 dark:bg-[#0B0C0E] lg:col-span-6">
          <h2 className="font-display text-base font-semibold">Axis-by-axis breakdown</h2>
          <div className="mt-5 space-y-4">
            {axes.map((item) => (
              <div key={item.axis}>
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[#0C0C0D] dark:text-[#F4F2EC]">{item.axis}</span>
                  <span className="font-mono tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                    {item.score}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full bg-[#D93800] transition-all duration-500 dark:bg-[#FF4F17]"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#585A60] dark:text-[#92959C]">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Skill Constellation */}
      <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Interactive Skill Constellation</h2>
            <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">
              Solid ink nodes are backed by projects or experience; signal orange nodes need project proof. Filter a domain or click any hub node to focus.
            </p>
          </div>
          <div className="min-h-[20px] font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
            {hoveredSkill
              ? `${hoveredSkill.skill} · ${hoveredSkill.category} · ${hoveredSkill.count}× mention`
              : focusCategory === 'All'
                ? `${constellation.nodes.length} mapped nodes`
                : `${constellation.nodes.filter((n) => n.category === focusCategory).length} nodes in ${focusCategory}`}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {['All', ...constellation.hubs.map((h) => h.category)].map((cat) => {
            const active = focusCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setFocusCategory(cat)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? 'border-[#D93800] bg-[#D93800] text-white dark:border-[#FF4F17] dark:bg-[#FF4F17] dark:text-[#070708]'
                    : 'border-black/15 text-[#585A60] hover:border-black/35 hover:text-[#0C0C0D] dark:border-white/15 dark:text-[#92959C] dark:hover:border-white/35 dark:hover:text-[#F4F2EC]'
                }`}
              >
                {cat === 'All' ? 'All Domains' : cat}
              </button>
            );
          })}
        </div>

        <div className="mt-4 overflow-x-auto border border-black/10 bg-[#FAF9F6] dark:border-white/10 dark:bg-[#070708]">
          <svg viewBox="0 0 720 400" className="h-[360px] w-full min-w-[600px]">
            {constellation.hubs.map((h) => {
              const isFocused = focusCategory === 'All' || focusCategory === h.category;
              return (
                <line
                  key={`cl-${h.category}`}
                  x1={360}
                  y1={200}
                  x2={h.hx}
                  y2={h.hy}
                  stroke={
                    isFocused && focusCategory !== 'All'
                      ? accentHex
                      : dark
                        ? 'rgba(244,242,236,0.16)'
                        : 'rgba(12,12,13,0.18)'
                  }
                  strokeWidth={isFocused && focusCategory !== 'All' ? 1.5 : 1}
                  strokeDasharray="3 4"
                  opacity={isFocused ? 1 : 0.14}
                  className="transition-opacity duration-300"
                />
              );
            })}
            {constellation.nodes.map((n) => {
              const isFocused = focusCategory === 'All' || focusCategory === n.category;
              return (
                <line
                  key={`nl-${n.id}`}
                  x1={n.hx}
                  y1={n.hy}
                  x2={n.x}
                  y2={n.y}
                  stroke={n.isWeak ? 'rgba(255,79,23,0.45)' : dark ? 'rgba(244,242,236,0.22)' : 'rgba(12,12,13,0.22)'}
                  strokeWidth="1"
                  opacity={isFocused ? 1 : 0.1}
                  className="transition-opacity duration-300"
                />
              );
            })}
            <rect x={334} y={182} width={52} height={36} fill={dark ? '#0E0F11' : '#FFFFFF'} stroke={accentHex} strokeWidth="1.5" />
            <text x={360} y={204} textAnchor="middle" fill={inkHex} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">
              USER
            </text>
            {constellation.hubs.map((h) => {
              const isFocused = focusCategory === 'All' || focusCategory === h.category;
              const isSelected = focusCategory === h.category;
              return (
                <g
                  key={`hub-${h.category}`}
                  onClick={() => setFocusCategory(isSelected ? 'All' : h.category)}
                  opacity={isFocused ? 1 : 0.18}
                  className="cursor-pointer transition-opacity duration-300"
                >
                  <circle
                    cx={h.hx}
                    cy={h.hy}
                    r={isSelected ? 6.5 : 4.5}
                    fill={isSelected ? accentHex : inkHex}
                  />
                  <text
                    x={h.hx}
                    y={h.hy - 10}
                    textAnchor="middle"
                    fill={isSelected ? accentHex : dark ? '#92959C' : '#585A60'}
                    fontSize="9"
                    fontWeight={isSelected ? '700' : '400'}
                    fontFamily="JetBrains Mono"
                  >
                    {h.category.split(' ')[0]}
                  </text>
                </g>
              );
            })}
            {constellation.nodes.map((n) => {
              const isFocused = focusCategory === 'All' || focusCategory === n.category;
              return (
                <g
                  key={n.id}
                  onMouseEnter={() => setHoveredSkill({ skill: n.skill, category: n.category, count: n.count })}
                  onMouseLeave={() => setHoveredSkill(null)}
                  onClick={() => setFocusCategory(focusCategory === n.category ? 'All' : n.category)}
                  opacity={isFocused ? 1 : 0.12}
                  className="cursor-pointer transition-opacity duration-300"
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={hoveredSkill?.skill === n.skill ? 8 : 5}
                    fill={n.isWeak ? accentHex : inkHex}
                    stroke={dark ? '#070708' : '#FAF9F6'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={n.x}
                    y={n.y + 15}
                    textAnchor="middle"
                    fill={dark ? '#C5C7CD' : '#383A40'}
                    fontSize="9"
                  >
                    {n.skill.length > 13 ? n.skill.slice(0, 12) + '…' : n.skill}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
