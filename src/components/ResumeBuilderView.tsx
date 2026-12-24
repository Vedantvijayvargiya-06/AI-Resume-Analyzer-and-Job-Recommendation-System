import { useMemo, useState } from 'react';
import { Check, FileDown, Plus, Trash2 } from 'lucide-react';
import { exportBuilderPdf } from '../lib/api';
import { SectionHeading } from './ui/MotionPrimitives';
import type { BuilderResumeData, FullRoleCatalogItem } from '../types';

interface ResumeBuilderViewProps {
  targetRole: string;
  catalog: FullRoleCatalogItem[];
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const INITIAL: BuilderResumeData = {
  template: 'modern',
  fullName: 'Your Name',
  headline: 'Full Stack Developer · TypeScript, React & Node.js',
  email: 'you@example.com',
  phone: '+1 555 0100',
  location: 'City, Country',
  summary:
    'Detail-oriented software developer focused on building accessible web applications, reliable REST APIs, and automated test suites.',
  skills: 'TypeScript, JavaScript, React, Node.js, SQL, PostgreSQL, Docker, Git, REST API',
  experience: [
    {
      role: 'Software Engineering Intern',
      company: 'Example Studio',
      period: '2025',
      bullets:
        'Built responsive dashboard views in React and TypeScript.\nImplemented Express API endpoints with input validation and PostgreSQL.',
    },
  ],
  projects: [
    {
      name: 'Task Management Workspace',
      stack: 'React · Node.js · PostgreSQL',
      description: 'Designed a full-stack task tracker with automated CI tests and Docker setup.',
    },
  ],
  education: 'B.S. in Computer Science (Expected 2026)',
};

export function ResumeBuilderView({ targetRole, catalog, onNotify }: ResumeBuilderViewProps) {
  const [data, setData] = useState<BuilderResumeData>(INITIAL);
  const [exporting, setExporting] = useState(false);

  const roleProfile = useMemo(
    () => catalog.find((c) => c.role === targetRole) ?? null,
    [catalog, targetRole]
  );

  // Real-time keyword coverage checker as the user types
  const keywordStatus = useMemo(() => {
    const core = roleProfile?.core_skills ?? [];
    const blob = [
      data.headline,
      data.summary,
      data.skills,
      data.experience.map((e) => `${e.role} ${e.bullets}`).join(' '),
      data.projects.map((p) => `${p.name} ${p.stack} ${p.description}`).join(' '),
      data.education,
    ]
      .join(' ')
      .toLowerCase();

    const check = (skill: string) => {
      const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(`(?<![a-z0-9_])${escaped}(?![a-z0-9_+#])`, 'i');
      return rx.test(blob);
    };

    const items = core.map((skill) => ({ skill, present: check(skill) }));
    const hitCount = items.filter((i) => i.present).length;
    const pct = items.length > 0 ? Math.round((hitCount / items.length) * 100) : 0;
    return { items, hitCount, total: items.length, pct };
  }, [data, roleProfile]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportBuilderPdf(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${data.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'resume'}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify('Resume PDF exported successfully.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeading
        index="04. Resume & Screening"
        title="Resume Builder & Live PDF Editor"
        subtitle={`Draft verified facts with real-time ${targetRole} keyword tracking, then export a Modern or Classic vector PDF.`}
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-black/15 dark:border-white/15">
              {(['modern', 'classic'] as const).map((tpl) => (
                <button
                  key={tpl}
                  onClick={() => setData((d) => ({ ...d, template: tpl }))}
                  className={`px-3.5 py-2 text-xs font-medium capitalize transition-colors ${
                    data.template === tpl
                      ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                      : 'text-[#585A60] dark:text-[#92959C]'
                  }`}
                >
                  {tpl}
                </button>
              ))}
            </div>
            <button
              disabled={exporting}
              onClick={handleExport}
              className="inline-flex items-center gap-2 whitespace-nowrap bg-[#D93800] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] disabled:opacity-50 dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export PDF'}
            </button>
          </div>
        }
      />

      {/* Live Target Role Keyword Tracker */}
      {keywordStatus.total > 0 && (
        <div className="border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#0E0F11]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                Live keyword check · {targetRole} core skills
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {keywordStatus.items.map((item) => (
                  <span
                    key={item.skill}
                    className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-medium ${
                      item.present
                        ? 'border-emerald-500/40 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300'
                        : 'border-black/15 text-[#585A60] dark:border-white/15 dark:text-[#92959C]'
                    }`}
                  >
                    {item.present && <Check className="h-3 w-3" />}
                    {item.skill}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                {keywordStatus.pct}%
              </p>
              <p className="font-mono text-[10px] text-[#585A60] dark:text-[#92959C]">
                {keywordStatus.hitCount}/{keywordStatus.total} covered
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Editor */}
        <div className="space-y-5 border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11] xl:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={data.fullName}
              onChange={(e) => setData((d) => ({ ...d, fullName: e.target.value }))}
              placeholder="Full name"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070708]"
            />
            <input
              value={data.headline}
              onChange={(e) => setData((d) => ({ ...d, headline: e.target.value }))}
              placeholder="Target headline"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070708]"
            />
            <input
              value={data.email}
              onChange={(e) => setData((d) => ({ ...d, email: e.target.value }))}
              placeholder="Email"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
            <input
              value={data.location}
              onChange={(e) => setData((d) => ({ ...d, location: e.target.value }))}
              placeholder="Location"
              className="border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Summary</label>
            <textarea
              rows={3}
              value={data.summary}
              onChange={(e) => setData((d) => ({ ...d, summary: e.target.value }))}
              className="mt-1 w-full border border-black/15 bg-[#FAF9F6] p-2.5 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Skills</label>
            <input
              value={data.skills}
              onChange={(e) => setData((d) => ({ ...d, skills: e.target.value }))}
              className="mt-1 w-full border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
          </div>

          {/* Experience */}
          <div className="space-y-3 border-t border-black/10 pt-4 dark:border-white/10">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Experience</span>
              <button
                onClick={() =>
                  setData((d) => ({
                    ...d,
                    experience: [...d.experience, { role: '', company: '', period: '', bullets: '' }],
                  }))
                }
                className="inline-flex items-center gap-1 font-mono text-xs text-[#D93800] dark:text-[#FF4F17]"
              >
                <Plus className="h-3.5 w-3.5" /> Add role
              </button>
            </div>
            {data.experience.map((exp, idx) => (
              <div key={idx} className="space-y-2 border border-black/10 p-3 dark:border-white/10">
                <div className="flex gap-2">
                  <input
                    value={exp.role}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        experience: d.experience.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it)),
                      }))
                    }
                    placeholder="Role title"
                    className="flex-1 border border-black/15 bg-[#FAF9F6] px-2 py-1 text-xs dark:border-white/15 dark:bg-[#070708]"
                  />
                  <input
                    value={exp.company}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        experience: d.experience.map((it, i) => (i === idx ? { ...it, company: e.target.value } : it)),
                      }))
                    }
                    placeholder="Company"
                    className="flex-1 border border-black/15 bg-[#FAF9F6] px-2 py-1 text-xs dark:border-white/15 dark:bg-[#070708]"
                  />
                  <button
                    onClick={() => setData((d) => ({ ...d, experience: d.experience.filter((_, i) => i !== idx) }))}
                    className="text-[#767980] hover:text-[#D93800]"
                    aria-label="Remove experience"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={exp.bullets}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      experience: d.experience.map((it, i) => (i === idx ? { ...it, bullets: e.target.value } : it)),
                    }))
                  }
                  placeholder="One bullet per line..."
                  className="w-full border border-black/15 bg-[#FAF9F6] p-2 text-xs dark:border-white/15 dark:bg-[#070708]"
                />
              </div>
            ))}
          </div>

          {/* Projects */}
          <div className="space-y-3 border-t border-black/10 pt-4 dark:border-white/10">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Projects</span>
              <button
                onClick={() =>
                  setData((d) => ({
                    ...d,
                    projects: [...d.projects, { name: '', stack: '', description: '' }],
                  }))
                }
                className="inline-flex items-center gap-1 font-mono text-xs text-[#D93800] dark:text-[#FF4F17]"
              >
                <Plus className="h-3.5 w-3.5" /> Add project
              </button>
            </div>
            {data.projects.map((p, idx) => (
              <div key={idx} className="space-y-2 border border-black/10 p-3 dark:border-white/10">
                <div className="flex gap-2">
                  <input
                    value={p.name}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        projects: d.projects.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)),
                      }))
                    }
                    placeholder="Project name"
                    className="flex-1 border border-black/15 bg-[#FAF9F6] px-2 py-1 text-xs dark:border-white/15 dark:bg-[#070708]"
                  />
                  <input
                    value={p.stack}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        projects: d.projects.map((it, i) => (i === idx ? { ...it, stack: e.target.value } : it)),
                      }))
                    }
                    placeholder="Stack (e.g. React · SQL)"
                    className="flex-1 border border-black/15 bg-[#FAF9F6] px-2 py-1 text-xs dark:border-white/15 dark:bg-[#070708]"
                  />
                  <button
                    onClick={() => setData((d) => ({ ...d, projects: d.projects.filter((_, i) => i !== idx) }))}
                    className="text-[#767980] hover:text-[#D93800]"
                    aria-label="Remove project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={p.description}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      projects: d.projects.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)),
                    }))
                  }
                  placeholder="Short verified outcome..."
                  className="w-full border border-black/15 bg-[#FAF9F6] p-2 text-xs dark:border-white/15 dark:bg-[#070708]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Education</label>
            <input
              value={data.education}
              onChange={(e) => setData((d) => ({ ...d, education: e.target.value }))}
              className="mt-1 w-full border border-black/15 bg-[#FAF9F6] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#070708]"
            />
          </div>
        </div>

        {/* Live Archival Paper Preview */}
        <div className="overflow-hidden border border-black/15 bg-white text-[#0C0C0D] shadow-xl xl:col-span-6">
          <div className={data.template === 'modern' ? 'bg-[#070708] px-8 py-7 text-[#F4F2EC]' : 'border-b border-[#0C0C0D] px-8 py-7 text-center'}>
            <p className="font-display text-2xl font-bold tracking-tight">{data.fullName || 'Your Name'}</p>
            <p className={`mt-1 text-xs ${data.template === 'modern' ? 'text-[#FF4F17]' : 'text-[#585A60]'}`}>
              {data.headline}
            </p>
            <p className={`mt-1.5 text-[11px] ${data.template === 'modern' ? 'text-[#C5C7CD]' : 'text-[#585A60]'}`}>
              {[data.email, data.phone, data.location].filter(Boolean).join('  ·  ')}
            </p>
          </div>

          <div className="space-y-5 p-8 text-xs leading-relaxed">
            {data.summary && (
              <div>
                <h3 className={`border-b pb-1 font-display text-[11px] font-bold uppercase tracking-wider ${data.template === 'modern' ? 'border-[#D4D2CC] text-[#D93800]' : 'border-[#0C0C0D] text-[#0C0C0D]'}`}>
                  Summary
                </h3>
                <p className="mt-1.5 text-[#383A40]">{data.summary}</p>
              </div>
            )}
            {data.skills && (
              <div>
                <h3 className={`border-b pb-1 font-display text-[11px] font-bold uppercase tracking-wider ${data.template === 'modern' ? 'border-[#D4D2CC] text-[#D93800]' : 'border-[#0C0C0D] text-[#0C0C0D]'}`}>
                  Skills
                </h3>
                <p className="mt-1.5 text-[#383A40]">{data.skills}</p>
              </div>
            )}
            {data.experience.length > 0 && (
              <div>
                <h3 className={`border-b pb-1 font-display text-[11px] font-bold uppercase tracking-wider ${data.template === 'modern' ? 'border-[#D4D2CC] text-[#D93800]' : 'border-[#0C0C0D] text-[#0C0C0D]'}`}>
                  Experience
                </h3>
                <div className="mt-2 space-y-3">
                  {data.experience.map((e, i) => (
                    <div key={i}>
                      <div className="font-semibold">
                        {e.role} {e.company ? `— ${e.company}` : ''}{' '}
                        {e.period && <span className="font-normal text-[#585A60]">({e.period})</span>}
                      </div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#585A60]">
                        {e.bullets
                          .split('\n')
                          .map((b) => b.trim())
                          .filter(Boolean)
                          .map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {data.projects.length > 0 && (
              <div>
                <h3 className={`border-b pb-1 font-display text-[11px] font-bold uppercase tracking-wider ${data.template === 'modern' ? 'border-[#D4D2CC] text-[#D93800]' : 'border-[#0C0C0D] text-[#0C0C0D]'}`}>
                  Projects
                </h3>
                <div className="mt-2 space-y-2">
                  {data.projects.map((p, i) => (
                    <div key={i}>
                      <span className="font-semibold">{p.name}</span>{' '}
                      <span className="text-[#D93800]">· {p.stack}</span>
                      <p className="text-[#585A60]">{p.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {data.education && (
              <div>
                <h3 className={`border-b pb-1 font-display text-[11px] font-bold uppercase tracking-wider ${data.template === 'modern' ? 'border-[#D4D2CC] text-[#D93800]' : 'border-[#0C0C0D] text-[#0C0C0D]'}`}>
                  Education
                </h3>
                <p className="mt-1.5 text-[#383A40]">{data.education}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
