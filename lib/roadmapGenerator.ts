/** Module 6: role-specific learning roadmap, resume quality audit and improvement tips. */
import type { SkillRow } from './skillExtractor.js';
import type { VagueFinding } from './textCleaner.js';

export const DISCLAIMER =
  'Match scores are automated ESTIMATES for learning guidance only — they are not recruiter decisions or hiring probabilities. ' +
  'A missing keyword does not always mean missing ability. Personal attributes such as gender, age, religion, nationality, marital status, ' +
  'photograph and disability are never used in scoring.';

export interface RoadmapItem {
  id: string;
  weeks: string;
  skill: string;
  priority: 'Core' | 'Nice to have';
  hours: number;
  topic: string;
  practice: string;
  milestone: string;
  resource_title: string;
  resource_url: string;
}

export interface ResumeQualityReport {
  overall_score: number;
  word_count: number;
  detected_sections: string[];
  missing_sections: string[];
  duplicate_lines: string[];
  vague_statements: VagueFinding[];
  section_feedback: Array<{ section: string; status: 'present' | 'missing'; feedback: string }>;
}

const EXPECTED_SECTIONS: Array<{ key: string; label: string; tip: string }> = [
  { key: 'summary', label: 'Summary', tip: 'Add a concise 2-3 sentence summary aligned with your target role.' },
  { key: 'skills', label: 'Skills', tip: 'Add a clearly titled Technical Skills section grouped by category.' },
  { key: 'experience', label: 'Experience', tip: 'Include internships, freelance work, volunteering or open-source roles.' },
  { key: 'projects', label: 'Projects', tip: 'Showcase 2-3 projects naming the problem, tools used and measurable result.' },
  { key: 'education', label: 'Education', tip: 'Include degree, major, institution and graduation year.' },
  { key: 'certifications', label: 'Certifications', tip: 'List verified courses or certifications relevant to your track.' },
];

/** Core gaps first, then optional ones. Returns week-wise learning items with resources & milestones. */
export function generateRoadmap(
  role: string,
  missingCore: string[],
  missingOptional: string[],
  skillsRows: SkillRow[],
  maxItems = 8
): RoadmapItem[] {
  const info = new Map(skillsRows.map((r) => [r.skill, r]));
  const items: RoadmapItem[] = [];
  let week = 1;

  const combined: Array<[string, 'Core' | 'Nice to have']> = [
    ...missingCore.map((s): [string, 'Core'] => [s, 'Core']),
    ...missingOptional.map((s): [string, 'Nice to have'] => [s, 'Nice to have']),
  ];

  for (const [skill, priority] of combined) {
    if (items.length >= maxItems) break;
    const row = info.get(skill);
    if (!row) continue;
    const weeks = Math.max(1, Math.trunc(row.weeks));
    const label = weeks === 1 ? `Week ${week}` : `Weeks ${week}-${week + weeks - 1}`;
    const safeRole = role.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const safeSkill = skill.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    items.push({
      id: `${safeRole}__${safeSkill}`,
      weeks: label,
      skill,
      priority,
      hours: row.hours || weeks * 8,
      topic: row.learning_topic,
      practice: row.practice,
      milestone: row.milestone || `Apply ${skill} inside a small portfolio project`,
      resource_title: row.resource_title || `${skill} Official Docs`,
      resource_url: row.resource_url || '',
    });
    week += weeks;
  }

  return items;
}

export function improvementTips(
  found: Record<string, number>,
  weak: string[],
  sections: Record<string, string>,
  roleMissingCore: string[]
): string[] {
  const tips: string[] = [];
  const foundCount = Object.keys(found).length;
  if (foundCount < 10) {
    tips.push(`Add a clear 'Technical Skills' section — only ${foundCount} recognised skills were found.`);
  }
  const hasSections = Object.keys(sections).length > 0;
  if (hasSections && !('projects' in sections)) {
    tips.push("Add a 'Projects' section describing what you built and which tools you used.");
  }
  if (hasSections && !('experience' in sections)) {
    tips.push("Add internships, freelance work or open-source contributions under 'Experience'.");
  }
  if (weak.length > 0) {
    tips.push(
      `These skills are listed without project/experience evidence: ${weak
        .slice(0, 8)
        .join(', ')}. Show them inside a concrete project or role.`
    );
  }
  if (roleMissingCore.length > 0) {
    tips.push(
      `For your target role, build one focused project demonstrating: ${roleMissingCore.slice(0, 4).join(', ')}.`
    );
  }
  if (tips.length === 0) {
    tips.push('Your resume covers the target role well. Strengthen bullets with measurable outcomes (latency, accuracy, users).');
  }
  return tips;
}

export function analyzeResumeQuality(
  rawText: string,
  sections: Record<string, string>,
  found: Record<string, number>,
  weak: string[],
  duplicateLines: string[],
  vagueStatements: VagueFinding[]
): ResumeQualityReport {
  const words = rawText.trim().split(/\s+/).filter(Boolean).length;
  const detectedSections: string[] = [];
  const missingSections: string[] = [];
  const sectionFeedback: ResumeQualityReport['section_feedback'] = [];

  for (const spec of EXPECTED_SECTIONS) {
    if (spec.key in sections) {
      detectedSections.push(spec.label);
      const len = sections[spec.key].trim().split(/\s+/).filter(Boolean).length;
      sectionFeedback.push({
        section: spec.label,
        status: 'present',
        feedback:
          len < 12
            ? `${spec.label} section looks brief (${len} words). Consider expanding with specifics.`
            : `${spec.label} section detected (${len} words).`,
      });
    } else {
      missingSections.push(spec.label);
      sectionFeedback.push({
        section: spec.label,
        status: 'missing',
        feedback: spec.tip,
      });
    }
  }

  // Transparent deterministic rubric (max 100)
  let score = 0;
  // Section coverage: up to 40 pts
  score += Math.round((detectedSections.length / EXPECTED_SECTIONS.length) * 40);
  // Word length appropriateness (180–900 words ideal): up to 20 pts
  if (words >= 180 && words <= 900) score += 20;
  else if (words >= 100 && words <= 1200) score += 12;
  else score += 6;
  // Recognized skill breadth: up to 25 pts
  const skillCount = Object.keys(found).length;
  score += Math.min(25, Math.round(skillCount * 1.8));
  // Evidence bonus minus clarity penalties: up to 15 pts
  let clarity = 15;
  clarity -= Math.min(6, weak.length);
  clarity -= Math.min(5, duplicateLines.length * 2);
  clarity -= Math.min(4, vagueStatements.length);
  score += Math.max(0, clarity);

  return {
    overall_score: Math.min(100, Math.max(0, score)),
    word_count: words,
    detected_sections: detectedSections,
    missing_sections: missingSections,
    duplicate_lines: duplicateLines,
    vague_statements: vagueStatements,
    section_feedback: sectionFeedback,
  };
}
