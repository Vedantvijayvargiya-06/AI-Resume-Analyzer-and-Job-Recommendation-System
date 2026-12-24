/** End-to-end analysis pipeline coordinating parsing, PII redaction, extraction, matching, roadmap & reports. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractText } from './resumeParser.js';
import {
  cleanText,
  detectAndRedactPersonalInfo,
  detectSections,
  findDuplicateLines,
  findVagueStatements,
  type PiiSummary,
} from './textCleaner.js';
import { SkillExtractor, loadSkillsCsv, type SkillRow } from './skillExtractor.js';
import { JobMatcher, scoreLabel, type RoleScore } from './jobMatcher.js';
import {
  analyzeResumeQuality,
  generateRoadmap,
  improvementTips,
  DISCLAIMER,
  type ResumeQualityReport,
  type RoadmapItem,
} from './roadmapGenerator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RELATIVE_DATA_DIR = path.resolve(__dirname, '..', 'data');
const DATA_DIR = fs.existsSync(RELATIVE_DATA_DIR)
  ? RELATIVE_DATA_DIR
  : path.join(process.cwd(), 'data');
const SKILLS_CSV = path.join(DATA_DIR, 'skill_dictionary.csv');
const ROLES_CSV = path.join(DATA_DIR, 'job_roles.csv');
const PROFILES_JSON = path.join(DATA_DIR, 'career_profiles.json');
const SAMPLES_JSON = path.join(DATA_DIR, 'sample_resumes.json');

export interface CareerProfileMeta {
  track: string;
  recommended_tools: string[];
  responsibilities: string[];
  prerequisites: string[];
  suggested_projects: string[];
  learning_resources: Array<{ title: string; url: string }>;
}

export interface FullRoleCatalogItem {
  role: string;
  description: string;
  core_skills: string[];
  optional_skills: string[];
  meta: CareerProfileMeta;
}

export interface SampleResumeMeta {
  id: string;
  label: string;
  targetRole: string;
  filename: string;
  text: string;
}

let cachedExtractor: SkillExtractor | null = null;
let cachedMatcher: JobMatcher | null = null;
let cachedSkillsRows: SkillRow[] | null = null;
let cachedProfiles: Record<string, CareerProfileMeta> | null = null;
let cachedSamples: SampleResumeMeta[] | null = null;

export function getExtractor(): SkillExtractor {
  if (!cachedExtractor) {
    cachedExtractor = new SkillExtractor(SKILLS_CSV);
  }
  return cachedExtractor;
}

export function getMatcher(): JobMatcher {
  if (!cachedMatcher) {
    cachedMatcher = new JobMatcher(ROLES_CSV, SKILLS_CSV);
  }
  return cachedMatcher;
}

export function getSkillsRows(): SkillRow[] {
  if (!cachedSkillsRows) {
    cachedSkillsRows = loadSkillsCsv(SKILLS_CSV);
  }
  return cachedSkillsRows;
}

export function getCareerProfiles(): Record<string, CareerProfileMeta> {
  if (!cachedProfiles) {
    cachedProfiles = JSON.parse(fs.readFileSync(PROFILES_JSON, 'utf-8'));
  }
  return cachedProfiles!;
}

export function getSampleResumes(): SampleResumeMeta[] {
  if (!cachedSamples) {
    cachedSamples = JSON.parse(fs.readFileSync(SAMPLES_JSON, 'utf-8'));
  }
  return cachedSamples!;
}

export function getRoleCatalog(): FullRoleCatalogItem[] {
  const matcher = getMatcher();
  const profiles = getCareerProfiles();
  return Object.entries(matcher.roles).map(([role, def]) => ({
    role,
    description: def.description,
    core_skills: def.core,
    optional_skills: def.optional,
    meta: profiles[role] ?? {
      track: 'Technology',
      recommended_tools: [],
      responsibilities: [],
      prerequisites: [],
      suggested_projects: [],
      learning_resources: [],
    },
  }));
}

export interface AnalysisResult {
  filename: string;
  preview_text: string;
  pii_redacted: PiiSummary;
  sections: Record<string, string>;
  found: Record<string, number>;
  technical_skills: string[];
  soft_skills: string[];
  by_category: Record<string, string[]>;
  weak: string[];
  ranking: RoleScore[];
  quality: ResumeQualityReport;
  analyzed_at: string;
}

export interface TargetAnalysis {
  role: string;
  score: number;
  coverage: number;
  cosine: number;
  evidence_ratio: number;
  label: string;
  explanation: string;
  matched: string[];
  matched_core: string[];
  matched_optional: string[];
  missing_core: string[];
  missing_optional: string[];
  weak: string[];
  roadmap: RoadmapItem[];
  tips: string[];
  total_roadmap_hours: number;
  meta: CareerProfileMeta;
}

export function analyzeText(rawText: string, filename = 'resume'): AnalysisResult {
  const ex = getExtractor();
  const matcher = getMatcher();
  const pii = detectAndRedactPersonalInfo(rawText);
  const clean = cleanText(rawText);
  const sections = detectSections(clean);
  const found = ex.extract(clean);
  const { technical, soft } = ex.splitByKind(found);

  const evidenceText = `${sections.projects ?? ''}\n${sections.experience ?? ''}`.trim();
  const evidenceSkills = evidenceText ? new Set(Object.keys(ex.extract(evidenceText))) : null;
  const weak = evidenceSkills
    ? Object.keys(found)
        .filter((s) => !evidenceSkills.has(s) && ex.kind.get(s) !== 'soft')
        .sort()
    : [];

  const duplicateLines = findDuplicateLines(rawText);
  const vagueStatements = findVagueStatements(rawText);
  const quality = analyzeResumeQuality(rawText, sections, found, weak, duplicateLines, vagueStatements);

  return {
    filename,
    preview_text: pii.text.trim().slice(0, 6000),
    pii_redacted: pii.summary,
    sections,
    found,
    technical_skills: technical,
    soft_skills: soft,
    by_category: ex.groupByCategory(found),
    weak,
    ranking: matcher.rankRoles(Object.keys(found), weak),
    quality,
    analyzed_at: new Date().toISOString(),
  };
}

export async function analyzeResume(buffer: Buffer, filename: string): Promise<AnalysisResult> {
  const raw = await extractText(buffer, filename);
  return analyzeText(raw, path.basename(filename));
}

export function targetAnalysis(
  result: AnalysisResult,
  role: string,
  maxRoadmapItems = 8
): TargetAnalysis {
  const row = result.ranking.find((r) => r.role === role);
  if (!row) {
    throw new Error(`Unknown role: ${role}`);
  }
  const roadmap = generateRoadmap(
    role,
    row.missing_core,
    row.missing_optional,
    getSkillsRows(),
    maxRoadmapItems
  );
  const roleSkills = new Set([...row.matched_core, ...row.matched_optional]);
  const weakForRole = result.weak.filter((s) => roleSkills.has(s));
  const tips = improvementTips(result.found, weakForRole, result.sections, row.missing_core);
  const profiles = getCareerProfiles();

  return {
    role,
    score: row.score,
    coverage: row.coverage,
    cosine: row.cosine,
    evidence_ratio: row.evidence_ratio,
    label: scoreLabel(row.score),
    explanation: row.explanation,
    matched: [...row.matched_core, ...row.matched_optional],
    matched_core: row.matched_core,
    matched_optional: row.matched_optional,
    missing_core: row.missing_core,
    missing_optional: row.missing_optional,
    weak: weakForRole,
    roadmap,
    tips,
    total_roadmap_hours: roadmap.reduce((acc, item) => acc + item.hours, 0),
    meta: profiles[role] ?? {
      track: 'Technology',
      recommended_tools: [],
      responsibilities: [],
      prerequisites: [],
      suggested_projects: [],
      learning_resources: [],
    },
  };
}

export function buildReportText(result: AnalysisResult, role: string): string {
  const t = targetAnalysis(result, role);
  const L: string[] = [
    'CAREERLENS AI - RESUME ANALYSIS REPORT',
    '='.repeat(48),
    `Resume file : ${result.filename}`,
    `Target Role : ${role}`,
    `Match Score : ${Math.round(t.score)}% (${t.label})`,
    `Breakdown   : Coverage ${t.coverage}% (60% weight) + TF-IDF Cosine ${t.cosine}% (40% weight)`,
    `Quality     : ${result.quality.overall_score}/100 (${result.quality.word_count} words)`,
    '',
    'Skills Found:',
  ];
  for (const [cat, skills] of Object.entries(result.by_category)) {
    L.push(`  [${cat}] ${skills.join(', ')}`);
  }
  L.push('', 'Skills matching target role:');
  for (const s of t.matched) L.push(`  - ${s}`);
  L.push('', 'Missing Skills (core):');
  L.push(...(t.missing_core.length > 0 ? t.missing_core.map((s) => `  - ${s}`) : ['  (none)']));
  L.push('Missing Skills (nice to have):');
  L.push(...(t.missing_optional.length > 0 ? t.missing_optional.map((s) => `  - ${s}`) : ['  (none)']));
  if (t.weak.length > 0) {
    L.push('', 'Needs project/experience evidence:');
    for (const s of t.weak) L.push(`  - ${s}`);
  }
  L.push('', 'Top 5 Recommended Roles:');
  for (const r of result.ranking.slice(0, 5)) {
    L.push(`  ${r.rank}. ${r.role} - ${r.score.toFixed(1)}%`);
  }
  L.push('', `Suggested Learning Roadmap (~${t.total_roadmap_hours} hrs):`);
  if (t.roadmap.length > 0) {
    for (const i of t.roadmap) {
      L.push(`  ${i.weeks} [${i.skill}, ${i.priority}]: ${i.topic} (Practice: ${i.practice})`);
    }
  } else {
    L.push('  No skill gaps found for mapped skills.');
  }
  L.push('', 'Resume Improvement Tips:');
  for (const tip of t.tips) L.push(`  - ${tip}`);
  L.push('', `NOTE: ${DISCLAIMER}`);
  return L.join('\n');
}
