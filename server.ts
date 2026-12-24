import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  analyzeResume,
  analyzeText,
  buildReportText,
  getExtractor,
  getMatcher,
  getRoleCatalog,
  getSampleResumes,
  targetAnalysis,
  type AnalysisResult,
} from './lib/pipeline.js';
import { ALLOWED_JD_EXTENSIONS, extractText, MAX_MB, validateFile } from './lib/resumeParser.js';
import {
  chatWithCopilot,
  evaluateInterviewAnswer,
  generateJdInsights,
  generateResumeFeedback,
  generateRoadmapExplanation,
  isGeminiConfigured,
} from './lib/geminiService.js';
import {
  compareResumeVersions,
  computeReadinessRadar,
  getCareerPathGraph,
  getInterviewQuestionBank,
  getSalaryAndDemandExplorer,
  recommendProjects,
  simulateAts,
} from './lib/careerIntelligence.js';
import { BuilderResumeSchema, generateBuilderResumePdf } from './lib/resumeBuilderPdf.js';
import { generatePdfReportBuffer } from './lib/pdfReportGenerator.js';
import { DISCLAIMER } from './lib/roadmapGenerator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const AI_WINDOW_MS = 60_000;
const AI_MAX_REQUESTS = 25;
const aiHits = new Map<string, number[]>();

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const timestamps = (aiHits.get(ip) ?? []).filter((t) => now - t < AI_WINDOW_MS);
  if (timestamps.length >= AI_MAX_REQUESTS) {
    return res.status(429).json({
      error: 'Too many AI requests. Please wait a minute and try again.',
    });
  }
  timestamps.push(now);
  aiHits.set(ip, timestamps);
  if (aiHits.size > 500) {
    for (const [key, list] of aiHits.entries()) {
      const fresh = list.filter((t) => now - t < AI_WINDOW_MS);
      if (fresh.length === 0) aiHits.delete(key);
      else aiHits.set(key, fresh);
    }
  }
  return next();
}

app.use(express.json({ limit: '5mb' }));

// Process uploads purely in memory — resumes are never saved to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
});

const SampleRequestSchema = z.object({ sampleId: z.string().min(1).max(64) });
const TextAnalyzeSchema = z.object({
  text: z.string().min(30, 'Please enter at least 30 characters of resume text.').max(100000),
  filename: z.string().max(120).optional(),
});
const AnalysisResultShapeSchema = z
  .object({
    filename: z.string().min(1).max(200),
    preview_text: z.string().max(12000),
    found: z.record(z.string(), z.number().finite()),
    technical_skills: z.array(z.string()).default([]),
    soft_skills: z.array(z.string()).default([]),
    weak: z.array(z.string()),
    by_category: z.record(z.string(), z.array(z.string())),
    sections: z.record(z.string(), z.string()),
    ranking: z
      .array(
        z
          .object({
            rank: z.number().optional(),
            role: z.string().min(1),
            score: z.number().finite(),
            coverage: z.number().finite(),
            cosine: z.number().finite(),
            evidence_ratio: z.number().finite().optional(),
            matched_core: z.array(z.string()).optional(),
            matched_optional: z.array(z.string()).optional(),
            partial_skills: z.array(z.string()).optional(),
            missing_core: z.array(z.string()).optional(),
            missing_optional: z.array(z.string()).optional(),
          })
          .passthrough()
      )
      .min(1),
    quality: z
      .object({
        overall_score: z.number().finite(),
        word_count: z.number().finite(),
        detected_sections: z.array(z.string()).default([]),
        missing_sections: z.array(z.string()).default([]),
        duplicate_lines: z.array(z.string()).default([]),
        vague_statements: z.array(z.object({ line: z.string(), suggestion: z.string() })).default([]),
      })
      .passthrough(),
  })
  .passthrough();

const TargetRequestSchema = z.object({
  result: AnalysisResultShapeSchema,
  role: z.string().min(1).max(80),
});
const FeedbackRequestSchema = z.object({
  text: z.string().min(15, 'Please provide at least 15 characters to review.').max(20000),
  targetRole: z.string().min(1).max(80),
  missingCore: z.array(z.string()).max(20).default([]),
  weakSkills: z.array(z.string()).max(20).default([]),
});
const RoadmapCoachSchema = z.object({
  role: z.string().min(1).max(80),
  missingSkills: z.array(z.string()).max(15).default([]),
});
const AtsRequestSchema = z.object({
  result: AnalysisResultShapeSchema,
  role: z.string().min(1).max(80),
  jobDescription: z.string().max(25000).optional(),
});
const CopilotRequestSchema = z.object({
  question: z.string().min(2).max(2000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(3000) }))
    .max(20)
    .default([]),
  resumeContext: z
    .object({
      targetRole: z.string(),
      topRoles: z.array(z.object({ role: z.string(), score: z.number() })).max(10),
      skills: z.array(z.string()).max(120),
      missingCore: z.array(z.string()).max(30),
      weakSkills: z.array(z.string()).max(30),
      qualityScore: z.number().optional(),
    })
    .nullable()
    .default(null),
});
const InterviewEvalRequestSchema = z.object({
  role: z.string().min(1).max(80),
  category: z.string().min(1).max(40),
  question: z.string().min(5).max(600),
  answer: z.string().min(10, 'Please write a short answer before evaluating.').max(5000),
});
const ProjectRecSchema = z.object({
  role: z.string().min(1).max(80),
  foundSkills: z.array(z.string()).max(120).default([]),
  missingCore: z.array(z.string()).max(30).default([]),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, aiConfigured: isGeminiConfigured(), maxUploadMb: MAX_MB });
});

app.get('/api/roles', (_req: Request, res: Response) => {
  const catalog = getRoleCatalog();
  const extractor = getExtractor();
  const categories = Array.from(new Set(extractor.rows.map((r) => r.category)));
  const samples = getSampleResumes().map(({ id, label, targetRole, filename }) => ({
    id,
    label,
    targetRole,
    filename,
  }));
  res.json({
    roles: catalog,
    skillCount: extractor.rows.length,
    categoryCount: categories.length,
    categories,
    samples,
    disclaimer: DISCLAIMER,
    aiConfigured: isGeminiConfigured(),
  });
});

app.get('/api/intelligence/meta', (req: Request, res: Response) => {
  const role = typeof req.query.role === 'string' && req.query.role ? req.query.role : 'Data Scientist';
  res.json({
    graph: getCareerPathGraph(),
    explorer: getSalaryAndDemandExplorer(),
    questions: getInterviewQuestionBank(role),
  });
});

app.post('/api/analyze', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (req.file) {
      const [ok, message] = validateFile(req.file.originalname, req.file.size);
      if (!ok) return res.status(400).json({ error: message });
      const result = await analyzeResume(req.file.buffer, req.file.originalname);
      return res.json(result);
    }
    if (req.body?.sampleId) {
      const parsed = SampleRequestSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid sampleId.' });
      const sample = getSampleResumes().find((s) => s.id === parsed.data.sampleId);
      if (!sample) return res.status(404).json({ error: 'Sample resume not found.' });
      return res.json(analyzeText(sample.text, sample.filename));
    }
    const parsedText = TextAnalyzeSchema.safeParse(req.body);
    if (!parsedText.success) {
      return res.status(400).json({
        error: parsedText.error.issues[0]?.message ?? 'Please upload a PDF or DOCX resume.',
      });
    }
    return res.json(analyzeText(parsedText.data.text, parsedText.data.filename ?? 'pasted_resume.txt'));
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to analyze resume.' });
  }
});

app.post('/api/analyze-target', (req: Request, res: Response) => {
  const parsed = TargetRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid target analysis request.' });
  try {
    return res.json(targetAnalysis(parsed.data.result as unknown as AnalysisResult, parsed.data.role));
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unknown role.' });
  }
});

app.post('/api/ats-simulate', (req: Request, res: Response) => {
  const parsed = AtsRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid ATS simulation request.' });
  const result = parsed.data.result as unknown as AnalysisResult;
  return res.json({
    ats: simulateAts(result, parsed.data.role, parsed.data.jobDescription),
    radar: computeReadinessRadar(result, parsed.data.role),
  });
});

app.post(
  '/api/compare-resumes',
  upload.fields([
    { name: 'fileA', maxCount: 1 },
    { name: 'fileB', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      let resA: AnalysisResult;
      let resB: AnalysisResult;

      if (files?.fileA?.[0] && files?.fileB?.[0]) {
        const fa = files.fileA[0];
        const fb = files.fileB[0];
        const [okA, msgA] = validateFile(fa.originalname, fa.size);
        if (!okA) return res.status(400).json({ error: `Version A: ${msgA}` });
        const [okB, msgB] = validateFile(fb.originalname, fb.size);
        if (!okB) return res.status(400).json({ error: `Version B: ${msgB}` });
        resA = await analyzeResume(fa.buffer, fa.originalname);
        resB = await analyzeResume(fb.buffer, fb.originalname);
      } else {
        const textA = typeof req.body?.textA === 'string' ? req.body.textA : '';
        const textB = typeof req.body?.textB === 'string' ? req.body.textB : '';
        if (textA.trim().length < 30 || textB.trim().length < 30) {
          return res.status(400).json({
            error: 'Provide both Resume A and Resume B (upload two PDF/DOCX files or paste at least 30 characters each).',
          });
        }
        if (textA.length > 100000 || textB.length > 100000) {
          return res.status(400).json({
            error: 'Each resume draft must be under 100,000 characters.',
          });
        }
        const safeNameA = typeof req.body?.nameA === 'string' && req.body.nameA.trim() ? req.body.nameA.trim().slice(0, 120) : 'resume_v1.txt';
        const safeNameB = typeof req.body?.nameB === 'string' && req.body.nameB.trim() ? req.body.nameB.trim().slice(0, 120) : 'resume_v2.txt';
        resA = analyzeText(textA, safeNameA);
        resB = analyzeText(textB, safeNameB);
      }

      return res.json(compareResumeVersions(resA, resB));
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Comparison failed.' });
    }
  }
);

app.post('/api/projects/recommend', (req: Request, res: Response) => {
  const parsed = ProjectRecSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project request.' });
  return res.json({
    projects: recommendProjects(
      parsed.data.role,
      parsed.data.foundSkills,
      parsed.data.missingCore,
      parsed.data.level
    ),
  });
});

app.post('/api/match-jd', upload.single('file'), async (req: Request, res: Response) => {
  try {
    let jdText = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription : '';
    let resumeFoundSkills: string[] = [];
    let resumeWeakSkills: string[] = [];

    const toStringArray = (raw: unknown): string[] => {
      let arr: unknown = raw;
      if (typeof raw === 'string') {
        try {
          arr = JSON.parse(raw);
        } catch {
          return [];
        }
      }
      if (!Array.isArray(arr)) return [];
      return arr.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 200);
    };

    resumeFoundSkills = toStringArray(req.body?.foundSkills);
    resumeWeakSkills = toStringArray(req.body?.weakSkills);

    if (req.file) {
      const [ok, message] = validateFile(req.file.originalname, req.file.size, MAX_MB, ALLOWED_JD_EXTENSIONS);
      if (!ok) return res.status(400).json({ error: message });
      jdText = await extractText(req.file.buffer, req.file.originalname, {
        allowTxt: true,
        minChars: 20,
        label: 'job description',
      });
    }

    if (jdText.trim().length < 25) {
      return res.status(400).json({ error: 'Please paste or upload a job description (at least 25 characters).' });
    }

    const match = getMatcher().matchJobDescription(resumeFoundSkills, resumeWeakSkills, jdText, getExtractor());
    const includeAi = req.body?.includeAi === true || req.body?.includeAi === 'true';
    const aiInsights = includeAi
      ? await generateJdInsights({
          jdText,
          matchedRequired: match.matched_required,
          missingRequired: match.missing_required,
          compatibilityScore: match.compatibility_score,
        })
      : null;

    return res.json({ match, extractedJdPreview: jdText.trim().slice(0, 1500), aiInsights });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to match job description.' });
  }
});

app.post('/api/ai/copilot', aiRateLimiter, async (req: Request, res: Response) => {
  const parsed = CopilotRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please enter a valid question.' });
  return res.json(await chatWithCopilot(parsed.data));
});

app.post('/api/ai/interview-eval', aiRateLimiter, async (req: Request, res: Response) => {
  const parsed = InterviewEvalRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid answer submission.' });
  }
  return res.json(await evaluateInterviewAnswer(parsed.data));
});

app.post('/api/ai/resume-feedback', aiRateLimiter, async (req: Request, res: Response) => {
  const parsed = FeedbackRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid feedback request.' });
  }
  return res.json(await generateResumeFeedback(parsed.data));
});

app.post('/api/ai/roadmap-guide', aiRateLimiter, async (req: Request, res: Response) => {
  const parsed = RoadmapCoachSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid roadmap request.' });
  return res.json(await generateRoadmapExplanation(parsed.data));
});

app.post('/api/report/txt', (req: Request, res: Response) => {
  const parsed = TargetRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid report request.' });
  try {
    const text = buildReportText(parsed.data.result as unknown as AnalysisResult, parsed.data.role);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="careerlens_analysis_report.txt"');
    return res.send(text);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Report generation failed.' });
  }
});

app.post('/api/report/pdf', async (req: Request, res: Response) => {
  const parsed = TargetRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid PDF report request.' });
  try {
    const result = parsed.data.result as unknown as AnalysisResult;
    const target = targetAnalysis(result, parsed.data.role);
    const buffer = await generatePdfReportBuffer(result, target);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="careerlens_analysis_report.pdf"');
    return res.send(buffer);
  } catch {
    return res.status(500).json({ error: 'PDF generation failed. Please try again.' });
  }
});

app.post('/api/builder/pdf', async (req: Request, res: Response) => {
  const parsed = BuilderResumeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Please fill in your name.' });
  }
  try {
    const buffer = await generateBuilderResumePdf(parsed.data);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="careerlens_resume.pdf"');
    return res.send(buffer);
  } catch {
    return res.status(500).json({ error: 'Resume PDF export failed. Please try again.' });
  }
});

app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err && 'code' in err && (err as { code?: string }).code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: `File is too large. Maximum allowed size is ${MAX_MB} MB.` });
  }
  if (err) return res.status(400).json({ error: err.message || 'Bad request.' });
  return next();
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
  app.listen(PORT, HOST, () => {
    console.log(`CareerLens AI running at http://${HOST}:${PORT}`);
  });
}

export { app };
export default app;

if (!process.env.VERCEL) {
  startServer();
}
