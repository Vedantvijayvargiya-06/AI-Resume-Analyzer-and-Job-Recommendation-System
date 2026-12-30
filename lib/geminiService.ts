/** Server-side Google Gemini API integration with strict PII redaction, Zod validation & honest fallbacks. */
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { redactPersonalInfo } from './textCleaner.js';

const MODEL = 'gemini-helium';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

const FeedbackSchema = z.object({
  summary: z.string(),
  actionVerbSuggestions: z.array(
    z.object({
      weakPhrase: z.string(),
      strongerAlternatives: z.array(z.string()),
    })
  ),
  rewrittenBullets: z.array(
    z.object({
      original: z.string(),
      suggestedWording: z.string(),
      note: z.string(),
    })
  ),
  keywordSuggestions: z.array(z.string()),
  sectionAdvice: z.array(
    z.object({
      section: z.string(),
      advice: z.string(),
    })
  ),
});

export type ResumeFeedbackPayload = z.infer<typeof FeedbackSchema>;

const JdInsightSchema = z.object({
  roleSummary: z.string(),
  fitObservations: z.array(z.string()),
  interviewFocusAreas: z.array(z.string()),
  tailoringSuggestions: z.array(z.string()),
});

export type JdInsightPayload = z.infer<typeof JdInsightSchema>;

const RoadmapCoachSchema = z.object({
  strategyOverview: z.string(),
  priorityExplanation: z.array(
    z.object({
      skill: z.string(),
      whyItMatters: z.string(),
    })
  ),
  capstoneIdea: z.string(),
});

export type RoadmapCoachPayload = z.infer<typeof RoadmapCoachSchema>;

const InterviewEvalSchema = z.object({
  clarity: z.number().min(0).max(100),
  technicalDepth: z.number().min(0).max(100),
  structure: z.number().min(0).max(100),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  followUpQuestion: z.string(),
  summary: z.string(),
});

export type InterviewEvalPayload = z.infer<typeof InterviewEvalSchema>;

export interface CopilotReplyPayload {
  reply: string;
}

export interface AiEnvelope<T> {
  source: 'gemini' | 'rule-based-fallback';
  model: string | null;
  notice?: string;
  outOfScope?: boolean;
  data: T;
}

export const COPILOT_SCOPE_MESSAGE =
  'You can only ask questions related to your resume, careers, skills, interviews, or how CareerLens AI works.';

const STRONG_CAREER_ANCHORS =
  /\b(resume|cv|careerlens|ats|job\s*description|jd\s*matcher|skill\s*gap|roadmap|portfolio|interview|recruiter|hiring|cover\s*letter|career\s*path|career\s*radar|resume\s*builder|resume\s*analyzer|version\s*compare|application\s*tracker|learning\s*hub|project\s*engine|interview\s*studio|writing\s*review|copilot|career\s*explorer|naukri|placement)\b/i;

const OFF_TOPIC_PATTERNS =
  /\b(weather|mausam|rain|temperature|forecast|recipe|cook(?:ing)?|biryani|pizza|pasta|burger|chai|maggi|khana|movie|film|netflix|web\s*series|bollywood|hollywood|song|lyrics|singer|actor|actress|cricket|ipl|football|soccer|fifa|world\s*cup|virat|dhoni|rohit|messi|ronaldo|joke|funny|meme|shayari|poem|poetry|horoscope|astrology|zodiac|rashifal|love\s+life|girlfriend|boyfriend|dating|relationship|marriage|shaadi|doctor|medicine|symptom|disease|diet|weight\s*loss|gym|workout|politics|election|minister|president|modi|trump|biden|parliament|crypto|bitcoin|ethereum|stock\s*market|nifty|sensex|trading|betting|dream11|minecraft|gta|valorant|pubg|bgmi|capital\s+of|who\s+is\s+the\s+pm|who\s+won|translate\s+this|essay\s+on|solve\s+this\s+equation|homework|math\s+problem)\b/i;

const DOMAIN_KEYWORDS =
  /\b(resume|resumes|cv|career|careers|job|jobs|role|roles|position|skill|skills|gap|gaps|missing|weak|evidence|interview|interviews|roadmap|roadmaps|learning|learn|study|course|courses|resource|resources|milestone|milestones|project|projects|capstone|portfolio|github|linkedin|ats|match|matches|matching|jd|description|requirement|requirements|qualification|qualifications|salary|compensation|pay|benchmark|demand|path|paths|track|switch|pivot|transition|fresher|intern|internship|junior|senior|entry|mid-level|naukri|placement|campus|hire|hiring|recruiter|employer|company|apply|application|applications|tracker|pipeline|offer|cover\s*letter|networking|referral|bullet|bullets|summary|headline|section|sections|education|certification|certifications|experience|rewrite|improve|improvement|feedback|evaluate|evaluation|action\s*verb|metric|metrics|quantif\w*|keyword|keywords|upload|parse|extract|pdf|docx|txt|report|export|builder|template|compare|version|diff|quality|score|scores|tf-idf|cosine|coverage|radar|constellation|readiness|star|behavioral|hr|technical|system\s*design|dsa|algorithm|coding|mock|prep|prepare|clarity|depth|structure|careerlens|copilot|assistant|dashboard|analyzer|simulator|matcher|explorer|studio|hub|engine|app|website|platform|feature|features|tool|tools|guide|getting\s*started|how\s+to\s+use|this\s+app|your\s+app|is\s+app|apne\s+app|yeh\s+app|kaise\s+use|kaam|mera\s+resume|mere\s+skills|privacy|pii|redact|redaction|localstorage|theme|dark|light|command\s*palette|shortcut|sample|samples|history|free|gemini|fallback|api|error|bug|python|sql|java|javascript|typescript|react|node|docker|kubernetes|aws|azure|gcp|git|ci\/cd|fastapi|django|flask|postgres\w*|mysql|mongodb|redis|pandas|numpy|scikit|pytorch|tensorflow|machine\s*learning|ml|data\s*scien\w*|data\s*analy\w*|business\s*analy\w*|frontend|backend|full\s*stack|software\s*eng\w*|devops|cloud|cybersecurity|qa\s*eng\w*|dba|database\s*admin\w*)\b/i;

const SHORT_FOLLOW_UP =
  /^(tell me more|more details?|explain(?: that| more)?|why\??|how\??|give (?:me )?an? example|examples?\??|elaborate|continue|what else\??|which one(?: first)?\??|next step\??|can you expand|aur batao|aur detail|example do|samjhao)\s*[.!?]*$/i;

export function isCopilotQuestionAllowed(
  question: string,
  hasPriorContext = false
): boolean {
  const q = question.trim();
  if (!q) return false;

  const hasStrongAnchor = STRONG_CAREER_ANCHORS.test(q);
  if (OFF_TOPIC_PATTERNS.test(q) && !hasStrongAnchor) {
    return false;
  }
  if (hasStrongAnchor || DOMAIN_KEYWORDS.test(q)) {
    return true;
  }
  if (hasPriorContext && q.split(/\s+/).length <= 6 && SHORT_FOLLOW_UP.test(q)) {
    return true;
  }
  return false;
}

const GEMINI_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number = GEMINI_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Gemini API request timed out.')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function parseJsonLoose(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function classifyGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/timed out|ETIMEDOUT|AbortError/i.test(msg)) {
    return 'Gemini took too long to respond. Showing deterministic rule-based guidance instead.';
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID|INVALID_ARGUMENT/i.test(msg)) {
    return 'Gemini API rejected the request. Check that GEMINI_API_KEY is valid in your server environment.';
  }
  if (/429|RESOURCE_EXHAUSTED|quota|rate/i.test(msg)) {
    return 'Gemini API rate limit or quota reached. Showing deterministic rule-based guidance instead.';
  }
  return 'Gemini API is currently unavailable. Showing deterministic rule-based guidance instead.';
}

function buildFallbackFeedback(
  snippet: string,
  targetRole: string,
  missingCore: string[]
): ResumeFeedbackPayload {
  const lines = snippet
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
    .filter((l) => l.length > 18)
    .slice(0, 3);

  const rewrittenBullets = lines.map((original) => {
    let improved = original;
    if (/^helped\b/i.test(improved)) improved = improved.replace(/^helped\b/i, 'Contributed to');
    else if (/^worked on\b/i.test(improved)) improved = improved.replace(/^worked on\b/i, 'Built and iterated on');
    else if (/^responsible for\b/i.test(improved)) improved = improved.replace(/^responsible for\b/i, 'Owned and delivered');
    else if (/^assisted with\b/i.test(improved)) improved = improved.replace(/^assisted with\b/i, 'Supported delivery of');
    return {
      original,
      suggestedWording: improved,
      note: 'Suggested phrasing keeps your original facts intact — add your own verified metric (e.g., time saved, accuracy or scale).',
    };
  });

  return {
    summary: `Rule-based review for ${targetRole}: replace vague openers with direct action verbs and verify that your projects demonstrate the missing core skills listed below.`,
    actionVerbSuggestions: [
      { weakPhrase: 'Worked on', strongerAlternatives: ['Built', 'Implemented', 'Engineered'] },
      { weakPhrase: 'Helped with', strongerAlternatives: ['Delivered', 'Automated', 'Co-authored'] },
      { weakPhrase: 'Responsible for', strongerAlternatives: ['Maintained', 'Designed', 'Owned'] },
    ],
    rewrittenBullets,
    keywordSuggestions: missingCore.slice(0, 6),
    sectionAdvice: [
      {
        section: 'Projects',
        advice: 'Use a Problem -> Tools -> Verified Outcome structure for each project bullet.',
      },
      {
        section: 'Experience',
        advice: 'Start bullets with strong past-tense verbs and reference only tools you genuinely used.',
      },
    ],
  };
}

export async function generateResumeFeedback(params: {
  text: string;
  targetRole: string;
  missingCore: string[];
  weakSkills: string[];
}): Promise<AiEnvelope<ResumeFeedbackPayload>> {
  const safeText = redactPersonalInfo(params.text).slice(0, 6000);
  const client = getClient();

  if (!client) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice:
        'GEMINI_API_KEY is not configured on the server. Returning structured rule-based resume feedback instead.',
      data: buildFallbackFeedback(safeText, params.targetRole, params.missingCore),
    };
  }

  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'You are a careful, honest career writing coach. Redacted resume text is supplied below. ' +
          'STRICT RULES: Never invent experience, degrees, employers, metrics, projects or certifications not present in the input. ' +
          'Clearly distinguish suggested wording from verified facts. Return concise, practical JSON matching the requested schema.',
      input:
        `Target role: ${params.targetRole}\n` +
        `Missing core skills for context (do NOT claim the candidate has them): ${params.missingCore.join(', ') || 'none'}\n` +
        `Skills listed without project evidence: ${params.weakSkills.join(', ') || 'none'}\n\n` +
        `Candidate text (personal info redacted):\n${safeText}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            actionVerbSuggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  weakPhrase: { type: 'string' },
                  strongerAlternatives: { type: 'array', items: { type: 'string' } },
                },
                required: ['weakPhrase', 'strongerAlternatives'],
              },
            },
            rewrittenBullets: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  suggestedWording: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['original', 'suggestedWording', 'note'],
              },
            },
            keywordSuggestions: { type: 'array', items: { type: 'string' } },
            sectionAdvice: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  section: { type: 'string' },
                  advice: { type: 'string' },
                },
                required: ['section', 'advice'],
              },
            },
          },
          required: [
            'summary',
            'actionVerbSuggestions',
            'rewrittenBullets',
            'keywordSuggestions',
            'sectionAdvice',
          ],
        },
      },
      })
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty response from Gemini.');
    return {
      source: 'gemini',
      model: MODEL,
      data: FeedbackSchema.parse(parseJsonLoose(rawJson)),
    };
  } catch (err) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: classifyGeminiError(err),
      data: buildFallbackFeedback(safeText, params.targetRole, params.missingCore),
    };
  }
}

export async function generateJdInsights(params: {
  jdText: string;
  matchedRequired: string[];
  missingRequired: string[];
  compatibilityScore: number;
}): Promise<AiEnvelope<JdInsightPayload>> {
  const client = getClient();
  const fallback: JdInsightPayload = {
    roleSummary: `Transparent baseline alignment is ${Math.round(params.compatibilityScore)}% based on skill-dictionary overlap and TF-IDF similarity.`,
    fitObservations: [
      params.matchedRequired.length > 0
        ? `Matched required skills include: ${params.matchedRequired.slice(0, 6).join(', ')}.`
        : 'No required dictionary skills overlapped directly — review terminology carefully.',
      params.missingRequired.length > 0
        ? `Primary gaps to address: ${params.missingRequired.slice(0, 5).join(', ')}.`
        : 'All extracted required skills were found on the resume.',
    ],
    interviewFocusAreas:
      params.matchedRequired.length > 0
        ? params.matchedRequired.slice(0, 4).map((s) => `Prepare a concrete project walkthrough demonstrating ${s}.`)
        : ['Clarify core role requirements and prepare examples of transferable problem solving.'],
    tailoringSuggestions: [
      'Highlight verified experience that directly answers the top requirements near the top of your resume.',
      'Only add keywords you can explain comfortably in a technical interview.',
    ],
  };

  if (!client) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: 'GEMINI_API_KEY is not configured. Showing deterministic JD comparison notes.',
      data: fallback,
    };
  }

  try {
    const safeJd = redactPersonalInfo(params.jdText).slice(0, 5000);
    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'You are a careful hiring-readiness advisor. Analyze the job description and deterministic skill overlap. ' +
          'Never invent candidate qualifications or guarantee hiring outcomes. Return valid JSON matching the schema.',
      input:
        `Matched required skills: ${params.matchedRequired.join(', ') || 'none'}\n` +
        `Missing required skills: ${params.missingRequired.join(', ') || 'none'}\n` +
        `Compatibility estimate: ${params.compatibilityScore}%\n\n` +
        `Job description:\n${safeJd}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            roleSummary: { type: 'string' },
            fitObservations: { type: 'array', items: { type: 'string' } },
            interviewFocusAreas: { type: 'array', items: { type: 'string' } },
            tailoringSuggestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['roleSummary', 'fitObservations', 'interviewFocusAreas', 'tailoringSuggestions'],
        },
      },
      })
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty response from Gemini.');
    return {
      source: 'gemini',
      model: MODEL,
      data: JdInsightSchema.parse(parseJsonLoose(rawJson)),
    };
  } catch (err) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: classifyGeminiError(err),
      data: fallback,
    };
  }
}

export async function generateRoadmapExplanation(params: {
  role: string;
  missingSkills: string[];
}): Promise<AiEnvelope<RoadmapCoachPayload>> {
  const client = getClient();
  const skills = params.missingSkills.slice(0, 5);
  const fallback: RoadmapCoachPayload = {
    strategyOverview: `Focus on closing core skill gaps for ${params.role} sequentially, pairing each week of study with a small verifiable project artifact.`,
    priorityExplanation: skills.map((skill) => ({
      skill,
      whyItMatters: `Listed as a high-priority competency in the ${params.role} profile dataset.`,
    })),
    capstoneIdea: `Build one focused ${params.role} portfolio project combining ${skills.slice(0, 3).join(', ') || 'your strongest core skills'} with clear documentation and tests.`,
  };

  if (!client || skills.length === 0) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: !client ? 'GEMINI_API_KEY is not configured. Showing deterministic roadmap guidance.' : undefined,
      data: fallback,
    };
  }

  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'You are a practical technical mentor. Explain why these missing skills matter for the target role and propose one realistic portfolio capstone project. Never guarantee employment.',
      input: `Target role: ${params.role}\nMissing skills to learn: ${skills.join(', ')}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            strategyOverview: { type: 'string' },
            priorityExplanation: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  whyItMatters: { type: 'string' },
                },
                required: ['skill', 'whyItMatters'],
              },
            },
            capstoneIdea: { type: 'string' },
          },
          required: ['strategyOverview', 'priorityExplanation', 'capstoneIdea'],
        },
      },
      })
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty response from Gemini.');
    return {
      source: 'gemini',
      model: MODEL,
      data: RoadmapCoachSchema.parse(parseJsonLoose(rawJson)),
    };
  } catch (err) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: classifyGeminiError(err),
      data: fallback,
    };
  }
}

export async function chatWithCopilot(params: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  resumeContext: {
    targetRole: string;
    topRoles: Array<{ role: string; score: number }>;
    skills: string[];
    missingCore: string[];
    weakSkills: string[];
    qualityScore?: number;
  } | null;
}): Promise<AiEnvelope<CopilotReplyPayload>> {
  const safeQ = redactPersonalInfo(params.question).slice(0, 1500);
  const ctx = params.resumeContext;

  // Enforce strict topic validation before hitting Gemini or deterministic fallbacks
  const hasPriorValidHistory = params.history.some((m) => m.role === 'assistant');
  if (!isCopilotQuestionAllowed(safeQ, hasPriorValidHistory)) {
    return {
      source: 'rule-based-fallback',
      model: null,
      outOfScope: true,
      notice: 'Off-topic question blocked — ask about resumes, careers, or CareerLens AI.',
      data: { reply: COPILOT_SCOPE_MESSAGE },
    };
  }

  const buildFallbackReply = (): string => {
    const q = safeQ.toLowerCase();
    if (!ctx) {
      return [
        `### Getting Started`,
        `Upload a PDF or DOCX resume (or pick one of the **4 synthetic samples**) in **Resume Analyzer** so I can personalize answers using your actual skills and gaps.`,
        ``,
        `Meanwhile, here is a general roadmap tip:`,
        `- Pick one target role from our **15 Career Profiles**`,
        `- Build 2 focused projects with clean READMEs and automated tests`,
        `- Compare your resume against real job descriptions in **JD Matcher**`,
      ].join('\n');
    }

    const topList = ctx.topRoles.slice(0, 3).map((r) => `**${r.role}** (${r.score.toFixed(1)}%)`).join(', ');
    if (q.includes('career') || q.includes('choose') || q.includes('role')) {
      return [
        `### Recommended Career Fit`,
        `Based on your uploaded resume (${ctx.skills.length} detected skills), your strongest baseline matches are: ${topList}.`,
        ``,
        `- **Target role:** ${ctx.targetRole}`,
        `- **Primary gaps to close:** ${ctx.missingCore.slice(0, 4).join(', ') || 'None detected in core mapping'}`,
        ``,
        `Explore transitions visually in **Career Paths** or inspect the formula breakdown inside **Job Matches**.`,
      ].join('\n');
    }
    if (q.includes('missing') || q.includes('gap') || q.includes('learn')) {
      return [
        `### Priority Skill Gaps for ${ctx.targetRole}`,
        ctx.missingCore.length > 0
          ? ctx.missingCore.map((s) => `- **${s}** — prioritize inside your next mini-project`).join('\n')
          : `- All core mapped skills for **${ctx.targetRole}** were found on your resume.`,
        ``,
        ctx.weakSkills.length > 0
          ? `Skills needing project/experience evidence: ${ctx.weakSkills.slice(0, 5).join(', ')}.`
          : `All matched core skills have supporting project or experience context.`,
      ].join('\n');
    }
    if (q.includes('project')) {
      const stack = (ctx.missingCore.length > 0 ? ctx.missingCore : ctx.skills).slice(0, 3).join(', ');
      return [
        `### Suggested Portfolio Project`,
        `Build a focused **${ctx.targetRole}** artifact using \`${stack}\` that includes:`,
        `- Clear problem statement and reproducible setup instructions`,
        `- Automated unit or API tests`,
        `- Measured benchmarks (latency, accuracy, or error reduction)`,
        ``,
        `Visit **Project Engine** for full milestone plans tailored to your level.`,
      ].join('\n');
    }
    if (q.includes('interview')) {
      return [
        `### Interview Preparation Plan for ${ctx.targetRole}`,
        `- Prepare concise **STAR** stories for your top 2 projects highlighting: ${ctx.skills.slice(0, 4).join(', ')}`,
        `- Expect depth checks on core gaps: ${ctx.missingCore.slice(0, 3).join(', ') || 'system trade-offs and testing'}`,
        `- Practice writing answers and getting structured feedback in **Interview Studio**`,
      ].join('\n');
    }
    return [
      `### Summary for ${ctx.targetRole}`,
      `Your resume currently detects **${ctx.skills.length} skills** (Quality score: **${ctx.qualityScore ?? 'N/A'}/100**).`,
      `- **Top matches:** ${topList}`,
      `- **Missing core skills:** ${ctx.missingCore.join(', ') || 'None'}`,
      `- **Next best step:** Replace vague bullet openers in **ATS Simulator** and close the top 1–2 core gaps in **Learning Hub**.`,
    ].join('\n');
  };

  const client = getClient();
  if (!client) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: 'GEMINI_API_KEY is not configured. Showing deterministic context-aware guidance.',
      data: { reply: buildFallbackReply() },
    };
  }

  try {
    const contextBlock = ctx
      ? `Candidate context (no PII): Target role=${ctx.targetRole}; Quality=${ctx.qualityScore ?? 'unknown'}/100; Top roles=${ctx.topRoles.map((r) => `${r.role} (${r.score}%)`).join(', ')}; Detected skills=${ctx.skills.join(', ')}; Missing core=${ctx.missingCore.join(', ') || 'none'}; Listed without project evidence=${ctx.weakSkills.join(', ') || 'none'}.`
      : 'Candidate has not uploaded a resume yet.';

    const recentHistory = params.history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Copilot'}: ${redactPersonalInfo(m.content).slice(0, 600)}`)
      .join('\n');

    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'You are CareerLens Copilot, a crisp, honest technical career mentor. ' +
          `STRICT SCOPE RULE: You must ONLY answer questions related to resumes, careers, jobs, skills, learning roadmaps, interviews, portfolios, or how the CareerLens AI app works. If the user asks anything unrelated to these topics (such as movies, sports, food, politics, weather, jokes, relationships, general trivia, or non-career tasks), respond ONLY with: "${COPILOT_SCOPE_MESSAGE}" ` +
          'Use Markdown formatting with short headings, bullet points, and inline code where useful. Never fabricate candidate credentials, employers, metrics, or guaranteed job offers. Rely strictly on the provided analysis context when referring to the candidate.',
        input: `${contextBlock}\n\nRecent conversation:\n${recentHistory}\n\nUser question: ${safeQ}`,
      })
    );

    const text = interaction.output_text?.trim();
    if (!text) throw new Error('Empty copilot response.');
    return {
      source: 'gemini',
      model: MODEL,
      data: { reply: text },
    };
  } catch (err) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: classifyGeminiError(err),
      data: { reply: buildFallbackReply() },
    };
  }
}

export async function evaluateInterviewAnswer(params: {
  role: string;
  category: string;
  question: string;
  answer: string;
}): Promise<AiEnvelope<InterviewEvalPayload>> {
  const safeAnswer = redactPersonalInfo(params.answer).slice(0, 4000);
  const words = safeAnswer.trim().split(/\s+/).filter(Boolean).length;
  const hasNumbers = /\d/.test(safeAnswer);
  const hasStructure = /\b(first|then|finally|because|result|outcome|situation|action|example|approach|complexity)\b/i.test(safeAnswer);
  const hasTech = /\b(api|sql|python|react|docker|test|cache|index|model|pipeline|database|query|latency|error|security|git|ci|scale|hash)\b/i.test(safeAnswer);

  const fallback: InterviewEvalPayload = {
    clarity: Math.min(95, Math.max(30, 42 + (words >= 40 ? 28 : Math.round(words * 0.6)) + (hasStructure ? 18 : 0))),
    technicalDepth: Math.min(92, Math.max(25, 35 + (hasTech ? 32 : 8) + (hasNumbers ? 16 : 0))),
    structure: Math.min(95, Math.max(30, 38 + (hasStructure ? 32 : 8) + (words >= 55 ? 18 : 0))),
    strengths: [
      words >= 40 ? `Solid detail (${words} words) giving concrete context.` : 'Concise starting response.',
      ...(hasTech ? ['References relevant technical concepts directly.'] : []),
      ...(hasNumbers ? ['Includes concrete metrics or quantitative context.'] : []),
    ],
    improvements: [
      ...(words < 45 ? ['Expand with a specific example explaining the problem, your actions, and the outcome.'] : []),
      ...(!hasNumbers ? ['Add a measurable result or complexity bound (e.g., O(n), latency, accuracy, or time saved).'] : []),
      ...(!hasStructure ? ['Structure your answer using Context -> Trade-off/Action -> Verified Outcome.'] : []),
    ],
    followUpQuestion: `What trade-off or failure mode would you evaluate first if that ${params.role} solution needed to handle 10× more load?`,
    summary: `Estimated practice feedback for ${params.category} prompt (${words} words). Scores are automated study guides only, not real interview results.`,
  };

  const client = getClient();
  if (!client) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: 'GEMINI_API_KEY is not configured. Showing deterministic practice feedback.',
      data: fallback,
    };
  }

  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'low' },
        system_instruction:
          'You are a fair technical interviewer giving constructive practice feedback. Score clarity, technicalDepth, and structure from 0 to 100 as practice estimates only. Never fabricate candidate achievements. Return JSON matching the schema.',
      input:
        `Role: ${params.role}\nCategory: ${params.category}\nQuestion: ${params.question}\n\nCandidate Answer:\n${safeAnswer}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            clarity: { type: 'number' },
            technicalDepth: { type: 'number' },
            structure: { type: 'number' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            followUpQuestion: { type: 'string' },
            summary: { type: 'string' },
          },
          required: ['clarity', 'technicalDepth', 'structure', 'strengths', 'improvements', 'followUpQuestion', 'summary'],
        },
      },
      })
    );
    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty interview eval response.');
    return {
      source: 'gemini',
      model: MODEL,
      data: InterviewEvalSchema.parse(parseJsonLoose(rawJson)),
    };
  } catch (err) {
    return {
      source: 'rule-based-fallback',
      model: null,
      notice: classifyGeminiError(err),
      data: fallback,
    };
  }
}
