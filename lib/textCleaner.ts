/** Module 2: text cleaning, PII redaction, section detection and content quality checks. */

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const URL_RE = /(https?:\/\/\S+|www\.\S+|\b(?:linkedin|github)\.com\/\S*)/gi;
const PHONE =
  /(?:\+\d{1,3}[\s-]?)?\b\d{5}[\s-]?\d{5}\b|\b\d{10}\b|\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g;
const PROTECTED =
  /\b(gender|sex|age|dob|date of birth|marital status|religion|nationality|caste|disability|father'?s name|mother'?s name)\b\s*[:\-\u2013]\s*[^\n|;,]*/gi;

const SECTION_HEADINGS: Record<string, Set<string>> = {
  summary: new Set([
    'summary',
    'profile',
    'objective',
    'career objective',
    'professional summary',
    'about me',
    'about',
  ]),
  skills: new Set([
    'skills',
    'technical skills',
    'key skills',
    'skill set',
    'core competencies',
    'technical proficiency',
    'skills summary',
    'soft skills',
    'tools and technologies',
  ]),
  education: new Set([
    'education',
    'academic background',
    'academic qualifications',
    'educational qualification',
    'qualifications',
  ]),
  projects: new Set([
    'projects',
    'academic projects',
    'personal projects',
    'key projects',
    'project work',
    'projects undertaken',
    'selected projects',
  ]),
  experience: new Set([
    'experience',
    'work experience',
    'professional experience',
    'internships',
    'internship',
    'internship experience',
    'employment history',
    'work history',
  ]),
  certifications: new Set([
    'certifications',
    'certificates',
    'licenses',
    'licenses and certifications',
    'courses',
    'training',
  ]),
  other: new Set(['achievements', 'awards', 'interests', 'hobbies', 'languages', 'references']),
};

const VAGUE_PHRASES = [
  { regex: /\bhelped\s+(?:the\s+)?(?:team|with)\b/i, suggestion: 'Specify your exact contribution instead of "helped".' },
  { regex: /\bworked\s+on\b/i, suggestion: 'Replace "worked on" with a concrete verb like "built", "designed" or "implemented".' },
  { regex: /\bresponsible\s+for\b/i, suggestion: 'State what you delivered rather than "responsible for".' },
  { regex: /\bassisted\s+with\b/i, suggestion: 'Clarify what you owned or shipped instead of "assisted with".' },
  { regex: /\bvarious\s+(?:tasks|projects|things)\b/i, suggestion: 'Replace "various tasks" with specific tools or outcomes.' },
  { regex: /\bgood\s+knowledge\s+of\b/i, suggestion: 'Demonstrate proficiency through a project rather than "good knowledge of".' },
  { regex: /\bfamiliar\s+with\b/i, suggestion: 'Show hands-on usage context instead of "familiar with".' },
  { regex: /\bteam\s+player\b/i, suggestion: 'Back up "team player" with a concrete collaboration example.' },
  { regex: /\bhard\s*working\b/i, suggestion: 'Show reliability with measurable delivery outcomes instead of generic traits.' },
];

export interface PiiSummary {
  emailsRedacted: number;
  phonesRedacted: number;
  urlsRedacted: number;
  protectedFieldsRedacted: number;
}

export function detectAndRedactPersonalInfo(text: string): { text: string; summary: PiiSummary } {
  const emails = text.match(EMAIL) ?? [];
  const urls = text.match(URL_RE) ?? [];
  const phones = text.match(PHONE) ?? [];
  const protectedHits = text.match(PROTECTED) ?? [];

  let out = text;
  for (const pattern of [EMAIL, URL_RE, PHONE, PROTECTED]) {
    out = out.replace(pattern, ' ');
  }

  return {
    text: out,
    summary: {
      emailsRedacted: emails.length,
      phonesRedacted: phones.length,
      urlsRedacted: urls.length,
      protectedFieldsRedacted: protectedHits.length,
    },
  };
}

export function redactPersonalInfo(text: string): string {
  return detectAndRedactPersonalInfo(text).text;
}

/** Lower-case, remove symbols/extra spaces but KEEP C++, C#, .NET, CI/CD, scikit-learn, node.js. */
export function cleanText(text: string): string {
  let out = redactPersonalInfo(text).toLowerCase();
  out = out.replace(/[^a-z0-9+#.\-/\n\s]/g, ' ');
  out = out.replace(/[.\-/]+(?=\s|$)/g, ' ');
  out = out.replace(/(?:(?<=\s)|^)[\-/]+(?=\S)/gm, ' ');
  out = out.replace(/[ \t]+/g, ' ');
  out = out.replace(/\n\s*\n+/g, '\n');
  return out
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

/** Split a cleaned resume into summary / skills / education / projects / experience / certifications. */
export function detectSections(cleanedText: string): Record<string, string> {
  const lookup = new Map<string, string>();
  for (const [sec, heads] of Object.entries(SECTION_HEADINGS)) {
    for (const h of heads) {
      lookup.set(h, sec);
    }
  }
  const sections: Record<string, string> = {};
  let current: string | null = null;
  for (const line of cleanedText.split('\n')) {
    const key = line.replace(/[^a-z ]/g, '').trim();
    if (lookup.has(key)) {
      current = lookup.get(key)!;
      if (current !== 'other' && !(current in sections)) {
        sections[current] = '';
      }
      continue;
    }
    if (current && current !== 'other') {
      sections[current] = ((sections[current] ?? '') + '\n' + line).trim();
    }
  }
  // Remove empty detected headings so downstream checks stay accurate.
  for (const key of Object.keys(sections)) {
    if (!sections[key].trim()) {
      delete sections[key];
    }
  }
  return sections;
}

export function findDuplicateLines(rawText: string): string[] {
  const seen = new Map<string, { raw: string; count: number }>();
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim().replace(/^[-•*]\s*/, '');
    if (trimmed.length < 28) continue;
    const norm = trimmed.toLowerCase().replace(/\s+/g, ' ');
    const entry = seen.get(norm);
    if (entry) {
      entry.count += 1;
    } else {
      seen.set(norm, { raw: trimmed, count: 1 });
    }
  }
  return Array.from(seen.values())
    .filter((v) => v.count > 1)
    .map((v) => v.raw)
    .slice(0, 8);
}

export interface VagueFinding {
  line: string;
  suggestion: string;
}

export function findVagueStatements(rawText: string): VagueFinding[] {
  const findings: VagueFinding[] = [];
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^[-•*]\s*/, '');
    if (line.length < 15 || line.length > 220) continue;
    for (const rule of VAGUE_PHRASES) {
      if (rule.regex.test(line)) {
        findings.push({ line, suggestion: rule.suggestion });
        break;
      }
    }
    if (findings.length >= 6) break;
  }
  return findings;
}
