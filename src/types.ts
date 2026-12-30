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

export interface SampleResumeSummary {
  id: string;
  label: string;
  targetRole: string;
  filename: string;
}

export interface RoleCatalogResponse {
  roles: FullRoleCatalogItem[];
  skillCount: number;
  categoryCount: number;
  categories: string[];
  samples: SampleResumeSummary[];
  disclaimer: string;
  aiConfigured: boolean;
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

export interface PiiSummary {
  emailsRedacted: number;
  phonesRedacted: number;
  urlsRedacted: number;
  protectedFieldsRedacted: number;
}

export interface VagueFinding {
  line: string;
  suggestion: string;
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

export interface AiEnvelope<T> {
  source: 'gemini' | 'rule-based-fallback';
  model: string | null;
  notice?: string;
  outOfScope?: boolean;
  data: T;
}

export interface ResumeFeedbackPayload {
  summary: string;
  actionVerbSuggestions: Array<{ weakPhrase: string; strongerAlternatives: string[] }>;
  rewrittenBullets: Array<{ original: string; suggestedWording: string; note: string }>;
  keywordSuggestions: string[];
  sectionAdvice: Array<{ section: string; advice: string }>;
}

export interface JdInsightPayload {
  roleSummary: string;
  fitObservations: string[];
  interviewFocusAreas: string[];
  tailoringSuggestions: string[];
}

export interface RoadmapCoachPayload {
  strategyOverview: string;
  priorityExplanation: Array<{ skill: string; whyItMatters: string }>;
  capstoneIdea: string;
}

export interface InterviewEvalPayload {
  clarity: number;
  technicalDepth: number;
  structure: number;
  strengths: string[];
  improvements: string[];
  followUpQuestion: string;
  summary: string;
}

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

export interface RadarAxis {
  axis: string;
  score: number;
  explanation: string;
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
  role_deltas: Array<{ role: string; score_a: number; score_b: number; delta: number }>;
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

export interface RoleBenchmark {
  role: string;
  track: string;
  entry_range_usd: string;
  mid_range_usd: string;
  senior_range_usd: string;
  progression: string;
  note: string;
}

export interface InterviewQuestion {
  id: string;
  category: 'Technical' | 'Behavioral' | 'HR' | 'Coding';
  question: string;
  focus: string;
}

export interface IntelligenceMetaResponse {
  graph: { nodes: CareerGraphNode[]; edges: CareerGraphEdge[] };
  explorer: {
    skillDemand: Array<{ skill: string; roleCount: number; coreCount: number }>;
    benchmarks: RoleBenchmark[];
    sourceNote: string;
  };
  questions: InterviewQuestion[];
}

export interface HistoryEntry {
  id: string;
  filename: string;
  topRole: string;
  topScore: number;
  skillCount: number;
  qualityScore: number;
  analyzedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'gemini' | 'rule-based-fallback';
  notice?: string;
  isError?: boolean;
  outOfScope?: boolean;
}

export interface BuilderResumeData {
  template: 'modern' | 'classic';
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string;
  experience: Array<{ role: string; company: string; period: string; bullets: string }>;
  projects: Array<{ name: string; stack: string; description: string }>;
  education: string;
}

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interviewing' | 'Offer' | 'Archived';

export interface ApplicationEntry {
  id: string;
  company: string;
  role: string;
  location: string;
  status: ApplicationStatus;
  matchEstimate?: number;
  url?: string;
  nextAction?: string;
  notes?: string;
  updatedAt: string;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'radar'
  | 'analyzer'
  | 'ats'
  | 'compare'
  | 'roles'
  | 'paths'
  | 'jd-matcher'
  | 'skill-gap'
  | 'roadmap'
  | 'projects'
  | 'explorer'
  | 'copilot'
  | 'interview'
  | 'builder'
  | 'tracker'
  | 'assistant'
  | 'report';
