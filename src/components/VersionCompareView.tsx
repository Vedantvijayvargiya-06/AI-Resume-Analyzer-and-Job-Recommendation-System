import { useState } from 'react';
import { UploadCloud, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { compareResumesFilesApi, compareResumesTextApi } from '../lib/api';
import { SpotlightCard } from './ui/MotionPrimitives';
import type { VersionComparisonResult } from '../types';

export function VersionCompareView() {
  const [mode, setMode] = useState<'files' | 'text'>('files');
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<VersionComparisonResult | null>(null);

  const handleCompare = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === 'files') {
        if (!fileA || !fileB) throw new Error('Please select both Version A and Version B files.');
        setDiff(await compareResumesFilesApi(fileA, fileB));
      } else {
        setDiff(
          await compareResumesTextApi({
            textA,
            textB,
            nameA: 'resume_v1.txt',
            nameB: 'resume_v2.txt',
          })
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Resume Version Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Compare two drafts to inspect added skills, removed content, section improvements, and shifts in role compatibility.
        </p>
      </div>

      <SpotlightCard className="p-6">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-white/[0.06]">
          <button
            onClick={() => setMode('files')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'files'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0E0F11] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Upload PDF / DOCX pair
          </button>
          <button
            onClick={() => setMode('text')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'text'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0E0F11] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Paste two versions
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {mode === 'files' ? (
            <>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-none border border-dashed border-slate-300 p-6 text-center hover:border-[#D93800] dark:border-white/15 dark:hover:border-[#FF4F17]">
                <UploadCloud className="h-6 w-6 text-[#D93800] dark:text-[#FF4F17]" />
                <span className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {fileA ? fileA.name : 'Select Version A (Original)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  onChange={(e) => {
                    setFileA(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-none border border-dashed border-slate-300 p-6 text-center hover:border-[#D93800] dark:hover:border-[#FF4F17] dark:border-white/15">
                <UploadCloud className="h-6 w-6 text-[#D93800] dark:text-[#FF4F17]" />
                <span className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {fileB ? fileB.name : 'Select Version B (Updated)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx"
                  className="hidden"
                  onChange={(e) => {
                    setFileB(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
              </label>
            </>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Version A (Original)</label>
                <textarea
                  rows={6}
                  value={textA}
                  onChange={(e) => setTextA(e.target.value)}
                  placeholder="Paste original resume text..."
                  className="mt-1.5 w-full rounded-none border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-white/10 dark:bg-[#070708] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Version B (Updated)</label>
                <textarea
                  rows={6}
                  value={textB}
                  onChange={(e) => setTextB(e.target.value)}
                  placeholder="Paste updated resume text..."
                  className="mt-1.5 w-full rounded-none border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-white/10 dark:bg-[#070708] dark:text-slate-100"
                />
              </div>
            </>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-red-500">{error}</p>}
        <div className="mt-5 flex justify-end">
          <button
            disabled={loading}
            onClick={handleCompare}
            className="rounded-none bg-[#D93800] dark:bg-[#FF4F17] dark:text-[#070708] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C0C0D] dark:hover:bg-[#F4F2EC] disabled:opacity-50"
          >
            {loading ? 'Comparing...' : 'Compare Versions'}
          </button>
        </div>
      </SpotlightCard>

      {diff && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SpotlightCard className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Quality Score Change</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {diff.quality_a} → {diff.quality_b}{' '}
                <span className={diff.quality_delta >= 0 ? 'text-emerald-500 text-base' : 'text-red-500 text-base'}>
                  ({diff.quality_delta >= 0 ? '+' : ''}
                  {diff.quality_delta})
                </span>
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Skills Delta</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                <span className="text-emerald-500">+{diff.added_skills.length}</span> /{' '}
                <span className="text-red-500">-{diff.removed_skills.length}</span>
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Word Count</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {diff.words_a} → {diff.words_b}
              </div>
            </SpotlightCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SpotlightCard className="p-6 text-xs space-y-4">
              <div>
                <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Added skills ({diff.added_skills.length})
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  {diff.added_skills.join(', ') || 'None'}
                </p>
              </div>
              <div>
                <div className="font-semibold text-red-600 dark:text-red-400">
                  Removed skills ({diff.removed_skills.length})
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  {diff.removed_skills.join(', ') || 'None'}
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Section changes</div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  Added: {diff.added_sections.join(', ') || 'None'} · Removed:{' '}
                  {diff.removed_sections.join(', ') || 'None'}
                </p>
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-6">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Biggest role compatibility shifts
              </h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-white/[0.07]">
                {diff.role_deltas.slice(0, 8).map((rd) => (
                  <div key={rd.role} className="flex items-center justify-between py-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{rd.role}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <span className="text-slate-500">
                        {rd.score_a.toFixed(1)}% → {rd.score_b.toFixed(1)}%
                      </span>
                      {rd.delta > 0 ? (
                        <span className="inline-flex items-center text-emerald-500">
                          <ArrowUpRight className="h-3.5 w-3.5" />+{rd.delta.toFixed(1)}
                        </span>
                      ) : rd.delta < 0 ? (
                        <span className="inline-flex items-center text-red-500">
                          <ArrowDownRight className="h-3.5 w-3.5" />
                          {rd.delta.toFixed(1)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-400">
                          <Minus className="h-3.5 w-3.5" />0
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </div>
      )}
    </div>
  );
}
