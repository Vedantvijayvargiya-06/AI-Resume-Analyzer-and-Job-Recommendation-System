import type {
  AiEnvelope,
  AnalysisResult,
  AtsSimulationResult,
  BuilderResumeData,
  IntelligenceMetaResponse,
  InterviewEvalPayload,
  JdInsightPayload,
  JobDescriptionMatch,
  ProjectRecommendation,
  RadarAxis,
  ResumeFeedbackPayload,
  RoadmapCoachPayload,
  RoleCatalogResponse,
  TargetAnalysis,
  VersionComparisonResult,
} from '../types';

async function readJson<T>(res: Response): Promise<T> {
  if (res.status === 413) {
    throw new Error('File exceeds the hosting upload limit (~4 MB on Vercel). Please compress the file or paste your resume text instead.');
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((payload as { error?: string }).error || `Request failed (${res.status}).`);
  }
  return payload as T;
}

export async function fetchRoleCatalog(): Promise<RoleCatalogResponse> {
  return readJson(await fetch('/api/roles'));
}

export async function fetchIntelligenceMeta(role: string): Promise<IntelligenceMetaResponse> {
  return readJson(await fetch(`/api/intelligence/meta?role=${encodeURIComponent(role)}`));
}

export async function analyzeResumeFile(file: File): Promise<AnalysisResult> {
  const form = new FormData();
  form.append('file', file);
  return readJson(await fetch('/api/analyze', { method: 'POST', body: form }));
}

export async function analyzeSampleResume(sampleId: string): Promise<AnalysisResult> {
  return readJson(
    await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sampleId }),
    })
  );
}

export async function analyzeResumeText(text: string, filename = 'pasted_resume.txt'): Promise<AnalysisResult> {
  return readJson(
    await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, filename }),
    })
  );
}

export async function fetchTargetAnalysis(result: AnalysisResult, role: string): Promise<TargetAnalysis> {
  return readJson(
    await fetch('/api/analyze-target', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result, role }),
    })
  );
}

export async function simulateAtsApi(
  result: AnalysisResult,
  role: string,
  jobDescription?: string
): Promise<{ ats: AtsSimulationResult; radar: { axes: RadarAxis[]; disclaimer: string } }> {
  return readJson(
    await fetch('/api/ats-simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result, role, jobDescription }),
    })
  );
}

export async function compareResumesFilesApi(fileA: File, fileB: File): Promise<VersionComparisonResult> {
  const form = new FormData();
  form.append('fileA', fileA);
  form.append('fileB', fileB);
  return readJson(await fetch('/api/compare-resumes', { method: 'POST', body: form }));
}

export async function compareResumesTextApi(params: {
  textA: string;
  textB: string;
  nameA: string;
  nameB: string;
}): Promise<VersionComparisonResult> {
  return readJson(
    await fetch('/api/compare-resumes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  );
}

export async function fetchProjectRecommendations(params: {
  role: string;
  foundSkills: string[];
  missingCore: string[];
  level: 'Beginner' | 'Intermediate' | 'Advanced';
}): Promise<{ projects: ProjectRecommendation[] }> {
  return readJson(
    await fetch('/api/projects/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  );
}

export async function matchJobDescriptionApi(params: {
  foundSkills: string[];
  weakSkills: string[];
  jobDescription?: string;
  file?: File | null;
  includeAi?: boolean;
}): Promise<{
  match: JobDescriptionMatch;
  extractedJdPreview: string;
  aiInsights: AiEnvelope<JdInsightPayload> | null;
}> {
  if (params.file) {
    const form = new FormData();
    form.append('file', params.file);
    form.append('foundSkills', JSON.stringify(params.foundSkills));
    form.append('weakSkills', JSON.stringify(params.weakSkills));
    form.append('includeAi', String(Boolean(params.includeAi)));
    return readJson(await fetch('/api/match-jd', { method: 'POST', body: form }));
  }
  return readJson(
    await fetch('/api/match-jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobDescription: params.jobDescription ?? '',
        foundSkills: params.foundSkills,
        weakSkills: params.weakSkills,
        includeAi: Boolean(params.includeAi),
      }),
    })
  );
}

export async function sendCopilotMessage(params: {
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
}): Promise<AiEnvelope<{ reply: string }>> {
  return readJson(
    await fetch('/api/ai/copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  );
}

export async function evaluateInterviewApi(params: {
  role: string;
  category: string;
  question: string;
  answer: string;
}): Promise<AiEnvelope<InterviewEvalPayload>> {
  return readJson(
    await fetch('/api/ai/interview-eval', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  );
}

export async function fetchResumeFeedback(params: {
  text: string;
  targetRole: string;
  missingCore: string[];
  weakSkills: string[];
}): Promise<AiEnvelope<ResumeFeedbackPayload>> {
  return readJson(
    await fetch('/api/ai/resume-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
  );
}

export async function fetchRoadmapGuide(
  role: string,
  missingSkills: string[]
): Promise<AiEnvelope<RoadmapCoachPayload>> {
  return readJson(
    await fetch('/api/ai/roadmap-guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, missingSkills }),
    })
  );
}

export async function downloadTextReport(result: AnalysisResult, role: string): Promise<string> {
  const res = await fetch('/api/report/txt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ result, role }),
  });
  if (!res.ok) throw new Error('Could not generate text report.');
  return res.text();
}

export async function downloadPdfReport(result: AnalysisResult, role: string): Promise<Blob> {
  const res = await fetch('/api/report/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ result, role }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Could not generate PDF report.');
  }
  return res.blob();
}

export async function exportBuilderPdf(data: BuilderResumeData): Promise<Blob> {
  const res = await fetch('/api/builder/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Could not export resume PDF.');
  }
  return res.blob();
}
