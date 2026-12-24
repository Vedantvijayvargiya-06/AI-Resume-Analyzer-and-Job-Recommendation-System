import { useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Briefcase,
  ClipboardList,
  Compass,
  FileSearch,
  FileText,
  GitCompare,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Menu,
  MessageSquareCode,
  Mic,
  Moon,
  PenTool,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppView } from '../types';
import { BrandMark } from './ui/MotionPrimitives';

interface LayoutProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  dark: boolean;
  onToggleTheme: () => void;
  roles: string[];
  targetRole: string;
  onSelectTargetRole: (role: string) => void;
  hasResult: boolean;
  onOpenPalette: () => void;
  children: ReactNode;
}

interface NavGroup {
  label: string;
  items: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'radar', label: 'Career Radar', icon: Radar },
    ],
  },
  {
    label: 'Resume & Screening',
    items: [
      { id: 'analyzer', label: 'Resume Analyzer', icon: FileSearch },
      { id: 'ats', label: 'ATS Simulator', icon: ShieldCheck },
      { id: 'compare', label: 'Version Compare', icon: GitCompare },
      { id: 'builder', label: 'Resume Builder', icon: PenTool },
    ],
  },
  {
    label: 'Career & Intelligence',
    items: [
      { id: 'roles', label: 'Job Matches', icon: Briefcase },
      { id: 'paths', label: 'Career Paths', icon: Compass },
      { id: 'jd-matcher', label: 'JD Matcher', icon: Target },
      { id: 'explorer', label: 'Career Explorer', icon: TrendingUp },
      { id: 'copilot', label: 'AI Copilot', icon: MessageSquareCode },
      { id: 'interview', label: 'Interview Studio', icon: Mic },
    ],
  },
  {
    label: 'Growth & Export',
    items: [
      { id: 'skill-gap', label: 'Skill Gaps', icon: Activity },
      { id: 'roadmap', label: 'Learning Hub', icon: Layers },
      { id: 'projects', label: 'Project Engine', icon: Lightbulb },
      { id: 'tracker', label: 'Applications', icon: ClipboardList },
      { id: 'assistant', label: 'Writing Review', icon: Sparkles },
      { id: 'report', label: 'Reports', icon: FileText },
    ],
  },
];

function findViewLabel(view: AppView): { group: string; label: string } {
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => i.id === view);
    if (found) return { group: g.label, label: found.label };
  }
  return { group: 'Workspace', label: 'Overview' };
}

export function Layout({
  activeView,
  onNavigate,
  dark,
  onToggleTheme,
  roles,
  targetRole,
  onSelectTargetRole,
  hasResult,
  onOpenPalette,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const current = findViewLabel(activeView);

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#FAF9F6] dark:bg-[#0A0B0D]">
      {/* Brand Home Trigger */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-5 dark:border-white/10">
        <button
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 whitespace-nowrap font-display text-base font-bold tracking-tight text-[#0C0C0D] transition-opacity hover:opacity-80 dark:text-[#F4F2EC]"
        >
          <BrandMark className="h-6 w-6" />
          <span>CareerLens AI</span>
        </button>
        <button
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="p-1.5 text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-2.5 font-mono text-[10px] font-medium tracking-wider text-[#585A60] dark:text-[#767980]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`relative flex w-full items-center gap-3 px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                        : 'text-[#4B4D53] hover:bg-black/[0.04] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:bg-white/[0.05] dark:hover:text-[#F4F2EC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-mark"
                        className="absolute inset-y-0 right-0 w-[3px] bg-[#FF4F17] dark:bg-[#D93800]"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      />
                    )}
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Workspace Controls */}
      <div className="shrink-0 space-y-3 border-t border-black/10 p-4 dark:border-white/10">
        {roles.length > 0 && (
          <div>
            <label
              htmlFor="sidebar-target-role"
              className="block font-mono text-[10px] tracking-wider text-[#585A60] dark:text-[#767980]"
            >
              Target role
            </label>
            <select
              id="sidebar-target-role"
              value={targetRole}
              onChange={(e) => onSelectTargetRole(e.target.value)}
              className="mt-1.5 w-full border border-black/15 bg-white px-2.5 py-2 text-xs font-medium text-[#0C0C0D] focus:border-[#D93800] dark:border-white/15 dark:bg-[#141518] dark:text-[#F4F2EC] dark:focus:border-[#FF4F17]"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex items-center justify-between pt-1 text-xs text-[#585A60] dark:text-[#92959C]">
          <span>{hasResult ? 'Resume active' : 'No resume loaded'}</span>
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="flex h-7 w-7 items-center justify-center border border-black/12 text-[#0C0C0D] transition-colors hover:border-[#D93800] hover:text-[#D93800] dark:border-white/15 dark:text-[#F4F2EC] dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-grain min-h-screen bg-[#F4F2EC] text-[#0C0C0D] dark:bg-[#070708] dark:text-[#F4F2EC]">
      {/* Fixed Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] border-r border-black/10 dark:border-white/10 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 w-[264px] border-r border-black/10 dark:border-white/10 lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-[252px]">
        {/* Architectural Breadcrumb Header */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-black/10 bg-[#F4F2EC]/90 px-4 backdrop-blur-md dark:border-white/10 dark:bg-[#070708]/88 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center border border-black/15 text-[#0C0C0D] dark:border-white/15 dark:text-[#F4F2EC] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden truncate font-mono text-[#585A60] dark:text-[#767980] sm:inline">
                {current.group}
              </span>
              <span className="hidden text-[#585A60] dark:text-[#767980] sm:inline">/</span>
              <span className="truncate font-display text-sm font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">
                {current.label}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              onClick={onOpenPalette}
              aria-label="Open command palette"
              className="inline-flex items-center gap-2 whitespace-nowrap border border-black/15 px-3 py-1.5 font-mono text-[11px] text-[#585A60] transition-colors hover:border-[#0C0C0D] hover:text-[#0C0C0D] dark:border-white/15 dark:text-[#92959C] dark:hover:border-[#F4F2EC] dark:hover:text-[#F4F2EC]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden border border-black/15 px-1 text-[9px] dark:border-white/15 sm:inline">
                ⌘K
              </kbd>
            </button>
            {activeView !== 'analyzer' && (
              <button
                onClick={() => onNavigate('analyzer')}
                className="whitespace-nowrap border border-black/15 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-[#0C0C0D] transition-colors hover:bg-[#0C0C0D] hover:text-[#F4F2EC] dark:border-white/15 dark:text-[#F4F2EC] dark:hover:bg-[#F4F2EC] dark:hover:text-[#070708]"
              >
                {hasResult ? 'New Upload' : 'Upload Resume'}
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
