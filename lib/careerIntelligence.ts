/** Advanced career intelligence engine powering ATS Simulation, Readiness Radar,
 *  Version Comparison, Project Recommendations, Career Graph, Demand Explorer & Interview Bank. */
import type { AnalysisResult } from './pipeline.js';
import { getCareerProfiles, getExtractor, getMatcher } from './pipeline.js';
import { cleanText } from './textCleaner.js';

export interface AtsCheckItem {
  id: string;
  category: 'Formatting' | 'Sections' | 'Keywords' | 'Readability' | 'Impact';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface AtsSimulationResult {
  overall_score: number;
  label: string;
  keyword_coverage: number;
  section_score: number;
  readability_score: number;
  formatting_score: number;
  impact_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  action_verb_count: number;
  quantified_bullets: number;
  checks: AtsCheckItem[];
  disclaimer: string;
}

const STRONG_ACTION_VERBS = [
  'built', 'designed', 'developed', 'engineered', 'implemented', 'optimized',
  'automated', 'reduced', 'improved', 'increased', 'launched', 'deployed',
  'architected', 'delivered', 'analyzed', 'trained', 'validated', 'led',
  'created', 'migrated', 'integrated', 'streamlined', 'resolved', 'documented',
];

export function simulateAts(
  result: AnalysisResult,
  targetRole: string,
  optionalJdText?: string
): AtsSimulationResult {
  const matcher = getMatcher();
  const extractor = getExtractor();
  const raw = result.preview_text;
  const lower = raw.toLowerCase();
  const words = result.quality.word_count;
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => /^[-•*]\s+/.test(l));

  // Action verbs & quantified impact
  const actionVerbCount = STRONG_ACTION_VERBS.filter((v) =>
    new RegExp(`\\b${v}\\b`, 'i').test(lower)
  ).length;
  const quantifiedBullets = lines.filter((l) =>
    /\b\d+(?:\.\d+)?(?:\s*%|\s*\+|\s*x|\s*k|\s*m|\s*ms|\s*s|\s*hrs?|\s*users?|\s*rows?)\b/i.test(l)
  ).length;

  // Keywords target (JD if supplied, otherwise target role)
  let targetKeywords: string[] = [];
  if (optionalJdText && optionalJdText.trim().length >= 25) {
    const jdClean = cleanText(optionalJdText);
    targetKeywords = Object.keys(extractor.extract(jdClean));
  } else {
    const roleDef = matcher.roles[targetRole];
    if (roleDef) {
      targetKeywords = [...roleDef.core, ...roleDef.optional];
    }
  }
  const foundSet = new Set(Object.keys(result.found));
  const matchedKeywords = targetKeywords.filter((k) => foundSet.has(k));
  const missingKeywords = targetKeywords.filter((k) => !foundSet.has(k));
  const keywordCoverage =
    targetKeywords.length > 0
      ? Math.round((matchedKeywords.length / targetKeywords.length) * 100)
      : Math.min(100, foundSet.size * 8);

  // Sections score
  const requiredSections = ['Summary', 'Skills', 'Experience', 'Projects', 'Education'];
  const presentReq = requiredSections.filter((s) => result.quality.detected_sections.includes(s));
  const sectionScore = Math.round((presentReq.length / requiredSections.length) * 100);

  // Formatting score
  let formattingScore = 100;
  if (words < 140) formattingScore -= 25;
  else if (words > 1200) formattingScore -= 15;
  if (result.quality.duplicate_lines.length > 0) formattingScore -= 15;
  if (raw.includes('\uFFFD')) formattingScore -= 25;
  if (bulletLines.length < 2) formattingScore -= 10;
  formattingScore = Math.max(20, formattingScore);

  // Readability score
  const sentences = raw.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 5);
  const avgWordsPerSentence =
    sentences.length > 0 ? Math.round(words / sentences.length) : words;
  let readabilityScore = 90;
  if (avgWordsPerSentence > 30) readabilityScore -= 20;
  if (result.quality.vague_statements.length >= 2) readabilityScore -= 15;
  if (result.quality.vague_statements.length >= 4) readabilityScore -= 10;
  readabilityScore = Math.max(25, Math.min(100, readabilityScore));

  // Impact score
  const impactScore = Math.min(
    100,
    Math.round(Math.min(50, actionVerbCount * 7) + Math.min(50, quantifiedBullets * 18))
  );

  const overall = Math.round(
    keywordCoverage * 0.35 +
      sectionScore * 0.25 +
      formattingScore * 0.15 +
      readabilityScore * 0.1 +
      impactScore * 0.15
  );

  const checks: AtsCheckItem[] = [
    {
      id: 'keywords',
      category: 'Keywords',
      label: optionalJdText ? 'Job description keyword coverage' : `${targetRole} keyword coverage`,
      status: keywordCoverage >= 70 ? 'pass' : keywordCoverage >= 45 ? 'warn' : 'fail',
      detail: `${matchedKeywords.length} of ${targetKeywords.length} tracked keywords matched (${keywordCoverage}%).`,
    },
    {
      id: 'sections',
      category: 'Sections',
      label: 'Standard ATS section headings',
      status: presentReq.length >= 4 ? 'pass' : presentReq.length >= 3 ? 'warn' : 'fail',
      detail: `Detected ${presentReq.length}/${requiredSections.length} standard headings (${presentReq.join(', ') || 'none'}).`,
    },
    {
      id: 'length',
      category: 'Formatting',
      label: 'Optimal resume length',
      status: words >= 180 && words <= 900 ? 'pass' : words >= 100 && words <= 1200 ? 'warn' : 'fail',
      detail: `${words} readable words detected (sweet spot: 180–900 words for 1–2 pages).`,
    },
    {
      id: 'encoding',
      category: 'Formatting',
      label: 'Clean machine-readable text',
      status: raw.includes('\uFFFD') ? 'fail' : 'pass',
      detail: raw.includes('\uFFFD')
        ? 'Replacement characters detected; re-export PDF using standard fonts.'
        : 'All parsed characters decoded cleanly without garbled glyphs.',
    },
    {
      id: 'duplicates',
      category: 'Formatting',
      label: 'No duplicated lines',
      status: result.quality.duplicate_lines.length === 0 ? 'pass' : 'warn',
      detail:
        result.quality.duplicate_lines.length === 0
          ? 'Zero repeated bullet lines detected.'
          : `${result.quality.duplicate_lines.length} repeated line(s) found — consolidate duplicate content.`,
    },
    {
      id: 'verbs',
      category: 'Readability',
      label: 'Strong action verbs',
      status: actionVerbCount >= 5 ? 'pass' : actionVerbCount >= 2 ? 'warn' : 'fail',
      detail: `${actionVerbCount} distinct action verbs detected (aim for 5+ across bullets).`,
    },
    {
      id: 'metrics',
      category: 'Impact',
      label: 'Quantified outcomes & metrics',
      status: quantifiedBullets >= 3 ? 'pass' : quantifiedBullets >= 1 ? 'warn' : 'fail',
      detail: `${quantifiedBullets} line(s) include measurable numbers/units (e.g., %, k, ms, users).`,
    },
    {
      id: 'vague',
      category: 'Readability',
      label: 'Clear, specific phrasing',
      status: result.quality.vague_statements.length === 0 ? 'pass' : result.quality.vague_statements.length <= 2 ? 'warn' : 'fail',
      detail:
        result.quality.vague_statements.length === 0
          ? 'No common vague opener phrases flagged.'
          : `${result.quality.vague_statements.length} vague phrase(s) flagged for sharper phrasing.`,
    },
  ];

  const label =
    overall >= 78
      ? 'High compatibility estimate'
      : overall >= 58
        ? 'Moderate compatibility — refine gaps'
        : 'Needs optimization before applying';

  return {
    overall_score: overall,
    label,
    keyword_coverage: keywordCoverage,
    section_score: sectionScore,
    readability_score: readabilityScore,
    formatting_score: formattingScore,
    impact_score: impactScore,
    matched_keywords: matchedKeywords,
    missing_keywords: missingKeywords,
    action_verb_count: actionVerbCount,
    quantified_bullets: quantifiedBullets,
    checks,
    disclaimer:
      'ATS compatibility scores are automated heuristic estimates for learning guidance only — they do not guarantee passing any employer’s real screening system.',
  };
}

export interface RadarAxis {
  axis: string;
  score: number;
  explanation: string;
}

export function computeReadinessRadar(
  result: AnalysisResult,
  targetRole: string
): { axes: RadarAxis[]; disclaimer: string } {
  const roleRow = result.ranking.find((r) => r.role === targetRole) ?? result.ranking[0];
  const techCount = result.technical_skills.length;
  const softSet = new Set(result.soft_skills.map((s) => s.toLowerCase()));
  const textLower = result.preview_text.toLowerCase();

  const hasSection = (key: string) => Boolean(result.sections[key]?.trim());
  const sectionWords = (key: string) =>
    (result.sections[key] ?? '').trim().split(/\s+/).filter(Boolean).length;

  const techScore = Math.min(100, Math.round((techCount / 14) * 100));
  const commScore = Math.min(
    100,
    Math.round(
      (softSet.has('communication') || softSet.has('technical writing') ? 55 : 28) +
        (hasSection('summary') ? 25 : 0) +
        (result.quality.vague_statements.length === 0 ? 20 : 8)
    )
  );
  const problemScore = Math.min(
    100,
    Math.round(
      (softSet.has('problem solving') ? 45 : 20) +
        (/\b(debug|optimiz|reduc|resolv|improv|benchmark|test)\w*\b/i.test(textLower) ? 35 : 10) +
        Math.min(20, result.technical_skills.length * 2)
    )
  );
  const projectScore = hasSection('projects')
    ? Math.min(100, 45 + Math.round((sectionWords('projects') / 75) * 55))
    : 18;
  const expScore = hasSection('experience')
    ? Math.min(100, 45 + Math.round((sectionWords('experience') / 85) * 55))
    : 20;
  const eduScore = hasSection('education')
    ? hasSection('certifications')
      ? 92
      : 74
    : hasSection('certifications')
      ? 55
      : 22;
  const roleAlignment = roleRow ? Math.round(roleRow.score) : 0;

  return {
    axes: [
      {
        axis: 'Technical Skills',
        score: techScore,
        explanation: `${techCount} technical dictionary skills detected (scaled relative to 14+).`,
      },
      {
        axis: 'Communication',
        score: commScore,
        explanation: 'Reflects detected summary section, writing clarity, and communication/docs skills.',
      },
      {
        axis: 'Problem Solving',
        score: problemScore,
        explanation: 'Derived from analytical keywords, optimization evidence, and technical breadth.',
      },
      {
        axis: 'Projects',
        score: projectScore,
        explanation: hasSection('projects')
          ? `Projects section present (${sectionWords('projects')} words).`
          : 'No dedicated Projects section detected.',
      },
      {
        axis: 'Experience',
        score: expScore,
        explanation: hasSection('experience')
          ? `Experience section present (${sectionWords('experience')} words).`
          : 'No Experience or Internship section detected.',
      },
      {
        axis: 'Education',
        score: eduScore,
        explanation: `${hasSection('education') ? 'Education found' : 'Education missing'} · ${
          hasSection('certifications') ? 'Certifications found' : 'No certifications section'
        }.`,
      },
      {
        axis: 'Role Alignment',
        score: roleAlignment,
        explanation: `Baseline TF-IDF + weighted coverage score against ${targetRole}.`,
      },
    ],
    disclaimer:
      'These 7 axes are transparent heuristic indicators derived solely from your resume text — not objective measurements of personal ability.',
  };
}

export interface VersionComparisonResult {
  fileA: string;
  fileB: string;
  added_skills: string[];
  removed_skills: string[];
  common_skills: string[];
  added_sections: string[];
  removed_sections: string[];
  quality_a: number;
  quality_b: number;
  quality_delta: number;
  words_a: number;
  words_b: number;
  words_delta: number;
  role_deltas: Array<{
    role: string;
    score_a: number;
    score_b: number;
    delta: number;
  }>;
}

export function compareResumeVersions(
  resultA: AnalysisResult,
  resultB: AnalysisResult
): VersionComparisonResult {
  const skillsA = new Set(Object.keys(resultA.found));
  const skillsB = new Set(Object.keys(resultB.found));
  const added = Array.from(skillsB).filter((s) => !skillsA.has(s)).sort();
  const removed = Array.from(skillsA).filter((s) => !skillsB.has(s)).sort();
  const common = Array.from(skillsB).filter((s) => skillsA.has(s)).sort();

  const secA = new Set(resultA.quality.detected_sections);
  const secB = new Set(resultB.quality.detected_sections);
  const addedSec = Array.from(secB).filter((s) => !secA.has(s));
  const removedSec = Array.from(secA).filter((s) => !secB.has(s));

  const mapA = new Map(resultA.ranking.map((r) => [r.role, r.score]));
  const roleDeltas = resultB.ranking
    .map((rb) => {
      const sa = mapA.get(rb.role) ?? 0;
      return {
        role: rb.role,
        score_a: sa,
        score_b: rb.score,
        delta: Math.round((rb.score - sa) * 10) / 10,
      };
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    fileA: resultA.filename,
    fileB: resultB.filename,
    added_skills: added,
    removed_skills: removed,
    common_skills: common,
    added_sections: addedSec,
    removed_sections: removedSec,
    quality_a: resultA.quality.overall_score,
    quality_b: resultB.quality.overall_score,
    quality_delta: resultB.quality.overall_score - resultA.quality.overall_score,
    words_a: resultA.quality.word_count,
    words_b: resultB.quality.word_count,
    words_delta: resultB.quality.word_count - resultA.quality.word_count,
    role_deltas: roleDeltas,
  };
}

export interface ProjectRecommendation {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  technologies: string[];
  features: string[];
  learning_outcomes: string[];
  milestones: string[];
  github_deliverables: string[];
  addresses_missing: string[];
}

export function recommendProjects(
  targetRole: string,
  foundSkills: string[],
  missingCore: string[],
  level: 'Beginner' | 'Intermediate' | 'Advanced'
): ProjectRecommendation[] {
  const profiles = getCareerProfiles();
  const matcher = getMatcher();
  const meta = profiles[targetRole];
  const roleDef = matcher.roles[targetRole];
  const missingSet = new Set(missingCore);
  const baseTech = (missingCore.length > 0 ? missingCore : roleDef?.core ?? []).slice(0, 4);
  const knownTech = foundSkills.slice(0, 3);
  const mergedTech = Array.from(new Set([...baseTech, ...knownTech])).slice(0, 5);

  const suggested = meta?.suggested_projects ?? [];
  const projects: ProjectRecommendation[] = [
    {
      id: 'proj-primary',
      title: suggested[0] ?? `${targetRole} Core Capstone`,
      difficulty: level,
      description: `Targeted portfolio build designed to close your highest-priority gaps for ${targetRole} while reusing skills you already have.`,
      technologies: mergedTech,
      features: [
        'Clean modular architecture with strict input validation',
        'Automated tests covering happy path and edge cases',
        'Interactive demo or reproducible CLI/API output',
        'Clear README explaining trade-offs and measured benchmarks',
      ],
      learning_outcomes: [
        `Hands-on fluency with ${baseTech.slice(0, 3).join(', ') || targetRole}`,
        'Demonstrating end-to-end engineering ownership on a resume',
        'Documenting measurable latency, accuracy or reliability results',
      ],
      milestones: [
        'Week 1: Define scope, schema, and minimal working prototype',
        'Week 2: Implement core feature pipeline and error handling',
        'Week 3: Add tests, performance measurements, and polish README',
      ],
      github_deliverables: [
        'Clean commit history with feature branch PRs',
        'Architecture diagram & setup instructions in README.md',
        'Unit/integration test suite passing locally or in CI',
      ],
      addresses_missing: baseTech.filter((t) => missingSet.has(t)),
    },
    {
      id: 'proj-secondary',
      title: suggested[1] ?? `${targetRole} Evaluation & Monitoring Tool`,
      difficulty: level === 'Beginner' ? 'Intermediate' : level,
      description: `Build a focused companion project showcasing reliability, debugging, and real-world observability aligned with ${targetRole}.`,
      technologies: Array.from(
        new Set([...(roleDef?.optional.slice(0, 3) ?? []), ...baseTech.slice(0, 2)])
      ).slice(0, 5),
      features: [
        'Structured logging, error diagnostics, and exportable summary reports',
        'Repeatable sample dataset so reviewers can run it in under 2 minutes',
        'Comparison benchmarks documenting before/after improvements',
      ],
      learning_outcomes: [
        'Production-minded validation and quality metrics',
        'Turning ambiguous problems into structured, testable deliverables',
      ],
      milestones: [
        'Milestone 1: Build sample data loader and baseline runner',
        'Milestone 2: Add scoring, visual diagnostics, and exports',
        'Milestone 3: Record a 2-minute walkthrough demo',
      ],
      github_deliverables: [
        'Dockerfile or single-command reproducible run script',
        'Example output screenshots & benchmark table',
      ],
      addresses_missing: (roleDef?.optional ?? []).filter((t) => !new Set(foundSkills).has(t)).slice(0, 3),
    },
  ];

  if (missingCore.length >= 2) {
    projects.push({
      id: 'proj-gap-sprint',
      title: `Focused Skill-Bridge Lab: ${missingCore.slice(0, 2).join(' + ')}`,
      difficulty: 'Beginner',
      description: `A tight 1-week hands-on lab built specifically to turn your missing core skills (${missingCore.slice(0, 2).join(', ')}) into verified GitHub proof.`,
      technologies: missingCore.slice(0, 3),
      features: [
        'Single focused use-case demonstrating core fundamentals cleanly',
        'Inline comments documenting key concepts and pitfalls',
        'Small test script verifying correctness on edge cases',
      ],
      learning_outcomes: [
        `Practical comfort explaining ${missingCore.slice(0, 2).join(' and ')} in interviews`,
        'Concrete project link to move listed skills into evidenced skills',
      ],
      milestones: [
        'Day 1–2: Complete official quickstart and small exercises',
        'Day 3–5: Build and document the mini-lab',
        'Day 6–7: Add tests and summarize lessons learned',
      ],
      github_deliverables: ['Minimal runnable repo', 'Short technical write-up / ADR'],
      addresses_missing: missingCore.slice(0, 2),
    });
  }

  return projects;
}

export interface CareerGraphNode {
  id: string;
  role: string;
  track: string;
  x: number;
  y: number;
  coreCount: number;
}

export interface CareerGraphEdge {
  from: string;
  to: string;
  bridgeSkills: string[];
}

export function getCareerPathGraph(): { nodes: CareerGraphNode[]; edges: CareerGraphEdge[] } {
  const matcher = getMatcher();
  const profiles = getCareerProfiles();
  const layout: Record<string, [number, number]> = {
    'Business Analyst': [110, 90],
    'Data Analyst': [280, 90],
    'Database Administrator': [280, 220],
    'Data Scientist': [470, 90],
    'Machine Learning Engineer': [660, 90],
    'AI Engineer': [830, 120],
    'Python Developer': [280, 330],
    'Frontend Developer': [110, 420],
    'Full Stack Developer': [280, 440],
    'Backend Developer': [470, 330],
    'Software Engineer': [660, 330],
    'QA Engineer': [470, 450],
    'DevOps Engineer': [660, 220],
    'Cloud Engineer': [830, 260],
    'Cybersecurity Analyst': [830, 400],
  };

  const pairs: Array<[string, string]> = [
    ['Business Analyst', 'Data Analyst'],
    ['Data Analyst', 'Data Scientist'],
    ['Data Scientist', 'Machine Learning Engineer'],
    ['Machine Learning Engineer', 'AI Engineer'],
    ['Data Analyst', 'Database Administrator'],
    ['Python Developer', 'Backend Developer'],
    ['Python Developer', 'Data Scientist'],
    ['Python Developer', 'AI Engineer'],
    ['Frontend Developer', 'Full Stack Developer'],
    ['Full Stack Developer', 'Backend Developer'],
    ['Full Stack Developer', 'Software Engineer'],
    ['Backend Developer', 'Software Engineer'],
    ['Backend Developer', 'DevOps Engineer'],
    ['Software Engineer', 'Cloud Engineer'],
    ['DevOps Engineer', 'Cloud Engineer'],
    ['Cloud Engineer', 'Cybersecurity Analyst'],
    ['QA Engineer', 'Full Stack Developer'],
    ['QA Engineer', 'DevOps Engineer'],
    ['Database Administrator', 'Backend Developer'],
  ];

  const nodes: CareerGraphNode[] = Object.keys(matcher.roles).map((role) => {
    const [x, y] = layout[role] ?? [400, 250];
    return {
      id: role,
      role,
      track: profiles[role]?.track ?? 'Technology',
      x,
      y,
      coreCount: matcher.roles[role].core.length,
    };
  });

  const edges: CareerGraphEdge[] = pairs
    .filter(([a, b]) => matcher.roles[a] && matcher.roles[b])
    .map(([from, to]) => {
      const fromSet = new Set([...matcher.roles[from].core, ...matcher.roles[from].optional]);
      const bridgeSkills = matcher.roles[to].core.filter((s) => !fromSet.has(s)).slice(0, 4);
      return { from, to, bridgeSkills };
    });

  return { nodes, edges };
}

export interface RoleBenchmark {
  role: string;
  track: string;
  entry_range_usd: string;
  mid_range_usd: string;
  senior_range_usd: string;
  progression: string;
  note: string;
}

export function getSalaryAndDemandExplorer(): {
  skillDemand: Array<{ skill: string; roleCount: number; coreCount: number }>;
  benchmarks: RoleBenchmark[];
  sourceNote: string;
} {
  const matcher = getMatcher();
  const counts = new Map<string, { roleCount: number; coreCount: number }>();
  for (const rd of Object.values(matcher.roles)) {
    const seen = new Set<string>();
    for (const s of rd.core) {
      const cur = counts.get(s) ?? { roleCount: 0, coreCount: 0 };
      cur.coreCount += 1;
      if (!seen.has(s)) {
        cur.roleCount += 1;
        seen.add(s);
      }
      counts.set(s, cur);
    }
    for (const s of rd.optional) {
      if (!seen.has(s)) {
        const cur = counts.get(s) ?? { roleCount: 0, coreCount: 0 };
        cur.roleCount += 1;
        counts.set(s, cur);
        seen.add(s);
      }
    }
  }

  const skillDemand = Array.from(counts.entries())
    .map(([skill, v]) => ({ skill, ...v }))
    .sort((a, b) => b.roleCount - a.roleCount || b.coreCount - a.coreCount)
    .slice(0, 14);

  // Explicitly labeled illustrative US-market estimate ranges — NOT live feed or guaranteed pay.
  const benchmarks: RoleBenchmark[] = [
    { role: 'Business Analyst', track: 'Data & Analytics', entry_range_usd: '$60k–$80k', mid_range_usd: '$80k–$110k', senior_range_usd: '$110k–$145k', progression: 'Junior BA → Senior BA → Product Manager', note: 'Illustrative estimate' },
    { role: 'Data Analyst', track: 'Data & Analytics', entry_range_usd: '$60k–$82k', mid_range_usd: '$82k–$112k', senior_range_usd: '$112k–$148k', progression: 'Analyst → Senior Analyst → Analytics Lead / DS', note: 'Illustrative estimate' },
    { role: 'Database Administrator', track: 'Data & Analytics', entry_range_usd: '$68k–$90k', mid_range_usd: '$90k–$122k', senior_range_usd: '$122k–$160k', progression: 'DBA → Senior DBA → Data Platform Architect', note: 'Illustrative estimate' },
    { role: 'Data Scientist', track: 'Data & Analytics', entry_range_usd: '$80k–$108k', mid_range_usd: '$108k–$148k', senior_range_usd: '$148k–$195k', progression: 'DS → Senior DS → Staff DS / ML Lead', note: 'Illustrative estimate' },
    { role: 'Machine Learning Engineer', track: 'AI & ML', entry_range_usd: '$90k–$122k', mid_range_usd: '$122k–$168k', senior_range_usd: '$168k–$220k', progression: 'MLE → Senior MLE → Staff ML Architect', note: 'Illustrative estimate' },
    { role: 'AI Engineer', track: 'AI & ML', entry_range_usd: '$92k–$128k', mid_range_usd: '$128k–$175k', senior_range_usd: '$175k–$230k', progression: 'AI Eng → Applied AI Lead → Principal AI Architect', note: 'Illustrative estimate' },
    { role: 'Python Developer', track: 'Software Engineering', entry_range_usd: '$68k–$92k', mid_range_usd: '$92k–$128k', senior_range_usd: '$128k–$168k', progression: 'Python Dev → Backend Eng → Tech Lead', note: 'Illustrative estimate' },
    { role: 'Frontend Developer', track: 'Software Engineering', entry_range_usd: '$68k–$94k', mid_range_usd: '$94k–$130k', senior_range_usd: '$130k–$172k', progression: 'Frontend Dev → Senior UI Eng → Staff Frontend', note: 'Illustrative estimate' },
    { role: 'Full Stack Developer', track: 'Software Engineering', entry_range_usd: '$72k–$98k', mid_range_usd: '$98k–$138k', senior_range_usd: '$138k–$182k', progression: 'Full Stack → Senior Eng → Engineering Manager', note: 'Illustrative estimate' },
    { role: 'Backend Developer', track: 'Software Engineering', entry_range_usd: '$75k–$102k', mid_range_usd: '$102k–$142k', senior_range_usd: '$142k–$188k', progression: 'Backend Eng → Staff Eng → Principal Architect', note: 'Illustrative estimate' },
    { role: 'Software Engineer', track: 'Software Engineering', entry_range_usd: '$78k–$106k', mid_range_usd: '$106k–$146k', senior_range_usd: '$146k–$195k', progression: 'SWE → Senior SWE → Staff / Principal SWE', note: 'Illustrative estimate' },
    { role: 'QA Engineer', track: 'Software Engineering', entry_range_usd: '$58k–$80k', mid_range_usd: '$80k–$110k', senior_range_usd: '$110k–$142k', progression: 'QA → SDET → Quality Engineering Lead', note: 'Illustrative estimate' },
    { role: 'DevOps Engineer', track: 'Cloud & Security', entry_range_usd: '$80k–$108k', mid_range_usd: '$108k–$146k', senior_range_usd: '$146k–$190k', progression: 'DevOps → Senior SRE → Platform Lead', note: 'Illustrative estimate' },
    { role: 'Cloud Engineer', track: 'Cloud & Security', entry_range_usd: '$82k–$112k', mid_range_usd: '$112k–$150k', senior_range_usd: '$150k–$198k', progression: 'Cloud Eng → Senior Cloud → Cloud Architect', note: 'Illustrative estimate' },
    { role: 'Cybersecurity Analyst', track: 'Cloud & Security', entry_range_usd: '$68k–$94k', mid_range_usd: '$94k–$130k', senior_range_usd: '$130k–$174k', progression: 'SOC Analyst → Security Eng → Security Architect', note: 'Illustrative estimate' },
  ];

  return {
    skillDemand,
    benchmarks,
    sourceNote:
      'Skill demand counts are calculated directly from the 15 role definitions in data/job_roles.csv. Compensation bands are illustrative, estimated reference ranges only — actual pay varies widely by country, city, company stage, and experience.',
  };
}

export interface InterviewQuestion {
  id: string;
  category: 'Technical' | 'Behavioral' | 'HR' | 'Coding';
  question: string;
  focus: string;
}

export function getInterviewQuestionBank(role: string): InterviewQuestion[] {
  const matcher = getMatcher();
  const def = matcher.roles[role];
  const core1 = def?.core[0] ?? 'Python';
  const core2 = def?.core[1] ?? 'SQL';
  const core3 = def?.core[2] ?? 'Git';

  return [
    {
      id: 'tech-1',
      category: 'Technical',
      question: `Walk through how you used ${core1} and ${core2} together in a project, including the key trade-offs you made.`,
      focus: `${core1}, ${core2}, architectural trade-offs`,
    },
    {
      id: 'tech-2',
      category: 'Technical',
      question: `How do you debug, test, and verify reliability when working with ${core3} in a ${role} workflow?`,
      focus: `${core3}, testing, reliability`,
    },
    {
      id: 'coding-1',
      category: 'Coding',
      question: `Write or describe an algorithm to deduplicate incoming records efficiently while preserving order, and state its time/space complexity.`,
      focus: 'Hash sets, complexity analysis, edge cases',
    },
    {
      id: 'beh-1',
      category: 'Behavioral',
      question: 'Tell me about a time a project requirement changed unexpectedly. How did you adapt and communicate with your team?',
      focus: 'STAR structure, adaptability, clear communication',
    },
    {
      id: 'hr-1',
      category: 'HR',
      question: `Why are you targeting the ${role} path, and which skill gap are you actively closing right now?`,
      focus: 'Self-awareness, motivation, concrete learning plan',
    },
  ];
}
