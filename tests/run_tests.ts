import assert from 'node:assert/strict';
import PDFDocument from 'pdfkit';
import {
  analyzeResume,
  analyzeText,
  buildReportText,
  getExtractor,
  getMatcher,
  getRoleCatalog,
  getSampleResumes,
  targetAnalysis,
} from '../lib/pipeline.js';
import { extractText, validateFile } from '../lib/resumeParser.js';
import { generatePdfReportBuffer } from '../lib/pdfReportGenerator.js';
import {
  chatWithCopilot,
  evaluateInterviewAnswer,
  generateResumeFeedback,
} from '../lib/geminiService.js';
import {
  compareResumeVersions,
  computeReadinessRadar,
  getCareerPathGraph,
  getInterviewQuestionBank,
  getSalaryAndDemandExplorer,
  recommendProjects,
  simulateAts,
} from '../lib/careerIntelligence.js';
import { generateBuilderResumePdf } from '../lib/resumeBuilderPdf.js';
import { cleanText, detectAndRedactPersonalInfo } from '../lib/textCleaner.js';

function createSyntheticPdfBuffer(lines: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    lines.forEach((line) => doc.text(line));
    doc.end();
  });
}

async function run() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  await check('Datasets load with 15 roles and valid skill references', () => {
    const catalog = getRoleCatalog();
    const extractor = getExtractor();
    const matcher = getMatcher();
    assert.equal(catalog.length, 15, `Expected 15 roles, got ${catalog.length}`);
    assert.ok(extractor.rows.length >= 90, `Expected >=90 skills, got ${extractor.rows.length}`);
    assert.equal(Object.keys(matcher.roles).length, 15);
  });

  await check('File validation rejects invalid extensions, empty and >5MB files', () => {
    assert.equal(validateFile('resume.exe', 1000)[0], false);
    assert.equal(validateFile('resume.pdf', 0)[0], false);
    assert.equal(validateFile('resume.docx', 6 * 1024 * 1024)[0], false);
    assert.equal(validateFile('resume.pdf', 1000)[0], true);
    assert.equal(validateFile('resume.docx', 1000)[0], true);
  });

  await check('PII redaction removes email, phone, URLs and protected fields', () => {
    const input = 'John Doe | john@example.com | +91 98765 43210 | https://github.com/john | Gender: Male | Age: 24\nSkills: Python, SQL';
    const { text, summary } = detectAndRedactPersonalInfo(input);
    assert.equal(summary.emailsRedacted, 1);
    assert.ok(summary.phonesRedacted >= 1);
    assert.ok(summary.urlsRedacted >= 1);
    assert.ok(summary.protectedFieldsRedacted >= 2);
    assert.ok(!text.includes('john@example.com'));
    assert.ok(!text.includes('Male'));
    assert.ok(text.includes('Python'));
  });

  await check('Technical token preservation & boundary-safe skill extraction', () => {
    const ex = getExtractor();
    const sample = cleanText('Skills: C++, C#, .NET, CI/CD, scikit-learn, Node.js, JavaScript, MySQL');
    const found = ex.extract(sample);
    for (const expected of ['C++', 'C#', '.NET', 'CI/CD', 'scikit-learn', 'Node.js', 'JavaScript', 'MySQL']) {
      assert.ok(expected in found, `Expected skill ${expected} to be detected`);
    }
    assert.ok(!('Java' in found), 'Java must not match JavaScript');
    assert.ok(!('SQL' in found), 'SQL must not match MySQL');
  });

  await check('Corrupted and blank PDF documents fail gracefully', async () => {
    await assert.rejects(() => extractText(Buffer.from('not a real pdf'), 'bad.pdf'));
    const emptyPdf = await createSyntheticPdfBuffer(['']);
    await assert.rejects(() => extractText(emptyPdf, 'blank.pdf'));
  });

  await check('Real PDF generation and parsing roundtrip succeeds', async () => {
    const pdfBuf = await createSyntheticPdfBuffer([
      'SUMMARY',
      'Backend developer specializing in Python, FastAPI, PostgreSQL and Docker.',
      'SKILLS',
      'Python, SQL, FastAPI, PostgreSQL, Docker, Git, REST API, Automated Testing',
      'PROJECTS',
      'Built an asynchronous REST API using Python, FastAPI, PostgreSQL and Docker with Automated Testing.',
    ]);
    const res = await analyzeResume(pdfBuf, 'roundtrip.pdf');
    assert.ok('FastAPI' in res.found);
    assert.ok('PostgreSQL' in res.found);
    assert.equal(res.ranking[0].role === 'Python Developer' || res.ranking[0].role === 'Backend Developer', true);
  });

  await check('All 4 synthetic sample resumes rank expected role in top 2', () => {
    const samples = getSampleResumes();
    assert.equal(samples.length, 4);
    for (const s of samples) {
      const res = analyzeText(s.text, s.filename);
      const top2 = res.ranking.slice(0, 2).map((r) => r.role);
      assert.ok(top2.includes(s.targetRole), `${s.label}: expected ${s.targetRole} in top 2, got ${top2.join(', ')}`);
      assert.ok(res.quality.overall_score > 40);
    }
  });

  await check('Job description matching splits required and preferred skills transparently', () => {
    const matcher = getMatcher();
    const ex = getExtractor();
    const jd = `
      Requirements:
      - Strong Python, SQL, Docker and REST API experience
      Preferred:
      - Kubernetes, Terraform and AWS
    `;
    const match = matcher.matchJobDescription(['Python', 'SQL', 'AWS'], ['AWS'], jd, ex);
    assert.ok(match.matched_required.includes('Python'));
    assert.ok(match.missing_required.includes('Docker'));
    assert.ok(match.matched_preferred.includes('AWS'));
    assert.ok(match.missing_preferred.includes('Kubernetes'));
    assert.ok(match.compatibility_score > 0 && match.compatibility_score <= 100);
    assert.ok(match.checklist.length >= 2);
  });

  await check('Roadmap, text report, and PDF report generate cleanly', async () => {
    const sample = getSampleResumes()[0];
    const res = analyzeText(sample.text, sample.filename);
    const target = targetAnalysis(res, 'Data Scientist');
    assert.ok(target.roadmap.length > 0 || target.missing_core.length === 0);
    const txt = buildReportText(res, 'Data Scientist');
    assert.ok(txt.includes('CAREERLENS AI - RESUME ANALYSIS REPORT'));
    const pdf = await generatePdfReportBuffer(res, target);
    assert.equal(pdf.subarray(0, 5).toString('utf-8'), '%PDF-');
    assert.ok(pdf.length > 2000, `Expected substantial PDF, got ${pdf.length} bytes`);
  });

  await check('Gemini service returns honest fallback when key is unset', async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const fb = await generateResumeFeedback({
        text: 'Worked on a Python API project and helped the team with testing.',
        targetRole: 'Python Developer',
        missingCore: ['FastAPI', 'Automated Testing'],
        weakSkills: [],
      });
      assert.equal(fb.source, 'rule-based-fallback');
      assert.ok(Boolean(fb.notice));
      assert.ok(fb.data.rewrittenBullets.length >= 1);
    } finally {
      if (prev) process.env.GEMINI_API_KEY = prev;
    }
  });

  await check('ATS simulator runs with both role baseline and JD override', () => {
    const sample = getSampleResumes()[0];
    const res = analyzeText(sample.text, sample.filename);
    const roleAts = simulateAts(res, 'Data Scientist');
    assert.ok(roleAts.overall_score >= 0 && roleAts.overall_score <= 100);
    assert.ok(roleAts.checks.length >= 6);
    assert.ok(roleAts.disclaimer.toLowerCase().includes('estimate'));

    const jdAts = simulateAts(res, 'Data Scientist', 'Requirements: Python, SQL, Kubernetes, Terraform, AWS');
    assert.ok(jdAts.missing_keywords.includes('Kubernetes'));
    assert.ok(jdAts.matched_keywords.includes('Python'));
  });

  await check('Readiness radar computes all 7 axes within 0-100 bounds', () => {
    const sample = getSampleResumes()[1];
    const res = analyzeText(sample.text, sample.filename);
    const radar = computeReadinessRadar(res, 'Full Stack Developer');
    assert.equal(radar.axes.length, 7);
    for (const axis of radar.axes) {
      assert.ok(axis.score >= 0 && axis.score <= 100, `${axis.axis} out of range: ${axis.score}`);
      assert.ok(axis.explanation.length > 5);
    }
  });

  await check('Resume version comparison tracks added/removed skills and role deltas', () => {
    const resA = analyzeText(
      'SUMMARY\nDeveloper.\nSKILLS\nPython, Git\nPROJECTS\nBuilt a CLI tool in Python.',
      'v1.txt'
    );
    const resB = analyzeText(
      'SUMMARY\nBackend developer.\nSKILLS\nPython, FastAPI, PostgreSQL, Docker, Git\nEXPERIENCE\nBuilt APIs with FastAPI and Docker.\nPROJECTS\nDeployed PostgreSQL service.',
      'v2.txt'
    );
    const diff = compareResumeVersions(resA, resB);
    assert.ok(diff.added_skills.includes('FastAPI'));
    assert.ok(diff.added_skills.includes('Docker'));
    assert.ok(diff.common_skills.includes('Python'));
    assert.equal(diff.role_deltas.length, 15);
    assert.ok(diff.quality_delta > 0);
  });

  await check('Project recommendation engine returns tailored builds across difficulty levels', () => {
    for (const level of ['Beginner', 'Intermediate', 'Advanced'] as const) {
      const projects = recommendProjects(
        'Data Scientist',
        ['Python', 'SQL'],
        ['Machine Learning', 'Statistics', 'PyTorch'],
        level
      );
      assert.ok(projects.length >= 2);
      assert.equal(projects[0].difficulty, level);
      assert.ok(projects[0].milestones.length >= 2);
      assert.ok(projects[0].github_deliverables.length >= 2);
    }
  });

  await check('Career path graph has 15 nodes and valid directed edges', () => {
    const graph = getCareerPathGraph();
    assert.equal(graph.nodes.length, 15);
    const ids = new Set(graph.nodes.map((n) => n.id));
    assert.ok(graph.edges.length >= 15);
    for (const edge of graph.edges) {
      assert.ok(ids.has(edge.from), `Unknown edge.from: ${edge.from}`);
      assert.ok(ids.has(edge.to), `Unknown edge.to: ${edge.to}`);
    }
  });

  await check('Salary & demand explorer computes real skill demand and 15 role benchmarks', () => {
    const explorer = getSalaryAndDemandExplorer();
    assert.ok(explorer.skillDemand.length >= 10);
    assert.equal(explorer.benchmarks.length, 15);
    assert.ok(explorer.benchmarks.every((b) => b.note === 'Illustrative estimate'));
    assert.ok(explorer.sourceNote.toLowerCase().includes('illustrative'));
  });

  await check('Interview question bank covers Technical, Coding, Behavioral, and HR prompts', () => {
    const qs = getInterviewQuestionBank('Backend Developer');
    assert.equal(qs.length, 5);
    const cats = new Set(qs.map((q) => q.category));
    assert.ok(cats.has('Technical'));
    assert.ok(cats.has('Coding'));
    assert.ok(cats.has('Behavioral'));
    assert.ok(cats.has('HR'));
  });

  await check('Resume builder PDF export succeeds for both modern and classic templates', async () => {
    const baseInput = {
      fullName: 'Alex Rivera',
      headline: 'Backend Developer',
      email: 'alex@example.com',
      phone: '+1 555 0100',
      location: 'Remote',
      summary: 'Backend engineer focused on resilient APIs and clean SQL schemas.',
      skills: 'Python, FastAPI, PostgreSQL, Docker, Git',
      experience: [
        {
          role: 'Software Developer',
          company: 'Acme Labs',
          period: '2023–2025',
          bullets: '- Built REST APIs with FastAPI\n- Reduced query latency by 35%',
        },
      ],
      projects: [
        {
          name: 'Task Queue Engine',
          stack: 'Python, Redis, Docker',
          description: 'Asynchronous worker pool with retry backoff and automated tests.',
        },
      ],
      education: 'B.S. Computer Science',
    };
    const modern = await generateBuilderResumePdf({ ...baseInput, template: 'modern' });
    const classic = await generateBuilderResumePdf({ ...baseInput, template: 'classic' });
    assert.equal(modern.subarray(0, 5).toString('utf-8'), '%PDF-');
    assert.equal(classic.subarray(0, 5).toString('utf-8'), '%PDF-');
    assert.ok(modern.length > 1500, `Modern PDF too small: ${modern.length}`);
    assert.ok(classic.length > 1500, `Classic PDF too small: ${classic.length}`);
  });

  await check('Copilot fallback works both with and without resume context', async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const noCtx = await chatWithCopilot({
        question: 'Which career should I choose?',
        history: [],
        resumeContext: null,
      });
      assert.equal(noCtx.source, 'rule-based-fallback');
      assert.ok(noCtx.data.reply.includes('Getting Started'));

      const withCtx = await chatWithCopilot({
        question: 'What skills am I missing?',
        history: [],
        resumeContext: {
          targetRole: 'Data Scientist',
          topRoles: [{ role: 'Data Scientist', score: 74 }],
          skills: ['Python', 'SQL'],
          missingCore: ['Machine Learning', 'Statistics'],
          weakSkills: ['SQL'],
          qualityScore: 78,
        },
      });
      assert.equal(withCtx.source, 'rule-based-fallback');
      assert.ok(withCtx.data.reply.includes('Machine Learning'));
    } finally {
      if (prev) process.env.GEMINI_API_KEY = prev;
    }
  });

  await check('Interview evaluator fallback returns bounded practice scores', async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const ev = await evaluateInterviewAnswer({
        role: 'Backend Developer',
        category: 'Technical',
        question: 'How do you optimize slow SQL queries?',
        answer:
          'First I inspect the query plan using EXPLAIN to spot full table scans. Then I add targeted composite indexes and cache hot API responses, which reduced p95 latency by 40% across 10k requests.',
      });
      assert.equal(ev.source, 'rule-based-fallback');
      assert.ok(ev.data.clarity >= 0 && ev.data.clarity <= 100);
      assert.ok(ev.data.technicalDepth >= 0 && ev.data.technicalDepth <= 100);
      assert.ok(ev.data.structure >= 0 && ev.data.structure <= 100);
      assert.ok(ev.data.strengths.length >= 1);
      assert.ok(ev.data.followUpQuestion.length > 10);
    } finally {
      if (prev) process.env.GEMINI_API_KEY = prev;
    }
  });

  await check('File validation message formats PDF or DOCX grammatically', () => {
    const [ok, msg] = validateFile('malware.exe', 100);
    assert.equal(ok, false);
    assert.ok(msg.includes('PDF or DOCX'), `Unexpected message: ${msg}`);
  });

  await check('Zero-skill resume with missing sections analyzes gracefully', () => {
    const res = analyzeText(
      'I enjoy reading books, playing chess on weekends, and helping organize community neighborhood picnics every summer.',
      'minimal.txt'
    );
    assert.equal(Object.keys(res.found).length, 0);
    assert.equal(res.ranking.length, 15);
    assert.ok(res.quality.overall_score >= 0 && res.quality.overall_score <= 100);
  });

  await check('Express API sets security headers, hides x-powered-by, and rejects malformed result payloads with 400', async () => {
    process.env.VERCEL = '1';
    const { default: app } = await import('../server.js');
    const server = await new Promise<import('node:http').Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const addr = server.address() as { port: number };
      const base = `http://127.0.0.1:${addr.port}`;

      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('x-powered-by'), null);
      assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(healthRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');

      for (const endpoint of ['/api/analyze-target', '/api/ats-simulate', '/api/report/pdf', '/api/report/txt']) {
        const badRes = await fetch(`${base}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ result: {}, role: 'Data Scientist' }),
        });
        assert.equal(badRes.status, 400, `${endpoint} should return 400 for malformed payload, got ${badRes.status}`);
        const body = (await badRes.json()) as { error?: string };
        assert.ok(body.error && !body.error.includes('Cannot read properties'), `${endpoint} leaked TypeError: ${body.error}`);
      }
    } finally {
      delete process.env.VERCEL;
      server.close();
    }
  });

  console.log(`\nALL ${passed} TESTS PASSED.`);
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
