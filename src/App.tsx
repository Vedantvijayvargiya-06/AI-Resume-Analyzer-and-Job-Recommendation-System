import { useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import {
  analyzeResumeFile,
  analyzeResumeText,
  analyzeSampleResume,
  fetchRoleCatalog,
  fetchTargetAnalysis,
} from './lib/api';
import { ToastHost, type ToastItem } from './components/ui/MotionPrimitives';
import { LandingPage } from './components/LandingPage';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { CareerRadarView } from './components/CareerRadarView';
import { ResumeAnalyzerView } from './components/ResumeAnalyzerView';
import { AtsSimulatorView } from './components/AtsSimulatorView';
import { VersionCompareView } from './components/VersionCompareView';
import { JobRecommendationsView } from './components/JobRecommendationsView';
import { CareerPathView } from './components/CareerPathView';
import { JobMatcherView } from './components/JobMatcherView';
import { SkillGapView } from './components/SkillGapView';
import { RoadmapView } from './components/RoadmapView';
import { ProjectEngineView } from './components/ProjectEngineView';
import { CareerExplorerView } from './components/CareerExplorerView';
import { CopilotView } from './components/CopilotView';
import { InterviewStudioView } from './components/InterviewStudioView';
import { ResumeBuilderView } from './components/ResumeBuilderView';
import { AssistantView } from './components/AssistantView';
import { ReportView } from './components/ReportView';
import { ApplicationTrackerView } from './components/ApplicationTrackerView';
import { CommandPalette } from './components/CommandPalette';
import type {
  AnalysisResult,
  AppView,
  HistoryEntry,
  RoleCatalogResponse,
  TargetAnalysis,
} from './types';

const HISTORY_KEY = 'careerlens_history_v1';
const ROADMAP_KEY = 'careerlens_roadmap_done_v1';
const THEME_KEY = 'careerlens_theme_v2';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => loadJson<boolean>(THEME_KEY, true));
  const [view, setView] = useState<AppView>('landing');
  const [catalog, setCatalog] = useState<RoleCatalogResponse | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [targetRole, setTargetRole] = useState<string>('Data Scientist');
  const [target, setTarget] = useState<TargetAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadJson<HistoryEntry[]>(HISTORY_KEY, []));
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(ROADMAP_KEY, {})
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = (message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(dark));
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  useEffect(() => {
    fetchRoleCatalog()
      .then((data) => {
        setCatalog(data);
        if (data.roles.length > 0 && !data.roles.some((r) => r.role === targetRole)) {
          setTargetRole(data.roles[0].role);
        }
      })
      .catch(() => setError('Could not load career profile catalog from server.'));
  }, []);

  useEffect(() => {
    if (!result || !targetRole) {
      setTarget(null);
      return;
    }
    let active = true;
    fetchTargetAnalysis(result, targetRole)
      .then((data) => {
        if (active) setTarget(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to compute role analysis.');
      });
    return () => {
      active = false;
    };
  }, [result, targetRole]);

  const recordAnalysis = (res: AnalysisResult) => {
    setResult(res);
    const bestRole = res.ranking[0]?.role ?? targetRole;
    setTargetRole(bestRole);
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      filename: res.filename,
      topRole: bestRole,
      topScore: res.ranking[0]?.score ?? 0,
      skillCount: Object.keys(res.found).length,
      qualityScore: res.quality.overall_score,
      analyzedAt: res.analyzed_at,
    };
    setHistory((prev) => {
      const nextHistory = [entry, ...prev].slice(0, 12);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
      } catch {
        // ignore storage errors
      }
      return nextHistory;
    });
    notify(`Analyzed ${res.filename} — ${Object.keys(res.found).length} skills detected.`, 'success');
  };

  const handleUploadFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      recordAnalysis(await analyzeResumeFile(file));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse uploaded file.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleTrySample = async (sampleId: string) => {
    setError(null);
    setLoading(true);
    try {
      recordAnalysis(await analyzeSampleResume(sampleId));
      setView('dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze sample resume.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeText = async (text: string, filename: string) => {
    setError(null);
    setLoading(true);
    try {
      recordAnalysis(await analyzeResumeText(text, filename));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze pasted resume text.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore storage errors
    }
    notify('Session history cleared.', 'info');
  };

  const handleToggleRoadmapItem = (id: string) => {
    setCompletedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(ROADMAP_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const roleNames = catalog?.roles.map((r) => r.role) ?? [];
  const samples = catalog?.samples ?? [];
  const aiConfigured = Boolean(catalog?.aiConfigured);

  return (
    <MotionConfig reducedMotion="user">
      {view === 'landing' ? (
        <LandingPage
          roles={catalog?.roles ?? []}
          samples={samples}
          skillCount={catalog?.skillCount ?? 92}
          categoryCount={catalog?.categoryCount ?? 14}
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          onStartAnalyze={() => setView('analyzer')}
          onTrySample={handleTrySample}
          onOpenDashboard={() => setView('dashboard')}
          onOpenCopilot={() => setView('copilot')}
          onOpenPaths={() => setView('paths')}
          onNavigate={(v) => setView(v as AppView)}
        />
      ) : (
        <Layout
          activeView={view}
          onNavigate={setView}
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          roles={roleNames}
          targetRole={targetRole}
          onSelectTargetRole={(role) => {
            setTargetRole(role);
            notify(`Target role set to ${role}.`, 'info');
          }}
          hasResult={Boolean(result)}
          onOpenPalette={() => setPaletteOpen(true)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {view === 'dashboard' && (
                <DashboardView
                  result={result}
                  target={target}
                  samples={samples}
                  history={history}
                  dark={dark}
                  onClearHistory={handleClearHistory}
                  onTrySample={handleTrySample}
                  onNavigate={setView}
                  onSelectTargetRole={setTargetRole}
                />
              )}
              {view === 'radar' && (
                <CareerRadarView
                  result={result}
                  targetRole={targetRole}
                  dark={dark}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
              {view === 'analyzer' && (
                <ResumeAnalyzerView
                  result={result}
                  samples={samples}
                  loading={loading}
                  error={error}
                  onUploadFile={handleUploadFile}
                  onTrySample={handleTrySample}
                  onAnalyzeText={handleAnalyzeText}
                />
              )}
              {view === 'ats' && (
                <AtsSimulatorView
                  result={result}
                  targetRole={targetRole}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
              {view === 'compare' && <VersionCompareView />}
              {view === 'roles' && (
                <JobRecommendationsView
                  result={result}
                  catalog={catalog?.roles ?? []}
                  targetRole={targetRole}
                  dark={dark}
                  onSelectTargetRole={setTargetRole}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
              {view === 'paths' && (
                <CareerPathView
                  targetRole={targetRole}
                  catalog={catalog?.roles ?? []}
                  onSelectTargetRole={(role) => {
                    setTargetRole(role);
                    notify(`Switched target role to ${role}.`, 'success');
                  }}
                />
              )}
              {view === 'jd-matcher' && (
                <JobMatcherView
                  result={result}
                  aiConfigured={aiConfigured}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
              {view === 'skill-gap' && (
                <SkillGapView
                  result={result}
                  target={target}
                  dark={dark}
                  onOpenAnalyzer={() => setView('analyzer')}
                  onOpenRoadmap={() => setView('roadmap')}
                />
              )}
              {view === 'roadmap' && (
                <RoadmapView
                  target={target}
                  completedIds={completedIds}
                  aiConfigured={aiConfigured}
                  onToggleComplete={handleToggleRoadmapItem}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
              {view === 'projects' && (
                <ProjectEngineView result={result} target={target} targetRole={targetRole} />
              )}
              {view === 'explorer' && <CareerExplorerView dark={dark} targetRole={targetRole} />}
              {view === 'copilot' && (
                <CopilotView
                  result={result}
                  target={target}
                  targetRole={targetRole}
                  aiConfigured={aiConfigured}
                />
              )}
              {view === 'interview' && <InterviewStudioView targetRole={targetRole} />}
              {view === 'builder' && (
                <ResumeBuilderView
                  targetRole={targetRole}
                  catalog={catalog?.roles ?? []}
                  onNotify={notify}
                />
              )}
              {view === 'tracker' && (
                <ApplicationTrackerView
                  targetRole={targetRole}
                  target={target}
                  onNotify={notify}
                />
              )}
              {view === 'assistant' && (
                <AssistantView
                  result={result}
                  target={target}
                  targetRole={targetRole}
                  aiConfigured={aiConfigured}
                />
              )}
              {view === 'report' && (
                <ReportView
                  result={result}
                  target={target}
                  onOpenAnalyzer={() => setView('analyzer')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </Layout>
      )}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={(v) => setView(v)}
        roles={roleNames}
        onSelectTargetRole={(role) => {
          setTargetRole(role);
          notify(`Target role set to ${role}.`, 'info');
        }}
        samples={samples}
        onTrySample={handleTrySample}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
      />
      <ToastHost
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </MotionConfig>
  );
}
