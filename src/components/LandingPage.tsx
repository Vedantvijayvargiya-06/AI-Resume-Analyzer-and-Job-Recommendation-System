import { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Plus, Minus, Sun, Moon } from 'lucide-react';
import type { FullRoleCatalogItem, SampleResumeSummary } from '../types';
import {
  AmbientParticles,
  BrandMark,
  EditorialImage,
  MagneticButton,
  RevealSection,
} from './ui/MotionPrimitives';

import HERO_IMG from '../assets/images/hero_optical_lens_1798080623605.jpg';
import WORKSPACE_IMG from '../assets/images/editorial_workspace_1798080623760.jpg';
import TOPOLOGY_IMG from '../assets/images/signal_topology_1798080622984.jpg';
import FOLIO_IMG from '../assets/images/archive_folio_1798080623227.jpg';

interface LandingPageProps {
  roles: FullRoleCatalogItem[];
  samples: SampleResumeSummary[];
  skillCount: number;
  categoryCount: number;
  dark: boolean;
  onToggleTheme: () => void;
  onStartAnalyze: () => void;
  onTrySample: (sampleId: string) => void;
  onOpenDashboard: () => void;
  onOpenCopilot: () => void;
  onOpenPaths: () => void;
  onNavigate?: (view: string) => void;
}

const PREVIEW_TABS = ['Extraction', 'Match Formula', 'Gap View', 'Roadmap'] as const;
type PreviewTab = (typeof PREVIEW_TABS)[number];

const SYSTEM_INDEX = [
  { num: '01', name: 'Resume Analyzer', desc: 'In-memory PDF/DOCX extraction, PII redaction, section completeness, and clarity audit.', action: 'analyzer' },
  { num: '02', name: 'ATS Simulator', desc: 'Heuristic compatibility scoring across keywords, formatting, sections, verbs, and metrics.', action: 'ats' },
  { num: '03', name: 'Career Radar', desc: '7-axis readiness spider chart paired with an interactive skill constellation graph.', action: 'radar' },
  { num: '04', name: 'Career Paths', desc: 'Directed network map of 15 roles highlighting bridge skills between transitions.', action: 'paths' },
  { num: '05', name: 'AI Career Copilot', desc: 'Context-aware conversational advisor with safe Markdown rendering and honest fallbacks.', action: 'copilot' },
  { num: '06', name: 'Interview Studio', desc: 'Role-specific Technical, Coding, Behavioral, and HR prompts with structured feedback.', action: 'interview' },
  { num: '07', name: 'Resume Builder', desc: 'Split editor with live preview and server-side Modern & Classic PDF export.', action: 'builder' },
  { num: '08', name: 'Version Compare', desc: 'Side-by-side diff of two resumes showing skill gains and role score deltas.', action: 'compare' },
];

const BULLET_LAB = [
  {
    id: 'backend',
    role: 'Backend / Full Stack',
    before: 'Worked on backend APIs and fixed bugs for the web app.',
    after:
      'Engineered [N] RESTful Node.js & PostgreSQL endpoints with structured request validation, reducing p95 response latency by [X%] and resolving [N] recurring production defects.',
    upgrades: ['Strong action verb', 'Explicit stack evidence', 'Honest metric placeholders'],
  },
  {
    id: 'ml',
    role: 'Data Science / ML',
    before: 'Helped train a machine learning model using Python.',
    after:
      'Trained and cross-validated a scikit-learn classification pipeline across [N] labeled records in Python, improving macro-F1 from [X] to [Y] while cutting feature preprocessing time by [X%].',
    upgrades: ['Pipeline ownership', 'Evaluation metric named', 'Before/after comparison slot'],
  },
  {
    id: 'frontend',
    role: 'Frontend Engineering',
    before: 'Made frontend dashboard pages with React.',
    after:
      'Architected modular React & TypeScript analytics views with accessible keyboard navigation and memoized chart rendering, lowering initial bundle size by [X%] across [N] core workflows.',
    upgrades: ['Architecture framing', 'Accessibility signal', 'Quantifiable scope slot'],
  },
];

const FAQS = [
  {
    q: 'Are uploaded resumes saved to a database or third-party server?',
    a: 'No. Files are parsed strictly in server memory (5 MB maximum) and discarded immediately after returning your structured analysis. Emails, phone numbers, URLs, and protected attributes are redacted before scoring and before any optional Gemini API request.',
  },
  {
    q: 'How are role match percentages calculated?',
    a: 'Every ranking combines 60% weighted skill coverage (core role skills carry double weight) with 40% TF-IDF cosine similarity against the role profile dataset — fully transparent and deterministic.',
  },
  {
    q: 'Does CareerLens AI require an API key to work?',
    a: 'No. Extraction, matching, ATS simulation, readiness radar, career path graphs, version comparison, project suggestions, roadmaps, and PDF exports all run deterministically with zero external key. When GEMINI_API_KEY is configured, Copilot, Interview Studio, Writing Assistant, and JD Insights upgrade automatically to live Gemini reasoning.',
  },
  {
    q: 'Are ATS scores and salary ranges guaranteed?',
    a: 'No. ATS and readiness scores are automated heuristic estimates intended solely for learning guidance. Compensation bands inside Career Explorer are explicitly marked as illustrative reference estimates rather than live market feeds.',
  },
];

export function LandingPage({
  roles,
  samples,
  skillCount,
  categoryCount,
  dark,
  onToggleTheme,
  onStartAnalyze,
  onTrySample,
  onOpenDashboard,
  onOpenCopilot,
  onOpenPaths,
  onNavigate,
}: LandingPageProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const { scrollYProgress: pageProgress } = useScroll();
  const railScaleX = useSpring(pageProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  const previewRoles = useMemo(() => {
    const featured = ['Data Scientist', 'Full Stack Developer', 'AI Engineer', 'Cybersecurity Analyst'];
    const found = featured
      .map((name) => roles.find((r) => r.role === name))
      .filter((r): r is FullRoleCatalogItem => Boolean(r));
    return found.length > 0 ? found : roles.slice(0, 4);
  }, [roles]);

  const [activeRoleName, setActiveRoleName] = useState<string>('Data Scientist');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('Extraction');
  const [activeBulletId, setActiveBulletId] = useState<string>('backend');
  const [bulletMode, setBulletMode] = useState<'before' | 'after'>('after');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeBullet = BULLET_LAB.find((b) => b.id === activeBulletId) ?? BULLET_LAB[0];

  const activeRole =
    previewRoles.find((r) => r.role === activeRoleName) ?? previewRoles[0] ?? null;

  const go = (target: string) => {
    if (onNavigate) {
      onNavigate(target);
      return;
    }
    if (target === 'analyzer') onStartAnalyze();
    else if (target === 'copilot') onOpenCopilot();
    else if (target === 'paths') onOpenPaths();
    else onOpenDashboard();
  };

  return (
    <div className="bg-grain min-h-screen bg-[#F4F2EC] text-[#0C0C0D] transition-colors duration-300 dark:bg-[#070708] dark:text-[#F4F2EC]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-black/10 bg-[#F4F2EC]/90 backdrop-blur-md dark:border-white/10 dark:bg-[#070708]/88">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 lg:px-10">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC]"
          >
            <BrandMark className="h-6 w-6" />
            <span>CareerLens AI</span>
          </a>

          {/* Zone 2: 4 clean single-line nav links */}
          <nav className="hidden items-center gap-8 text-sm font-medium text-[#585A60] dark:text-[#92959C] md:flex">
            <a href="#preview" className="link-underline shrink-0 whitespace-nowrap hover:text-[#0C0C0D] dark:hover:text-[#F4F2EC]">
              Engine
            </a>
            <a href="#architecture" className="link-underline shrink-0 whitespace-nowrap hover:text-[#0C0C0D] dark:hover:text-[#F4F2EC]">
              Architecture
            </a>
            <a href="#system" className="link-underline shrink-0 whitespace-nowrap hover:text-[#0C0C0D] dark:hover:text-[#F4F2EC]">
              System
            </a>
            <a href="#faq" className="link-underline shrink-0 whitespace-nowrap hover:text-[#0C0C0D] dark:hover:text-[#F4F2EC]">
              FAQ
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={onOpenDashboard}
              className="shrink-0 whitespace-nowrap bg-[#0C0C0D] px-4 py-2 text-xs font-semibold tracking-wide text-[#F4F2EC] transition-colors hover:bg-[#D93800] dark:bg-[#F4F2EC] dark:text-[#070708] dark:hover:bg-[#FF4F17]"
            >
              Open Workspace
            </button>
          </div>
        </div>
        <motion.div
          aria-hidden="true"
          style={{ scaleX: railScaleX, transformOrigin: '0% 50%' }}
          className="h-[2px] w-full bg-[#D93800] dark:bg-[#FF4F17]"
        />
      </header>

      {/* FULL-SCREEN EDITORIAL HERO */}
      <section
        id="top"
        ref={heroRef}
        className="relative min-h-[calc(100vh-4rem)] overflow-hidden border-b border-black/10 dark:border-white/10"
      >
        <div className="bg-arch-grid pointer-events-none absolute inset-0" />
        <AmbientParticles />

        <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1440px] items-stretch lg:grid-cols-12">
          {/* Left Typography Column */}
          <div className="flex flex-col justify-between px-6 py-14 lg:col-span-7 lg:border-r lg:border-black/10 lg:px-10 lg:py-20 dark:lg:border-white/10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-between gap-4"
            >
              <p className="font-mono text-xs tracking-wide text-[#585A60] dark:text-[#92959C]">
                Career Intelligence Operating System · Edition 2026
              </p>
              <button
                onClick={onToggleTheme}
                aria-label="Toggle light or dark theme"
                className="flex h-8 w-8 items-center justify-center border border-black/12 text-[#585A60] transition-colors hover:border-[#D93800] hover:text-[#D93800] dark:border-white/12 dark:text-[#92959C] dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
              >
                {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            </motion.div>

            <div className="my-12 max-w-3xl lg:my-0">
              <motion.h1
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[clamp(2.85rem,6vw,5.3rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-[#0C0C0D] dark:text-[#F4F2EC]"
              >
                Your next career move,{' '}
                <span className="text-[#D93800] dark:text-[#FF4F17]">
                  decoded by intelligence.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 max-w-xl text-base leading-relaxed text-[#585A60] dark:text-[#A3A6AD] sm:text-lg"
              >
                Turn your resume into a roadmap. Discover your potential, uncover opportunities and
                build the skills that move your career forward.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="mt-10 flex flex-wrap items-center gap-4"
              >
                <MagneticButton
                  onClick={onStartAnalyze}
                  className="inline-flex items-center gap-3 bg-[#D93800] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
                >
                  <span>Analyze Resume</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>

                <a
                  href="#preview"
                  className="inline-flex items-center gap-2 border border-black/15 px-6 py-3.5 text-sm font-medium text-[#0C0C0D] transition-colors hover:border-[#0C0C0D] dark:border-white/20 dark:text-[#F4F2EC] dark:hover:border-[#F4F2EC]"
                >
                  <span>Explore Engine</span>
                </a>
              </motion.div>
            </div>

            {/* Grounded Real Metrics Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="grid grid-cols-2 gap-6 border-t border-black/10 pt-6 dark:border-white/10 sm:grid-cols-4"
            >
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">
                  {roles.length || 15}
                </p>
                <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">Role profiles</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">
                  {skillCount}
                </p>
                <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">Indexed skills</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">
                  {categoryCount}
                </p>
                <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">Skill domains</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">
                  100%
                </p>
                <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">In-memory privacy</p>
              </div>
            </motion.div>
          </div>

          {/* Right Full-Bleed Optical Prism Stage */}
          <div className="relative flex min-h-[420px] flex-col justify-end overflow-hidden bg-[#070708] lg:col-span-5 lg:min-h-full">
            <motion.div
              style={{ y: imageY, scale: imageScale }}
              className="absolute inset-0"
            >
              <EditorialImage
                src={HERO_IMG}
                alt="Precision obsidian optical glass prism refracting vermilion signal light"
                containerClassName="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070708] via-[#070708]/25 to-transparent" />
            </motion.div>

            {/* Subtle optical readout overlay pinned to bottom */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 m-6 border border-white/15 bg-[#070708]/85 p-5 backdrop-blur-md lg:m-8"
            >
              <div className="flex items-center justify-between text-xs text-[#92959C]">
                <span className="font-mono">Deterministic pipeline</span>
                <span className="font-mono tabular-nums text-[#FF4F17]">60% Coverage · 40% TF-IDF</span>
              </div>
              <p className="mt-2 font-display text-lg font-medium text-[#F4F2EC]">
                {activeRole?.role ?? 'Data Scientist'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#C5C7CD]">
                {(activeRole?.core_skills ?? ['Python', 'SQL', 'Machine Learning', 'Statistics'])
                  .slice(0, 4)
                  .map((s, idx, arr) => (
                    <span key={s} className="inline-flex items-center gap-2">
                      <span>{s}</span>
                      {idx < arr.length - 1 && (
                        <span className="text-[#FF4F17]" aria-hidden="true">·</span>
                      )}
                    </span>
                  ))}
              </div>
              <div className="mt-4 h-px w-full overflow-hidden bg-white/10">
                <div className="animate-beam-sweep h-full w-1/2 bg-gradient-to-r from-transparent via-[#FF4F17] to-transparent" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 01: LIVE ROLE ENGINE */}
      <section id="preview" className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
          <RevealSection>
            <div className="flex flex-col gap-6 border-b border-black/10 pb-8 dark:border-white/10 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-xs tracking-wide text-[#D93800] dark:text-[#FF4F17]">
                  01. Live Role Engine
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-4xl">
                  Inspect how the engine decodes real role profiles.
                </h2>
              </div>
              <p className="max-w-sm text-sm text-[#585A60] dark:text-[#92959C]">
                Powered by live role definitions from our structured career dataset. Upload your PDF or DOCX to run the full analysis against your own resume.
              </p>
            </div>
          </RevealSection>

          <div className="mt-10 grid gap-0 border border-black/10 dark:border-white/10 lg:grid-cols-12">
            {/* Role selector rail */}
            <div className="border-b border-black/10 bg-white dark:border-white/10 dark:bg-[#0B0C0E] lg:col-span-4 lg:border-b-0 lg:border-r">
              <p className="border-b border-black/10 px-6 py-3.5 font-mono text-[11px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
                Select role profile
              </p>
              <div className="divide-y divide-black/10 dark:divide-white/10">
                {previewRoles.map((r, i) => {
                  const isActive = activeRole?.role === r.role;
                  return (
                    <button
                      key={r.role}
                      onClick={() => setActiveRoleName(r.role)}
                      className={`group flex w-full items-center justify-between px-6 py-5 text-left transition-colors ${
                        isActive
                          ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div>
                        <p className={`font-mono text-[11px] tabular-nums ${isActive ? 'text-[#FF4F17] dark:text-[#D93800]' : 'text-[#585A60] dark:text-[#92959C]'}`}>
                          0{i + 1} · {r.meta.track}
                        </p>
                        <p className="mt-1 font-display text-lg font-semibold">{r.role}</p>
                      </div>
                      <ArrowUpRight className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${isActive ? 'opacity-100' : 'opacity-40'}`} />
                    </button>
                  );
                })}
              </div>

              {/* Instant synthetic sample launch */}
              <div className="border-t border-black/10 p-6 dark:border-white/10">
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                  Or load a synthetic sample resume
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onTrySample(s.id)}
                      className="border border-black/15 px-3 py-1.5 text-xs font-medium transition-colors hover:border-[#D93800] hover:text-[#D93800] dark:border-white/15 dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
                    >
                      {s.targetRole}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Inspection Stage */}
            <div className="flex flex-col bg-[#FAF9F6] dark:bg-[#0E0F11] lg:col-span-8">
              <div className="flex overflow-x-auto border-b border-black/10 dark:border-white/10">
                {PREVIEW_TABS.map((tab) => {
                  const active = previewTab === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setPreviewTab(tab)}
                      className={`relative shrink-0 whitespace-nowrap px-6 py-4 text-xs font-semibold tracking-wide transition-colors ${
                        active
                          ? 'text-[#0C0C0D] dark:text-[#F4F2EC]'
                          : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
                      }`}
                    >
                      {tab}
                      {active && (
                        <motion.span
                          layoutId="preview-tab-indicator"
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D93800] dark:bg-[#FF4F17]"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 p-6 sm:p-10">
                <AnimatePresence mode="wait">
                  {activeRole && (
                    <motion.div
                      key={`${activeRole.role}-${previewTab}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-8"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">
                            Dataset Preview · {activeRole.meta.track}
                          </p>
                          <h3 className="mt-1 font-display text-2xl font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
                            {activeRole.role}
                          </h3>
                          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#585A60] dark:text-[#92959C]">
                            {activeRole.description}
                          </p>
                        </div>
                        <button
                          onClick={onStartAnalyze}
                          className="shrink-0 whitespace-nowrap border border-black/15 px-4 py-2 text-xs font-semibold transition-colors hover:bg-[#0C0C0D] hover:text-[#F4F2EC] dark:border-white/20 dark:hover:bg-[#F4F2EC] dark:hover:text-[#070708]"
                        >
                          Test your resume
                        </button>
                      </div>

                      {previewTab === 'Extraction' && (
                        <div className="grid gap-8 border-t border-black/10 pt-8 dark:border-white/10 sm:grid-cols-2">
                          <div>
                            <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                              Core competencies (2× weight)
                            </p>
                            <ul className="mt-4 divide-y divide-black/10 dark:divide-white/10">
                              {activeRole.core_skills.map((s) => (
                                <li key={s} className="flex items-center justify-between py-2.5 text-sm">
                                  <span className="font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">{s}</span>
                                  <span className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Core</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                              Supporting / optional skills (1× weight)
                            </p>
                            <ul className="mt-4 divide-y divide-black/10 dark:divide-white/10">
                              {activeRole.optional_skills.slice(0, 6).map((s) => (
                                <li key={s} className="flex items-center justify-between py-2.5 text-sm">
                                  <span className="text-[#383A40] dark:text-[#C5C7CD]">{s}</span>
                                  <span className="font-mono text-xs text-[#585A60] dark:text-[#92959C]">Optional</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {previewTab === 'Match Formula' && (
                        <div className="space-y-6 border-t border-black/10 pt-8 dark:border-white/10">
                          <div className="border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#070708]">
                            <p className="font-mono text-xs text-[#585A60] dark:text-[#92959C]">
                              Transparent Scoring Equation
                            </p>
                            <p className="mt-3 font-mono text-sm leading-relaxed text-[#0C0C0D] dark:text-[#F4F2EC] sm:text-base">
                              Match = <span className="text-[#D93800] dark:text-[#FF4F17]">0.60</span> × WeightedSkillCoverage + <span className="text-[#D93800] dark:text-[#FF4F17]">0.40</span> × TfIdfCosine
                            </p>
                          </div>
                          <div className="grid gap-6 sm:grid-cols-3">
                            <div>
                              <p className="font-mono text-3xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">2×</p>
                              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">Weight applied to every matched core skill</p>
                            </div>
                            <div>
                              <p className="font-mono text-3xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">92</p>
                              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">Boundary-safe dictionary tokens (C++, .NET, CI/CD)</p>
                            </div>
                            <div>
                              <p className="font-mono text-3xl font-medium tabular-nums text-[#0C0C0D] dark:text-[#F4F2EC]">0</p>
                              <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">Black-box weights or invented qualifications</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {previewTab === 'Gap View' && (
                        <div className="space-y-6 border-t border-black/10 pt-8 dark:border-white/10">
                          <p className="text-sm text-[#585A60] dark:text-[#92959C]">
                            CareerLens distinguishes skills backed by project/experience evidence from skills only listed in a header row — then isolates missing core skills.
                          </p>
                          <div className="space-y-3">
                            {activeRole.core_skills.slice(0, 5).map((s, idx) => {
                              const pct = idx < 2 ? 92 : idx === 2 ? 54 : 18;
                              const label = idx < 2 ? 'Evidenced' : idx === 2 ? 'Listed only' : 'Gap priority';
                              return (
                                <div key={s} className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">{s}</span>
                                    <span className="font-mono text-[#585A60] dark:text-[#92959C]">{label}</span>
                                  </div>
                                  <div className="h-1.5 w-full bg-black/10 dark:bg-white/10">
                                    <motion.div
                                      initial={{ scaleX: 0 }}
                                      animate={{ scaleX: pct / 100 }}
                                      transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                                      style={{ transformOrigin: 'left' }}
                                      className={`h-full ${
                                        idx < 2
                                          ? 'bg-[#0C0C0D] dark:bg-[#F4F2EC]'
                                          : idx === 2
                                            ? 'bg-amber-500'
                                            : 'bg-[#D93800] dark:bg-[#FF4F17]'
                                      }`}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                            Illustrative bar breakdown — upload a PDF/DOCX for your real gap profile.
                          </p>
                        </div>
                      )}

                      {previewTab === 'Roadmap' && (
                        <div className="space-y-4 border-t border-black/10 pt-8 dark:border-white/10">
                          {activeRole.meta.suggested_projects.slice(0, 3).map((proj, idx) => (
                            <div
                              key={proj}
                              className="flex items-start gap-5 border-b border-black/10 pb-4 last:border-b-0 dark:border-white/10"
                            >
                              <span className="font-mono text-xs tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                                0{idx + 1}
                              </span>
                              <div>
                                <p className="font-display text-base font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
                                  {proj}
                                </p>
                                <p className="mt-1 text-xs text-[#585A60] dark:text-[#92959C]">
                                  Recommended portfolio artifact from curated {activeRole.role} profile metadata.
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01B: INTERACTIVE BEFORE / AFTER BULLET LAB */}
      <section className="border-b border-black/10 bg-[#FAF9F6] dark:border-white/10 dark:bg-[#0A0B0D]">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-24">
          <RevealSection className="flex flex-col gap-4 border-b border-black/10 pb-8 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs tracking-wide text-[#D93800] dark:text-[#FF4F17]">
                Writing Lab · Interactive Transformation
              </p>
              <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Turn vague duties into evidence-led impact.
              </h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[#585A60] dark:text-[#92959C]">
              Bracketed placeholders like <span className="font-mono text-[#0C0C0D] dark:text-[#F4F2EC]">[X%]</span> mark slots for your own real figures — CareerLens never fabricates metrics.
            </p>
          </RevealSection>

          <div className="mt-10 grid gap-0 border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11] lg:grid-cols-12">
            <div className="divide-y divide-black/10 border-b border-black/10 dark:divide-white/10 dark:border-white/10 lg:col-span-4 lg:border-b-0 lg:border-r">
              {BULLET_LAB.map((item, idx) => {
                const selected = item.id === activeBullet.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveBulletId(item.id);
                      setBulletMode('after');
                    }}
                    className={`flex w-full items-start justify-between gap-4 px-6 py-5 text-left transition-colors ${
                      selected
                        ? 'bg-[#F4F2EC] dark:bg-[#14161A]'
                        : 'hover:bg-[#FAF9F6] dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-[11px] text-[#D93800] dark:text-[#FF4F17]">
                        0{idx + 1} · {item.role}
                      </p>
                      <p className="mt-1.5 text-sm text-[#383A40] dark:text-[#C5C7CD]">
                        &ldquo;{item.before}&rdquo;
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between p-6 lg:col-span-8 lg:p-10">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex border border-black/15 dark:border-white/15">
                    {(['before', 'after'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setBulletMode(mode)}
                        className={`px-4 py-1.5 font-mono text-xs uppercase transition-colors ${
                          bulletMode === mode
                            ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                            : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
                        }`}
                      >
                        {mode === 'before' ? 'Draft Line' : 'Structured Rewrite'}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                    {activeBullet.role}
                  </span>
                </div>

                <div className="mt-8 min-h-[120px] border-t border-black/10 pt-8 dark:border-white/10">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`${activeBullet.id}-${bulletMode}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className={`font-display text-xl leading-snug sm:text-2xl ${
                        bulletMode === 'before'
                          ? 'text-[#585A60] line-through decoration-black/25 dark:text-[#92959C] dark:decoration-white/25'
                          : 'font-medium text-[#0C0C0D] dark:text-[#F4F2EC]'
                      }`}
                    >
                      {bulletMode === 'before' ? activeBullet.before : activeBullet.after}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-6 dark:border-white/10">
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {activeBullet.upgrades.map((u) => (
                    <span
                      key={u}
                      className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]"
                    >
                      + {u}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => go('assistant')}
                  className="link-underline inline-flex items-center gap-1.5 text-xs font-semibold text-[#D93800] dark:text-[#FF4F17]"
                >
                  <span>Rewrite my bullets</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: EDITORIAL ARCHITECTURE PLATES */}
      <section id="architecture" className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
          <RevealSection>
            <p className="font-mono text-xs tracking-wide text-[#D93800] dark:text-[#FF4F17]">
              02. Architecture
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Crafted like a precision instrument, not a black-box chatbot.
            </h2>
          </RevealSection>

          <div className="mt-16 space-y-20">
            {/* Plate 01 */}
            <RevealSection className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <EditorialImage
                  src={WORKSPACE_IMG}
                  alt="Architectural graphite blocks and frosted optical glass planes"
                  containerClassName="aspect-[4/3] w-full border border-black/10 dark:border-white/10"
                />
              </div>
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="font-mono text-xs text-[#585A60] dark:text-[#92959C]">Plate 01 · Privacy & Extraction</p>
                <h3 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                  In-memory parsing with automated PII redaction.
                </h3>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#585A60] dark:text-[#A3A6AD] sm:text-base">
                  Your PDF or DOCX file is decoded purely in memory, scrubbed of emails, phone numbers, URLs, and protected attributes before scoring, and never written to disk or stored in a database.
                </p>
                <div className="mt-8 grid max-w-md grid-cols-2 gap-6 border-t border-black/10 pt-6 dark:border-white/10">
                  <div>
                    <p className="font-mono text-sm font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">5 MB limit</p>
                    <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">PDF & DOCX validation</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">Zero disk IO</p>
                    <p className="mt-0.5 text-xs text-[#585A60] dark:text-[#92959C]">Memory buffer pipeline</p>
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Plate 02 (Reversed) */}
            <RevealSection className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-14">
              <div className="flex flex-col justify-center lg:order-1 lg:col-span-6">
                <p className="font-mono text-xs text-[#585A60] dark:text-[#92959C]">Plate 02 · Signal Topology</p>
                <h3 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                  See how your skills connect across 15 career trajectories.
                </h3>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#585A60] dark:text-[#A3A6AD] sm:text-base">
                  Explore an interactive directed graph showing bridge skills between starting and target roles, paired with a 7-axis readiness radar and interactive skill constellation driven directly by your extracted text.
                </p>
                <div className="mt-8">
                  <button
                    onClick={onOpenPaths}
                    className="link-underline inline-flex items-center gap-2 text-sm font-semibold text-[#D93800] dark:text-[#FF4F17]"
                  >
                    <span>Open Career Path Explorer</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="lg:order-2 lg:col-span-6">
                <EditorialImage
                  src={TOPOLOGY_IMG}
                  alt="Intersecting brushed titanium wire pathways representing career skill topology"
                  containerClassName="aspect-[4/3] w-full border border-black/10 dark:border-white/10"
                />
              </div>
            </RevealSection>

            {/* Plate 03 */}
            <RevealSection className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-7">
                <EditorialImage
                  src={FOLIO_IMG}
                  alt="Heavy archival cotton paper beside matte black aluminum drafting bar"
                  containerClassName="aspect-[16/9] w-full border border-black/10 dark:border-white/10"
                />
              </div>
              <div className="flex flex-col justify-center lg:col-span-5">
                <p className="font-mono text-xs text-[#585A60] dark:text-[#92959C]">Plate 03 · Archival Export</p>
                <h3 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                  Build, compare, and export clean vector PDFs.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-[#585A60] dark:text-[#A3A6AD] sm:text-base">
                  Draft Modern or Classic resumes with live side-by-side preview, diff two resume versions to track skill gains, and export multi-page PDFKit analysis reports in one click.
                </p>
                <div className="mt-8 flex flex-wrap gap-6">
                  <button
                    onClick={() => go('builder')}
                    className="link-underline inline-flex items-center gap-2 text-sm font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]"
                  >
                    <span>Open Resume Builder</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => go('compare')}
                    className="link-underline inline-flex items-center gap-2 text-sm font-semibold text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]"
                  >
                    <span>Compare Versions</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* SECTION 03: RULED SYSTEM INDEX (No cookie-cutter card grids) */}
      <section id="system" className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10 lg:py-28">
          <RevealSection className="flex flex-col gap-4 border-b border-black/10 pb-8 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs tracking-wide text-[#D93800] dark:text-[#FF4F17]">
                03. System Index
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Every module works in concert.
              </h2>
            </div>
            <p className="text-sm text-[#585A60] dark:text-[#92959C]">
              Select any module below to launch directly inside the workspace.
            </p>
          </RevealSection>

          <div className="divide-y divide-black/10 dark:divide-white/10">
            {SYSTEM_INDEX.map((item) => (
              <button
                key={item.num}
                onClick={() => go(item.action)}
                className="group grid w-full grid-cols-12 items-center gap-4 py-6 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.025] sm:py-7"
              >
                <span className="col-span-2 font-mono text-xs tabular-nums text-[#D93800] dark:text-[#FF4F17] sm:col-span-1">
                  {item.num}
                </span>
                <span className="col-span-8 font-display text-xl font-semibold text-[#0C0C0D] transition-transform group-hover:translate-x-1 dark:text-[#F4F2EC] sm:col-span-4 sm:text-2xl">
                  {item.name}
                </span>
                <span className="col-span-12 text-sm text-[#585A60] dark:text-[#92959C] sm:col-span-6">
                  {item.desc}
                </span>
                <span className="hidden justify-end sm:col-span-1 sm:flex">
                  <ArrowUpRight className="h-5 w-5 text-[#585A60] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D93800] dark:text-[#92959C] dark:group-hover:text-[#FF4F17]" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: FAQ */}
      <section id="faq" className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-20 lg:grid-cols-12 lg:px-10 lg:py-28">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs tracking-wide text-[#D93800] dark:text-[#FF4F17]">
              04. FAQ
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">
              Clear answers, zero hype.
            </h2>
          </div>

          <div className="divide-y divide-black/10 border-t border-black/10 dark:divide-white/10 dark:border-white/10 lg:col-span-8">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left"
                  >
                    <span className="font-display text-lg font-medium text-[#0C0C0D] dark:text-[#F4F2EC]">
                      {item.q}
                    </span>
                    <span className="shrink-0 text-[#585A60] dark:text-[#92959C]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-2xl pb-6 text-sm leading-relaxed text-[#585A60] dark:text-[#92959C]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL EDITORIAL CTA */}
      <section className="bg-[#070708] text-[#F4F2EC]">
        <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-10 lg:py-32">
          <RevealSection className="max-w-4xl">
            <h2 className="font-display text-[clamp(2.4rem,5.2vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Stop guessing which skills matter.{' '}
              <span className="text-[#FF4F17]">Measure them.</span>
            </h2>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <MagneticButton
                onClick={onStartAnalyze}
                className="inline-flex items-center gap-3 bg-[#FF4F17] px-8 py-4 text-sm font-semibold text-[#070708] transition-colors hover:bg-[#F4F2EC]"
              >
                <span>Upload Your Resume</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <button
                onClick={onOpenCopilot}
                className="border border-white/25 px-7 py-4 text-sm font-medium text-[#F4F2EC] transition-colors hover:border-[#F4F2EC]"
              >
                Open AI Copilot
              </button>
            </div>
          </RevealSection>
        </div>

        {/* Quiet Footer */}
        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-10 text-xs text-[#92959C] sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <div className="flex items-center gap-2.5 text-[#F4F2EC]">
              <BrandMark className="h-5 w-5" />
              <span className="font-display text-sm font-semibold">CareerLens AI</span>
            </div>
            <p className="max-w-md">
              Estimates are for career-learning guidance only. Uploads remain strictly in memory with PII redacted prior to scoring.
            </p>
            <p className="font-mono">© 2026 CareerLens AI</p>
          </div>
        </footer>
      </section>
    </div>
  );
}
