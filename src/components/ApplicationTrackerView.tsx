import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, LayoutGrid, List, Plus, Trash2 } from 'lucide-react';
import { SectionHeading } from './ui/MotionPrimitives';
import type { ApplicationEntry, ApplicationStatus, TargetAnalysis } from '../types';

const STORAGE_KEY = 'careerlens_applications_v1';
const STAGES: ApplicationStatus[] = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Archived'];

interface ApplicationTrackerViewProps {
  targetRole: string;
  target: TargetAnalysis | null;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function ApplicationTrackerView({
  targetRole,
  target,
  onNotify,
}: ApplicationTrackerViewProps) {
  const [entries, setEntries] = useState<ApplicationEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ApplicationEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'All' | ApplicationStatus>('All');
  const [draft, setDraft] = useState({
    company: '',
    role: targetRole,
    location: 'Remote',
    status: 'Saved' as ApplicationStatus,
    url: '',
    nextAction: '',
    notes: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore storage errors
    }
  }, [entries]);

  const openNew = () => {
    setDraft({
      company: '',
      role: targetRole,
      location: 'Remote',
      status: 'Saved',
      url: '',
      nextAction: '',
      notes: '',
    });
    setShowForm(true);
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.company.trim() || !draft.role.trim()) {
      onNotify('Company and role title are required.', 'error');
      return;
    }
    const next: ApplicationEntry = {
      id: `${Date.now()}`,
      company: draft.company.trim(),
      role: draft.role.trim(),
      location: draft.location.trim() || 'Remote',
      status: draft.status,
      matchEstimate: target && draft.role.trim().toLowerCase() === target.role.toLowerCase() ? target.score : undefined,
      url: draft.url.trim() || undefined,
      nextAction: draft.nextAction.trim() || undefined,
      notes: draft.notes.trim() || undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setEntries((prev) => [next, ...prev]);
    setShowForm(false);
    onNotify(`Added ${next.company} — ${next.role} to ${next.status}.`, 'success');
  };

  const updateStatus = (id: string, status: ApplicationStatus) => {
    setEntries((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, status, updatedAt: new Date().toISOString().slice(0, 10) } : it
      )
    );
  };

  const remove = (id: string) => {
    setEntries((prev) => prev.filter((it) => it.id !== id));
    onNotify('Application removed.', 'info');
  };

  const filtered = filterStatus === 'All' ? entries : entries.filter((e) => e.status === filterStatus);

  return (
    <div className="space-y-8">
      <SectionHeading
        index="Growth & Export"
        title="Application Pipeline"
        subtitle="Track real roles saved, applied, and interviewing. Stored strictly in your browser — never sent to a server."
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-black/15 dark:border-white/15">
              <button
                onClick={() => setViewMode('board')}
                aria-label="Board view"
                className={`p-2 transition-colors ${
                  viewMode === 'board'
                    ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                    : 'text-[#585A60] dark:text-[#92959C]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-2 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                    : 'text-[#585A60] dark:text-[#92959C]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              onClick={openNew}
              className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#D93800] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Application
            </button>
          </div>
        }
      />

      {/* Stage Count Bar */}
      <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11] sm:grid-cols-5 sm:divide-y-0">
        {STAGES.map((stage) => {
          const count = entries.filter((e) => e.status === stage).length;
          return (
            <button
              key={stage}
              onClick={() => setFilterStatus(filterStatus === stage ? 'All' : stage)}
              className={`p-4 text-left transition-colors ${
                filterStatus === stage ? 'bg-black/[0.04] dark:bg-white/[0.05]' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
              }`}
            >
              <p className="font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">{stage}</p>
              <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${count > 0 && stage === 'Interviewing' ? 'text-[#D93800] dark:text-[#FF4F17]' : ''}`}>
                {count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-4 border border-black/15 bg-white p-6 dark:border-white/15 dark:bg-[#0E0F11]"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Track new application</h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="font-mono text-xs text-[#585A60] hover:text-[#D93800] dark:text-[#92959C]"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={draft.company}
              onChange={(e) => setDraft((d) => ({ ...d, company: e.target.value }))}
              placeholder="Company name *"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:focus:border-[#FF4F17]"
            />
            <input
              required
              value={draft.role}
              onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
              placeholder="Role title *"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:focus:border-[#FF4F17]"
            />
            <select
              value={draft.status}
              onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as ApplicationStatus }))}
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              value={draft.location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              placeholder="Location (e.g. Remote)"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
            <input
              value={draft.url}
              onChange={(e) => setDraft((d) => ({ ...d, url: e.target.value }))}
              placeholder="Job posting URL (optional)"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
            <input
              value={draft.nextAction}
              onChange={(e) => setDraft((d) => ({ ...d, nextAction: e.target.value }))}
              placeholder="Next action / date"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
          </div>
          <textarea
            rows={2}
            value={draft.notes}
            onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
            placeholder="Notes, contacts, or interview prep reminders..."
            className="w-full border border-black/15 bg-[#FAF9F6] p-3 text-xs dark:border-white/15 dark:bg-[#070708]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-[#D93800] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0C0C0D] dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              Save Application
            </button>
          </div>
        </form>
      )}

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="border border-black/10 bg-white p-12 text-center dark:border-white/10 dark:bg-[#0E0F11]">
          <p className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17]">Empty Pipeline</p>
          <h3 className="mt-2 font-display text-xl font-semibold">No applications tracked yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#585A60] dark:text-[#92959C]">
            Log your real job applications to keep deadlines, match estimates, and interview prep in one local workspace.
          </p>
          <button
            onClick={openNew}
            className="mt-6 bg-[#0C0C0D] px-5 py-2.5 text-xs font-semibold text-[#F4F2EC] hover:bg-[#D93800] dark:bg-[#F4F2EC] dark:text-[#070708] dark:hover:bg-[#FF4F17]"
          >
            Add First Application ({targetRole})
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.filter((s) => s !== 'Archived' || entries.some((e) => e.status === 'Archived')).map((stage) => {
            const items = filtered.filter((e) => e.status === stage);
            return (
              <div
                key={stage}
                className="flex min-h-[260px] flex-col border border-black/10 bg-[#FAF9F6] dark:border-white/10 dark:bg-[#0B0C0E]"
              >
                <div className="flex items-center justify-between border-b border-black/10 px-4 py-3 dark:border-white/10">
                  <span className="font-mono text-[11px] font-semibold">{stage}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#585A60] dark:text-[#92959C]">
                    {items.length}
                  </span>
                </div>
                <div className="flex-1 divide-y divide-black/10 dark:divide-white/10">
                  {items.map((item) => (
                    <div key={item.id} className="bg-white p-4 dark:bg-[#0E0F11]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-semibold">{item.company}</p>
                          <p className="truncate text-xs text-[#585A60] dark:text-[#92959C]">
                            {item.role}
                          </p>
                        </div>
                        <button
                          onClick={() => remove(item.id)}
                          aria-label={`Remove ${item.company}`}
                          className="text-[#767980] hover:text-[#D93800] dark:hover:text-[#FF4F17]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-2 font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">
                        {item.location}
                        {item.matchEstimate !== undefined ? ` · ${item.matchEstimate.toFixed(0)}% est. match` : ''}
                      </p>
                      {item.nextAction && (
                        <p className="mt-1.5 text-[11px] text-[#D93800] dark:text-[#FF4F17]">
                          Next: {item.nextAction}
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-1.5 text-[11px] text-[#585A60] dark:text-[#92959C]">{item.notes}</p>
                      )}
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <select
                          aria-label="Change status"
                          value={item.status}
                          onChange={(e) => updateStatus(item.id, e.target.value as ApplicationStatus)}
                          className="border border-black/15 bg-transparent px-2 py-1 font-mono text-[10px] dark:border-white/15"
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s} className="bg-white text-[#0C0C0D] dark:bg-[#0E0F11] dark:text-[#F4F2EC]">
                              {s}
                            </option>
                          ))}
                        </select>
                        {item.url && /^https?:\/\//i.test(item.url) && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-[#D93800] hover:underline dark:text-[#FF4F17]"
                          >
                            Link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/10 font-mono text-[11px] text-[#585A60] dark:border-white/10 dark:text-[#92959C]">
              <tr>
                <th className="px-5 py-3">Company</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/10">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3 font-semibold">{item.company}</td>
                  <td className="px-4 py-3">{item.role}</td>
                  <td className="px-4 py-3 text-[#585A60] dark:text-[#92959C]">{item.location}</td>
                  <td className="px-4 py-3">
                    <select
                      value={item.status}
                      onChange={(e) => updateStatus(item.id, e.target.value as ApplicationStatus)}
                      className="border border-black/15 bg-transparent px-2 py-1 font-mono text-[10px] dark:border-white/15"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s} className="bg-white text-[#0C0C0D] dark:bg-[#0E0F11] dark:text-[#F4F2EC]">
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#585A60] dark:text-[#92959C]">
                    {item.updatedAt}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => remove(item.id)}
                      className="font-mono text-[11px] text-[#D93800] hover:underline dark:text-[#FF4F17]"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
