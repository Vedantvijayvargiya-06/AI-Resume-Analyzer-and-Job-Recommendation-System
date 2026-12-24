import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { fetchIntelligenceMeta } from '../lib/api';
import { SpotlightCard } from './ui/MotionPrimitives';
import type { IntelligenceMetaResponse } from '../types';

export function CareerExplorerView({ dark, targetRole }: { dark: boolean; targetRole: string }) {
  const [data, setData] = useState<IntelligenceMetaResponse['explorer'] | null>(null);
  const [trackFilter, setTrackFilter] = useState('All');

  useEffect(() => {
    let active = true;
    fetchIntelligenceMeta(targetRole)
      .then((res) => {
        if (active) setData(res.explorer);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const tracks = ['All', 'Software Engineering', 'Data & Analytics', 'AI & ML', 'Cloud & Security'];
  const benchmarks = (data?.benchmarks ?? []).filter((b) => trackFilter === 'All' || b.track === trackFilter);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Salary &amp; Skill Demand Explorer
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Skill frequency is computed directly from our 15 structured role profiles. Salary bands are illustrative estimates only.
        </p>
      </div>

      {/* Skill Demand Chart */}
      <SpotlightCard className="p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Most requested skills across our 15 role definitions
        </h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.skillDemand ?? []} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid stroke={dark ? 'rgba(244,242,236,0.12)' : '#E2E8F0'} horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: dark ? '#94A3B8' : '#475569', fontSize: 12 }} />
              <YAxis dataKey="skill" type="category" width={120} tick={{ fill: dark ? '#CBD5E1' : '#334155', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: dark ? '#0A0B0D' : '#FFFFFF',
                  borderColor: dark ? '#334155' : '#CBD5E1',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="roleCount" name="Total roles mentioning" fill={dark ? '#FF4F17' : '#D93800'} barSize={10} radius={[0, 3, 3, 0]} />
              <Bar dataKey="coreCount" name="Required (core) count" fill={dark ? '#F4F2EC' : '#0C0C0D'} barSize={10} radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SpotlightCard>

      {/* Benchmarks Table */}
      <SpotlightCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Career progression &amp; estimated benchmarks (illustrative USD)
          </h2>
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.06]">
            {tracks.map((t) => (
              <button
                key={t}
                onClick={() => setTrackFilter(t)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                  trackFilter === t
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0E0F11] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-400">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Role</th>
                <th className="py-2.5 pr-4 font-medium">Entry</th>
                <th className="py-2.5 pr-4 font-medium">Mid-Level</th>
                <th className="py-2.5 pr-4 font-medium">Senior</th>
                <th className="py-2.5 font-medium">Progression Path</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {benchmarks.map((b) => (
                <tr key={b.role}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">{b.role}</td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {b.entry_range_usd}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                    {b.mid_range_usd}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {b.senior_range_usd}
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{b.progression}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data?.sourceNote && (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{data.sourceNote}</p>
        )}
      </SpotlightCard>
    </div>
  );
}
