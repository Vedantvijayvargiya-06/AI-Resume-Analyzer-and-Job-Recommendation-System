/** Module 5: resume <-> job-role matching + JD compatibility engine. */
import fs from 'node:fs';
import { parseCsv } from './csv.js';
import { loadSkillsCsv, type SkillExtractor } from './skillExtractor.js';
import { cleanText } from './textCleaner.js';

export const CORE_WEIGHT = 2;
export const OPTIONAL_WEIGHT = 1;
export const W_COVERAGE = 0.6;
export const W_COSINE = 0.4;

export interface RoleDefinition {
  core: string[];
  optional: string[];
  description: string;
}

export interface RoleScore {
  rank: number;
  role: string;
  description: string;
  score: number;
  coverage: number;
  cosine: number;
  evidence_ratio: number;
  matched_core: string[];
  matched_optional: string[];
  partial_skills: string[];
  missing_core: string[];
  missing_optional: string[];
  explanation: string;
  improvements: string[];
}

export interface JobDescriptionMatch {
  compatibility_score: number;
  coverage: number;
  cosine: number;
  label: string;
  required_skills: string[];
  preferred_skills: string[];
  matched_required: string[];
  matched_preferred: string[];
  missing_required: string[];
  missing_preferred: string[];
  partial_skills: string[];
  improvements: string[];
  checklist: string[];
}

export function slug(skill: string): string {
  const s = skill.toLowerCase().replaceAll('+', 'plus').replaceAll('#', 'sharp').replaceAll('.', 'dot');
  return s.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function splitSkills(value: string): string[] {
  return String(value ?? '')
    .split('|')
    .map((v) => v.trim())
    .filter((v) => v && v.toLowerCase() !== 'nan');
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Exact scikit-learn TfidfVectorizer (smooth_idf=true, l2 norm, fixed vocabulary). */
class TfidfVectorizer {
  private readonly vocabIndex: Map<string, number>;
  private readonly idf: Float64Array;

  constructor(vocab: string[], documents: string[]) {
    this.vocabIndex = new Map(vocab.map((tok, i) => [tok, i]));
    const nDocs = documents.length;
    const df = new Float64Array(vocab.length);

    for (const doc of documents) {
      const seen = new Set<number>();
      for (const tok of doc.split(/\s+/)) {
        const idx = this.vocabIndex.get(tok);
        if (idx !== undefined && !seen.has(idx)) {
          seen.add(idx);
          df[idx] += 1;
        }
      }
    }

    this.idf = new Float64Array(vocab.length);
    for (let i = 0; i < vocab.length; i++) {
      this.idf[i] = Math.log((1 + nDocs) / (1 + df[i])) + 1;
    }
  }

  transform(doc: string): Float64Array {
    const vec = new Float64Array(this.idf.length);
    for (const tok of doc.split(/\s+/)) {
      if (!tok) continue;
      const idx = this.vocabIndex.get(tok);
      if (idx !== undefined) {
        vec[idx] += 1;
      }
    }
    let normSq = 0;
    for (let i = 0; i < vec.length; i++) {
      if (vec[i] > 0) {
        vec[i] *= this.idf[i];
        normSq += vec[i] * vec[i];
      }
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (let i = 0; i < vec.length; i++) {
        vec[i] /= norm;
      }
    }
    return vec;
  }
}

function cosineSimilarity(a: Float64Array, b: Float64Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

export class JobMatcher {
  public readonly roles: Record<string, RoleDefinition>;
  private readonly vectorizer: TfidfVectorizer;

  constructor(rolesCsvPath: string, skillsCsvPath: string) {
    const rolesRows = parseCsv(fs.readFileSync(rolesCsvPath, 'utf-8'));
    const skills = loadSkillsCsv(skillsCsvPath).map((r) => r.skill);
    const skillSet = new Set(skills);
    const vocab = skills.map(slug);
    if (new Set(vocab).size !== vocab.length) {
      throw new Error('skill slugs must be unique');
    }

    this.roles = {};
    for (const r of rolesRows) {
      this.roles[r.role] = {
        core: splitSkills(r.core_skills),
        optional: splitSkills(r.optional_skills),
        description: r.description,
      };
    }

    for (const [name, rd] of Object.entries(this.roles)) {
      const unknown = [...rd.core, ...rd.optional].filter((s) => !skillSet.has(s));
      if (unknown.length > 0) {
        throw new Error(`${name}: skills not in dictionary: ${unknown.join(', ')}`);
      }
    }

    const roleDocs = Object.values(this.roles).map((rd) => JobMatcher.roleDoc(rd));
    this.vectorizer = new TfidfVectorizer(vocab, roleDocs);
  }

  private static roleDoc(rd: RoleDefinition): string {
    const coreTokens = rd.core.map(slug);
    const repeatedCore: string[] = [];
    for (let i = 0; i < CORE_WEIGHT; i++) {
      repeatedCore.push(...coreTokens);
    }
    const optTokens = rd.optional.map(slug);
    return [...repeatedCore, ...optTokens].join(' ');
  }

  scoreRole(
    foundSkills: Iterable<string>,
    roleDef: RoleDefinition,
    roleName = 'Custom',
    weakSkills: Set<string> = new Set()
  ): Omit<RoleScore, 'rank'> {
    const found = new Set(foundSkills);
    const { core, optional } = roleDef;
    const mc = core.filter((s) => found.has(s));
    const mo = optional.filter((s) => found.has(s));
    const matchedAll = [...mc, ...mo];
    const partial = matchedAll.filter((s) => weakSkills.has(s));
    const missingCore = core.filter((s) => !found.has(s));
    const missingOpt = optional.filter((s) => !found.has(s));

    const totalW = CORE_WEIGHT * core.length + OPTIONAL_WEIGHT * optional.length;
    const coverage = totalW > 0 ? (CORE_WEIGHT * mc.length + OPTIONAL_WEIGHT * mo.length) / totalW : 0;

    const resumeVec = this.vectorizer.transform(Array.from(found).map(slug).join(' '));
    const roleVec = this.vectorizer.transform(JobMatcher.roleDoc(roleDef));
    const cosine = cosineSimilarity(resumeVec, roleVec);
    const score = round1(100 * (W_COVERAGE * coverage + W_COSINE * cosine));
    const evidenceRatio =
      matchedAll.length > 0 ? round1((100 * (matchedAll.length - partial.length)) / matchedAll.length) : 0;

    const explanation =
      `Matches ${mc.length} of ${core.length} core skills and ${mo.length} of ${optional.length} optional skills. ` +
      `Baseline score combines 60% weighted coverage (${round1(100 * coverage)}%) and 40% TF-IDF cosine similarity (${round1(100 * cosine)}%).`;

    const improvements: string[] = [];
    if (missingCore.length > 0) {
      improvements.push(`Prioritize core gaps: ${missingCore.slice(0, 3).join(', ')}.`);
    }
    if (partial.length > 0) {
      improvements.push(`Back up listed skills with project evidence: ${partial.slice(0, 3).join(', ')}.`);
    }
    if (missingCore.length === 0 && missingOpt.length > 0) {
      improvements.push(`Differentiate with optional skills: ${missingOpt.slice(0, 3).join(', ')}.`);
    }
    if (improvements.length === 0) {
      improvements.push('All mapped skills are covered; highlight measurable project outcomes.');
    }

    return {
      role: roleName,
      description: roleDef.description,
      score,
      coverage: round1(100 * coverage),
      cosine: round1(100 * cosine),
      evidence_ratio: evidenceRatio,
      matched_core: mc,
      matched_optional: mo,
      partial_skills: partial,
      missing_core: missingCore,
      missing_optional: missingOpt,
      explanation,
      improvements,
    };
  }

  rankRoles(foundSkills: Iterable<string>, weakSkills: Iterable<string> = []): RoleScore[] {
    const weakSet = new Set(weakSkills);
    const rows = Object.entries(this.roles).map(([name, rd]) =>
      this.scoreRole(foundSkills, rd, name, weakSet)
    );
    rows.sort((a, b) => b.score - a.score || b.coverage - a.coverage || a.role.localeCompare(b.role));
    return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }

  topRoles(foundSkills: Iterable<string>, n = 5, weakSkills: Iterable<string> = []): RoleScore[] {
    return this.rankRoles(foundSkills, weakSkills).slice(0, n);
  }

  /** Compare a resume against a pasted or uploaded job description transparently. */
  matchJobDescription(
    foundSkills: Iterable<string>,
    weakSkills: Iterable<string>,
    jdText: string,
    extractor: SkillExtractor
  ): JobDescriptionMatch {
    const found = new Set(foundSkills);
    const weakSet = new Set(weakSkills);
    const lines = jdText.split(/\r?\n/);

    const reqLines: string[] = [];
    const prefLines: string[] = [];
    let mode: 'required' | 'preferred' = 'required';

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (/(preferred|nice to have|bonus|plus|desirable|optional)\b/.test(lower) && line.length < 80) {
        mode = 'preferred';
      } else if (/(required|requirements|must have|qualifications|what you bring|core)\b/.test(lower) && line.length < 80) {
        mode = 'required';
      }
      if (mode === 'preferred') {
        prefLines.push(line);
      } else {
        reqLines.push(line);
      }
    }

    const reqClean = cleanText(reqLines.join('\n'));
    const prefClean = cleanText(prefLines.join('\n'));
    const allClean = cleanText(jdText);

    const allJdSkills = Object.keys(extractor.extract(allClean));
    const reqSkillsSet = new Set(Object.keys(extractor.extract(reqClean)));
    const prefSkillsSet = new Set(
      Object.keys(extractor.extract(prefClean)).filter((s) => !reqSkillsSet.has(s))
    );

    // Ensure every detected JD skill appears in required or preferred
    for (const s of allJdSkills) {
      if (!reqSkillsSet.has(s) && !prefSkillsSet.has(s)) {
        reqSkillsSet.add(s);
      }
    }

    const requiredSkills = Array.from(reqSkillsSet);
    const preferredSkills = Array.from(prefSkillsSet);

    const scoreDef: RoleDefinition = {
      core: requiredSkills,
      optional: preferredSkills,
      description: 'Uploaded job description',
    };

    const scored = this.scoreRole(found, scoreDef, 'Job Description', weakSet);
    const checklist: string[] = [];
    if (scored.missing_core.length > 0) {
      checklist.push(
        `Study or highlight hands-on experience with missing required skills: ${scored.missing_core.slice(0, 5).join(', ')}.`
      );
    }
    if (scored.partial_skills.length > 0) {
      checklist.push(
        `Add a concrete project bullet demonstrating: ${scored.partial_skills.slice(0, 4).join(', ')}.`
      );
    }
    if (scored.missing_optional.length > 0) {
      checklist.push(
        `Review preferred bonus skills before interviewing: ${scored.missing_optional.slice(0, 4).join(', ')}.`
      );
    }
    checklist.push('Mirror exact technical terminology from the job posting where it accurately reflects your work.');
    checklist.push('Prepare one concrete STAR story (situation, action, result) for each top matched requirement.');

    return {
      compatibility_score: scored.score,
      coverage: scored.coverage,
      cosine: scored.cosine,
      label: scoreLabel(scored.score),
      required_skills: requiredSkills,
      preferred_skills: preferredSkills,
      matched_required: scored.matched_core,
      matched_preferred: scored.matched_optional,
      missing_required: scored.missing_core,
      missing_preferred: scored.missing_optional,
      partial_skills: scored.partial_skills,
      improvements: scored.improvements,
      checklist,
    };
  }
}

export function scoreLabel(score: number): string {
  if (score >= 75) return 'Strong match';
  if (score >= 50) return 'Moderate match - some gaps';
  return 'Developing - significant gaps';
}
