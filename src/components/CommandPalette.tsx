import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Search, Sun, Moon, Target, FileText } from 'lucide-react';
import type { AppView, SampleResumeSummary } from '../types';

interface CommandItem {
  id: string;
  group: 'Navigation' | 'Target Role' | 'Samples' | 'Actions';
  label: string;
  hint: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  roles: string[];
  samples: SampleResumeSummary[];
  dark: boolean;
  onNavigate: (view: AppView) => void;
  onSelectTargetRole: (role: string) => void;
  onTrySample: (sampleId: string) => void;
  onToggleTheme: () => void;
}

const VIEW_LIST: Array<{ id: AppView; label: string; hint: string }> = [
  { id: 'landing', label: 'Landing Page', hint: 'Editorial showcase & live preview' },
  { id: 'dashboard', label: 'Dashboard', hint: 'Command deck & telemetry' },
  { id: 'analyzer', label: 'Resume Analyzer', hint: 'Upload PDF / DOCX or paste text' },
  { id: 'ats', label: 'ATS Simulator', hint: 'Heuristic compatibility audit' },
  { id: 'radar', label: 'Career Radar', hint: '7-axis radar & skill constellation' },
  { id: 'roles', label: 'Job Matches', hint: '15-role TF-IDF & coverage ranking' },
  { id: 'paths', label: 'Career Paths', hint: 'Multi-hop route finder & graph' },
  { id: 'jd-matcher', label: 'JD Matcher', hint: 'Compare against a job description' },
  { id: 'skill-gap', label: 'Skill Gaps', hint: 'What-if simulator & status matrix' },
  { id: 'roadmap', label: 'Learning Hub', hint: 'Weekly study milestones' },
  { id: 'projects', label: 'Project Engine', hint: 'Tailored portfolio builds' },
  { id: 'explorer', label: 'Career Explorer', hint: 'Skill demand & illustrative bands' },
  { id: 'copilot', label: 'AI Copilot', hint: 'Context-aware career assistant' },
  { id: 'interview', label: 'Interview Studio', hint: 'Technical & behavioral practice' },
  { id: 'builder', label: 'Resume Builder', hint: 'Live PDF editor & keyword meter' },
  { id: 'compare', label: 'Version Compare', hint: 'Diff two resume versions' },
  { id: 'tracker', label: 'Applications', hint: 'Job application pipeline' },
  { id: 'assistant', label: 'Writing Review', hint: 'Bullet rewrites & action verbs' },
  { id: 'report', label: 'Reports', hint: 'Export PDF & TXT summaries' },
];

export function CommandPalette({
  open,
  onClose,
  roles,
  samples,
  dark,
  onNavigate,
  onSelectTargetRole,
  onTrySample,
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = VIEW_LIST.map((v) => ({
      id: `nav-${v.id}`,
      group: 'Navigation',
      label: v.label,
      hint: v.hint,
      run: () => {
        onNavigate(v.id);
        onClose();
      },
    }));

    const roleItems: CommandItem[] = roles.map((r) => ({
      id: `role-${r}`,
      group: 'Target Role',
      label: `Target: ${r}`,
      hint: 'Update active role across all views',
      run: () => {
        onSelectTargetRole(r);
        onClose();
      },
    }));

    const sampleItems: CommandItem[] = samples.map((s) => ({
      id: `sample-${s.id}`,
      group: 'Samples',
      label: `Load Sample: ${s.label}`,
      hint: s.targetRole,
      run: () => {
        onTrySample(s.id);
        onClose();
      },
    }));

    const actionItems: CommandItem[] = [
      {
        id: 'act-theme',
        group: 'Actions',
        label: dark ? 'Switch to Gallery Alabaster (Light)' : 'Switch to Optical Obsidian (Dark)',
        hint: 'Toggle interface theme',
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
    ];

    const all = [...navItems, ...actionItems, ...sampleItems, ...roleItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.hint.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [query, roles, samples, dark, onNavigate, onSelectTargetRole, onTrySample, onToggleTheme, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, activeIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Command palette"
            className="relative z-10 w-full max-w-xl border border-black/15 bg-[#FAF9F6] shadow-2xl dark:border-white/20 dark:bg-[#0B0C0E]"
          >
            <div className="flex items-center gap-3 border-b border-black/10 px-4 py-3.5 dark:border-white/10">
              <Search className="h-4 w-4 shrink-0 text-[#D93800] dark:text-[#FF4F17]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a view, switch target role, load a sample..."
                className="flex-1 bg-transparent text-sm text-[#0C0C0D] placeholder:text-[#767980] focus:outline-none dark:text-[#F4F2EC]"
              />
              <kbd className="border border-black/15 px-1.5 py-0.5 font-mono text-[10px] text-[#585A60] dark:border-white/15 dark:text-[#92959C]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-black/5 dark:divide-white/5">
              {items.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-[#585A60] dark:text-[#92959C]">
                  No commands matched “{query}”.
                </p>
              ) : (
                items.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.run}
                      className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${
                        selected
                          ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                          : 'text-[#0C0C0D] dark:text-[#F4F2EC]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`shrink-0 ${selected ? 'text-[#FF4F17] dark:text-[#D93800]' : 'text-[#585A60] dark:text-[#92959C]'}`}>
                          {item.group === 'Target Role' ? (
                            <Target className="h-3.5 w-3.5" />
                          ) : item.group === 'Samples' ? (
                            <FileText className="h-3.5 w-3.5" />
                          ) : item.group === 'Actions' ? (
                            dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{item.label}</p>
                          <p
                            className={`truncate text-[11px] ${
                              selected ? 'opacity-75' : 'text-[#585A60] dark:text-[#92959C]'
                            }`}
                          >
                            {item.hint}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] ${
                          selected ? 'text-[#FF4F17] dark:text-[#D93800]' : 'text-[#585A60] dark:text-[#767980]'
                        }`}
                      >
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-black/10 px-4 py-2 font-mono text-[10px] text-[#585A60] dark:border-white/10 dark:text-[#767980]">
              <span>↑↓ navigate · ↵ select</span>
              <span>CareerLens Quick Switch</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
