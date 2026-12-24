# CareerLens AI

**Your Career. Decoded by AI.**

[![Live Site](https://img.shields.io/badge/Live-careerlensai--cyan.vercel.app-D93800?style=flat-square)](https://careerlensai-cyan.vercel.app/)
[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20TypeScript%20%7C%20Express%20%7C%20Vite%208-0C0C0D?style=flat-square)](#tech-stack)
[![Tests](https://img.shields.io/badge/Tests-27%2F27%20Passing-15803D?style=flat-square)](#verification--qa-status)

CareerLens AI is a full-stack Career Intelligence Platform evolved from the **AI Resume Analyzer and Job Recommendation System** repository. Built with **React 19, TypeScript, Tailwind CSS v4, Express 5, Vite 8, PDFKit, and the Gemini Interactions API**, it features an **Optical Obsidian / Gallery Alabaster / Signal Vermilion** editorial design system, a keyboard-driven `⌘K` / `Ctrl+K` command palette, real-time document parsing, and **18 workspace views + Landing page** backed by deterministic NLP/TF-IDF algorithms and optional server-side Gemini intelligence.

- **Live Deployment**: [https://careerlensai-cyan.vercel.app/](https://careerlensai-cyan.vercel.app/)
- **Source Repository**: [https://github.com/Vedantvijayvargiya-06/AI-Resume-Analyzer-and-Job-Recommendation-System](https://github.com/Vedantvijayvargiya-06/AI-Resume-Analyzer-and-Job-Recommendation-System)

---

## Key Features (18 Workspace Views + Landing)

### Overview
- **Landing Page**: Editorial showcase with optical glass parallax hero, scroll progress rail, live role-profile preview switcher backed by real datasets, interactive Before/After Bullet Rewrite Lab, architectural studio plates, ruled system index, FAQ accordion, and light/dark theme toggle.
- **Career Dashboard**: Command deck with target-role alignment ring, quality score, detected skill counts, strongest domains chart, top 5 recommended roles, core gaps, evidence ratio, and browser-saved analysis history.
- **Career Radar**: 7-axis Recharts readiness radar (`Technical Skills`, `Communication`, `Problem Solving`, `Projects`, `Experience`, `Education`, `Role Alignment`) paired with an interactive domain-filtered SVG Skill Constellation.

### Resume & Screening
- **Resume Analyzer**: In-memory PDF & DOCX drag-and-drop uploads (max 5 MB) with strict validation, corrupted/blank/password-protected error handling, text preview, section completeness checks, duplicate-line and vague-phrasing audits, and automatic PII redaction counts. Also includes 4 synthetic anonymised sample resumes.
- **ATS Simulator**: Heuristic compatibility estimate with animated score ring, keyword coverage, section/formatting/readability/impact breakdowns, optional job-description override, action-verb & quantified-outcome counts, and explicit estimate disclaimer.
- **Version Compare**: Upload two PDF/DOCX resumes (or paste two drafts up to 100k chars each) to diff added/removed skills, section changes, quality/word-count deltas, and role score shifts across all 15 roles.
- **Resume Builder**: Split editor + live archival preview supporting **Modern** and **Classic** templates, editable Experience and Projects sections, real-time target-role keyword coverage meter, and server-side PDFKit export.

### Career & Intelligence
- **Job Matches**: Ranks 15 structured roles using `60% weighted skill coverage (core skills 2×) + 40% TF-IDF cosine similarity` with deterministic tie-breaking, distinguishing project/experience-backed skills from listed-only skills.
- **Career Paths**: Interactive SVG directed network graph of all 15 roles with track filtering, shortest multi-hop transition route finder (BFS), and bridge skills between hops.
- **JD Matcher**: Upload or paste a `.pdf`, `.docx`, or `.txt` job description for required vs. preferred skill overlap, interactive prep checklist, and optional Gemini insights.
- **Career Explorer**: Real skill-demand chart computed directly from `data/job_roles.csv` alongside explicitly labeled **illustrative** US-market compensation benchmark ranges and role progressions.
- **AI Copilot**: Context-aware conversational career assistant with suggested prompts, safe React Markdown rendering (`SafeMarkdown`), local conversation history, distinct error styling, and PII-redacted Gemini integration (with transparent rule-based fallback).
- **Interview Studio**: Role-specific Technical, Coding, Behavioral, and HR question bank with structured practice evaluation (`clarity`, `technicalDepth`, `structure`, strengths, improvements, follow-up prompt).

### Growth & Export
- **Skill Gaps**: Distribution chart, live **What-If Skill Simulator** (`0.60 × weightedCoverage + 0.40 × cosine` recalculation as missing skills are toggled, auto-resetting on role/resume change), and filterable status matrix.
- **Learning Hub (Roadmap)**: Weekly schedule with study topics, practice tasks, milestones, estimated hours, official resources, browser-saved completion tracking, and optional Gemini study strategy coaching.
- **Project Engine**: Tailored Beginner, Intermediate, and Advanced portfolio builds with features, milestones, and GitHub deliverables targeting missing core skills.
- **Application Tracker**: Local browser-persisted Kanban board and List table (`localStorage`) for tracking saved, applied, interviewing, offer, and archived roles with safe external URL checks.
- **Writing Review**: Bullet-point and project rewrite assistant producing action-verb upgrades, suggested wording, keyword hints, and section advice without inventing facts.
- **Reports**: Downloadable multi-page vector PDF analysis reports (Obsidian/Alabaster/Vermilion PDFKit design with dynamic footer sizing and filename truncation) and `.txt` summaries.
- **Command Palette (`⌘K` / `Ctrl+K`)**: Keyboard-navigable quick launcher for jumping to any view, switching target roles, loading sample resumes, or toggling light/dark theme.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 8, Framer Motion, Recharts, Lucide React
- **Backend / Serverless**: Express 5, Node.js 22, Zod, Multer (in-memory storage), Vercel Serverless Function adapter (`api/index.ts` + `vercel.json`)
- **Document & PDF Processing**: `unpdf` (PDF extraction), `mammoth` (DOCX extraction), `pdfkit` (vector PDF generation)
- **AI Integration**: `@google/genai` (server-side only, 12s timeout, low-latency thinking config, deterministic rule-based fallbacks when `GEMINI_API_KEY` is unset or unavailable)

---

## API Routes (16 Endpoints)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Runtime health, AI configuration status, max upload size |
| `GET` | `/api/roles` | 15-role catalog, 92 skills metadata, 4 sample resumes |
| `GET` | `/api/intelligence/meta?role=...` | Career path graph, skill demand & benchmarks, interview question bank |
| `POST` | `/api/analyze` | Analyze uploaded PDF/DOCX, sample ID, or pasted text |
| `POST` | `/api/analyze-target` | Targeted gap analysis and roadmap for a chosen role |
| `POST` | `/api/ats-simulate` | ATS simulation estimate + 7-axis readiness radar |
| `POST` | `/api/compare-resumes` | Diff two PDF/DOCX files or two pasted resume texts |
| `POST` | `/api/projects/recommend` | Tailored portfolio project generator by difficulty level |
| `POST` | `/api/match-jd` | Compare resume skills against uploaded/pasted job description |
| `POST` | `/api/ai/copilot` | Context-aware career copilot (rate-limited, Gemini + fallback) |
| `POST` | `/api/ai/interview-eval` | Structured interview answer feedback (rate-limited, Gemini + fallback) |
| `POST` | `/api/ai/resume-feedback` | Bullet rewrites & writing critique (rate-limited, Gemini + fallback) |
| `POST` | `/api/ai/roadmap-guide` | Strategic roadmap coaching (rate-limited, Gemini + fallback) |
| `POST` | `/api/report/txt` | Downloadable plain-text report |
| `POST` | `/api/report/pdf` | Downloadable multi-page PDFKit report |
| `POST` | `/api/builder/pdf` | Export Modern or Classic built resume to PDF |

---

## Project Structure

```text
├── api/
│   └── index.ts                   # Vercel serverless adapter exporting Express app
├── vercel.json                    # Vercel rewrites & dataset/PDFKit font bundling
├── server.ts                      # Express API server, security headers, rate limiter, Vite middleware
├── lib/
│   ├── csv.ts                     # RFC-4180 CSV parser
│   ├── resumeParser.ts            # PDF/DOCX/TXT in-memory validation & extraction
│   ├── textCleaner.ts             # PII redaction, cleaning, sections, clarity checks
│   ├── skillExtractor.ts          # 92-skill technical & soft extractor (boundary-safe)
│   ├── jobMatcher.ts              # TF-IDF cosine + weighted coverage + JD matcher
│   ├── roadmapGenerator.ts        # Roadmaps, tips & resume quality rubric
│   ├── careerIntelligence.ts      # ATS sim, radar, compare, projects, graph, demand, interview bank
│   ├── resumeBuilderPdf.ts        # Modern/Classic PDF resume builder export
│   ├── geminiService.ts           # Server-side @google/genai wrapper + 12s timeout + fallbacks
│   ├── pdfReportGenerator.ts      # PDFKit multi-page vector PDF report generator
│   └── pipeline.ts                # End-to-end orchestration & resilient data loader
├── data/
│   ├── skill_dictionary.csv       # 92 technical & soft skills with learning metadata
│   ├── job_roles.csv              # 15 structured career profiles
│   ├── career_profiles.json       # Tools, responsibilities, projects & curated resources
│   └── sample_resumes.json        # 4 synthetic anonymised test resumes
├── src/
│   ├── App.tsx                    # Workspace shell, AnimatePresence transitions, local state
│   ├── lib/api.ts                 # Typed frontend API client
│   ├── types.ts                   # Shared TypeScript interfaces
│   └── components/
│       ├── ui/MotionPrimitives.tsx # BrandMark, AnimatedCounter, SpotlightCard, SafeMarkdown
│       └── ...                    # LandingPage, Layout, CommandPalette & 18 workspace views
└── tests/
    └── run_tests.ts               # Automated unit, integration, regression & HTTP test suite (27 tests)
```

---

## Local Setup & Commands

1. Install dependencies (Node.js 22+):
   ```bash
   npm install
   ```
2. Optional: create `.env` from `.env.example` and add `GEMINI_API_KEY` for live Gemini responses. Without a key, all features run using deterministic rule-based fallbacks.
   ```bash
   cp .env.example .env
   ```
3. Run the automated test suite (27 tests):
   ```bash
   npm test
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```
5. Start the development server (`http://localhost:3000`):
   ```bash
   npm run dev
   ```
6. Start in production mode:
   ```bash
   npm start
   ```

---

## Deploying to Vercel (Free Hobby Tier)

1. Push your latest commit to GitHub (`main` branch).
2. Import the repository in [Vercel](https://vercel.com/) — `vercel.json` and `api/index.ts` automatically configure the Express API and bundle `data/**` + PDFKit font metrics.
3. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables** (optional; required only for live Gemini output).
4. Redeploy from the Vercel dashboard or push to `main` to trigger an automatic build.

```bash
git status
git add .
git commit -m "Finalize CareerLens AI: Round 2 QA fixes, regression tests, and docs"
git push origin main
```

---

## Security, Privacy & Reliability

- **Zero disk persistence**: Uploaded resumes are processed strictly in memory (5 MB max) and never written to disk or stored on a server.
- **PII redaction**: Emails, phone numbers, URLs, and protected fields are redacted prior to scoring and before any optional Gemini call.
- **API hardening**: Strict Zod payload validation matching real `AnalysisResult` schemas, sanitized error responses, disabled `x-powered-by`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and per-IP rate limiting on `/api/ai/*` (25 requests / minute → `HTTP 429`).
- **Safe rendering**: All AI Markdown output renders through a custom React parser (`SafeMarkdown`) with zero raw HTML injection.

## Verification & QA Status

- **TypeScript (`npm run lint`)**: `0` errors.
- **Production build (`npm run build`)**: Passed cleanly via Vite 8 (`1.14s`, JS `1,387 kB` / `385 kB` gzip, CSS `63 kB` / `11 kB` gzip).
- **Automated suite (`npm test`)**: **27 / 27 passed** — covers dataset integrity, file validation, PII redaction, boundary-safe skill extraction, PDF/DOCX parsing & corruption handling, real `AnalysisResult` HTTP roundtrips across `/api/analyze` → `/api/analyze-target` → `/api/ats-simulate` → `/api/report/txt` → `/api/report/pdf`, JD matcher sanitization, compare bounds, builder PDF exports, deterministic tie-breaking, long-filename PDF safety, AI fallback honesty, and `HTTP 429` rate limiting.
- **Known limits**: Scanned/image-only PDFs are not OCR-parsed; match/ATS/radar/interview scores are heuristic estimates for learning guidance; salary bands are explicitly labeled illustrative estimates; automated Playwright/Chromium browser screenshot checks were not run in the build container.
