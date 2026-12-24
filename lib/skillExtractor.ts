/** Module 3: dictionary-based technical & soft skill extraction and category grouping. */
import fs from 'node:fs';
import { parseCsv } from './csv.js';

export interface SkillRow {
  skill: string;
  category: string;
  kind: 'technical' | 'soft';
  aliases: string;
  weeks: number;
  hours: number;
  learning_topic: string;
  practice: string;
  milestone: string;
  resource_title: string;
  resource_url: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function loadSkillsCsv(skillsCsvPath: string): SkillRow[] {
  const raw = fs.readFileSync(skillsCsvPath, 'utf-8');
  return parseCsv(raw).map((r) => ({
    skill: r.skill,
    category: r.category,
    kind: r.kind === 'soft' ? 'soft' : 'technical',
    aliases: r.aliases ?? '',
    weeks: Number(r.weeks || 1),
    hours: Number(r.hours || 10),
    learning_topic: r.learning_topic ?? '',
    practice: r.practice ?? '',
    milestone: r.milestone ?? '',
    resource_title: r.resource_title ?? '',
    resource_url: r.resource_url ?? '',
  }));
}

export class SkillExtractor {
  public readonly rows: SkillRow[];
  public readonly category: Map<string, string>;
  public readonly kind: Map<string, 'technical' | 'soft'>;
  private readonly patterns: Array<[string, RegExp]>;

  constructor(skillsCsvPath: string) {
    this.rows = loadSkillsCsv(skillsCsvPath);
    this.category = new Map(this.rows.map((r) => [r.skill, r.category]));
    this.kind = new Map(this.rows.map((r) => [r.skill, r.kind]));
    this.patterns = this.rows.map((row) => {
      const aliasSet = new Set<string>([row.skill.toLowerCase()]);
      for (const a of row.aliases.split('|')) {
        const trimmed = a.trim().toLowerCase();
        if (trimmed) aliasSet.add(trimmed);
      }
      const alternatives = Array.from(aliasSet)
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp)
        .join('|');
      // Word-boundary style rules that also work for C++, C#, .NET:
      // 'java' must not match 'javascript', 'sql' must not match 'mysql' (handled by aliases)
      const re = new RegExp(`(?<![a-z0-9_])(?:${alternatives})(?![a-z0-9_+#])`, 'g');
      return [row.skill, re];
    });
  }

  /** Return {skill: number_of_mentions} for every dictionary skill found. */
  extract(cleanedText: string): Record<string, number> {
    const text = cleanedText.replace(/\s+/g, ' ');
    const found: Record<string, number> = {};
    for (const [skill, pattern] of this.patterns) {
      pattern.lastIndex = 0;
      const hits = text.match(pattern);
      if (hits && hits.length > 0) {
        found[skill] = hits.length;
      }
    }
    return found;
  }

  groupByCategory(skills: Record<string, number>): Record<string, string[]> {
    const groups: Record<string, string[]> = {};
    for (const skill of Object.keys(skills)) {
      const cat = this.category.get(skill) ?? 'Other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(skill);
    }
    return groups;
  }

  splitByKind(skills: Record<string, number>): { technical: string[]; soft: string[] } {
    const technical: string[] = [];
    const soft: string[] = [];
    for (const skill of Object.keys(skills)) {
      if (this.kind.get(skill) === 'soft') {
        soft.push(skill);
      } else {
        technical.push(skill);
      }
    }
    return { technical, soft };
  }
}
