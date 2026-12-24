# CareerLens AI

**Your Career. Decoded by AI.**

CareerLens AI is a full-stack Career Intelligence Platform transformed from the **AI Resume Analyzer and Job Recommendation System** repository. Because this deployment runtime runs Node.js 22 (without Python/Streamlit), the original Python/Streamlit pipeline has been faithfully ported and expanded into a React + TypeScript + Tailwind CSS v4 + Express application featuring an Optical Obsidian / Gallery Alabaster / Signal Vermilion editorial design system, `⌘K` / `Ctrl+K` command palette, interactive visualizations, and 18 workspace views while preserving every core extraction and matching algorithm.

## Key Features (18 Workspace Views + Landing)

### Overview
- **Landing Page**: Editorial showcase with optical glass parallax hero, scroll progress rail, live role-profile preview switcher from real datasets, interactive Before/After Bullet Rewrite Lab, architectural studio plates, ruled system index, FAQ accordion, and light/dark theme toggle.
- **Career Dashboard**: Profile overview, overall quality score, detected skills, strongest categories, top recommended roles, missing skills, and readiness indicators (strictly derived from the user's resume).

### Resume & Screening
- **Resume Analyzer**: In-memory PDF & DOCX drag-and-drop uploads (max 5 MB) with validation, corrupted/blank/password-protected error handling, text preview, section completeness checks, duplicate-line and vague-phrasing audits, and PII redaction counts. Also includes 4 synthetic anonymised sample resumes.
- **ATS Simulator**: Automated compatibility estimate with animated score ring, keyword coverage, section/formatting/readability/impact breakdowns, optional job-description override, action-verb & quantified-outcome counts, and explicit heuristic disclaimer.
- **Version Compare**: Upload two PDF/DOCX resumes (or paste two versions) to compare added/removed skills, section changes, quality/word-count deltas, and role score shifts across all 15 roles.
- **Resume Builder**: Split editor + live preview supporting **Modern** and **Classic** templates, editable Projects section, live target-role keyword coverage meter, and server-side PDFKit export.

### Career & AI
- **Career Radar**: 7-axis Recharts readiness radar (`Technical Skills`, `Communication`, `Problem Solving`, `Projects`, `Experience`, `Education`, `Role Alignment`) paired with an interactive domain-filtered SVG Skill Constellation.
- **Job Matches**: Ranks 15 structured roles using `60% weighted skill coverage (core skills 2×) + 40% TF-IDF cosine similarity`, distinguishing project/experience-backed skills from listed-only skills.
- **JD Matcher**: Upload or paste a `.pdf`, `.docx`, or `.txt` job description for required vs. preferred skill overlap, interactive checklist, and optional Gemini insights.
- **Career Paths**: Interactive SVG directed network graph of all 15 roles with track filtering, shortest multi-hop transition route finder (BFS), and bridge skills between hops.
- **AI Copilot**: Context-aware conversational career assistant with suggested prompts, safe Markdown rendering (`SafeMarkdown`), local conversation history, and PII-redacted Gemini Interactions API integration (with honest rule-based fallback).
- **Interview Studio**: Role-specific Technical, Coding, Behavioral, and HR question bank with structured practice evaluation (`clarity`, `technicalDepth`, `structure`, strengths, improvements, follow-up prompt).
- **Career Explorer**: Real skill-demand chart computed directly from `data/job_roles.csv` alongside explicitly labeled **illustrative** US-market compensation benchmark ranges and role progressions.
- **Applications Tracker**: Local browser-persisted Kanban board and List table (`localStorage`) for tracking saved, applied, interview, offer, and archived roles with safe external URL checks.

### Growth & Export
- **Skill Gaps**: Interactive chart, live **What-If Skill Simulator** (`0.60 × weightedCoverage + 0.40 × cosine` recalculation as skills are toggled), and filterable matrix covering backed skills, skills needing evidence, missing core skills, and missing optional skills.
- **Learning Hub (Roadmap)**: Weekly schedule with study topics, practice tasks, milestones, estimated hours, official resources, and browser-saved completion tracking.
- **Project Engine**: Tailored Beginner, Intermediate, and Advanced portfolio builds with milestones, features, learning outcomes, and GitHub deliverables targeting missing core skills.
- **AI Assistant**: Dedicated writing review producing action-verb upgrades, bullet rewrites, keyword hints, and section advice without inventing facts.
- **Reports**: Downloadable multi-page vector PDF analysis reports (via PDFKit) and `.txt` summaries.
- **Command Palette (`⌘K` / `Ctrl+K`)**: Instant keyboard-navigable launcher for jumping to any view, switching target roles, loading sample resumes, or toggling light/dark theme.

## API Routes

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Runtime health, AI configuration status, max upload size |
| `GET` | `/api/roles` | 15 role catalog, 92 skills metadata, 4 sample resumes |
| `GET` | `/api/intelligence/meta?role=...` | Career path graph, skill demand & benchmarks, interview question bank |
| `POST` | `/api/analyze` | Analyze uploaded PDF/DOCX, sample ID, or pasted text |
| `POST` | `/api/analyze-target` | Targeted gap analysis and roadmap for a chosen role |
| `POST` | `/api/ats-simulate` | ATS simulation estimate + 7-axis readiness radar |
| `POST` | `/api/compare-resumes` | Diff two PDF/DOCX files or two pasted resume texts |
| `POST` | `/api/projects/recommend` | Tailored portfolio project generator by level |
| `POST` | `/api/match-jd` | Compare resume skills against uploaded/pasted job description |
| `POST` | `/api/ai/copilot` | Context-aware career copilot (Gemini + rule-based fallback) |
| `POST` | `/api/ai/interview-eval` | Structured interview answer feedback (Gemini + fallback) |
| `POST` | `/api/ai/resume-feedback` | Bullet rewrites & writing critique (Gemini + fallback) |
| `POST` | `/api/ai/roadmap-guide` | Strategic roadmap coaching (Gemini + fallback) |
| `POST` | `/api/report/txt` | Downloadable plain-text report |
| `POST` | `/api/report/pdf` | Downloadable multi-page PDFKit report |
| `POST` | `/api/builder/pdf` | Export Modern or Classic built resume to PDF |

## Project Structure

```text
├── server.ts                      # Express server, API routes, Vite middleware
├── lib/
│   ├── csv.ts                     # RFC-4180 CSV parser
│   ├── resumeParser.ts            # PDF/DOCX/TXT in-memory validation & extraction
│   ├── textCleaner.ts             # PII redaction, cleaning, sections, clarity checks
│   ├── skillExtractor.ts          # 92-skill technical & soft extractor
│   ├── jobMatcher.ts              # TF-IDF cosine + weighted coverage + JD matcher
│   ├── roadmapGenerator.ts        # Roadmaps, tips & resume quality rubric
│   ├── careerIntelligence.ts      # ATS sim, radar, compare, projects, graph, demand, interview bank
│   ├── resumeBuilderPdf.ts        # Modern/Classic PDF resume builder export
│   ├── geminiService.ts           # Server-side @google/genai integration + honest fallbacks
│   ├── pdfReportGenerator.ts      # PDFKit multi-page vector PDF report generator
│   └── pipeline.ts                # End-to-end orchestration & catalog loader
├── data/
│   ├── skill_dictionary.csv       # 92 technical & soft skills with learning metadata
│   ├── job_roles.csv              # 15 structured career profiles
│   ├── career_profiles.json       # Tools, responsibilities, projects & resources
│   └── sample_resumes.json        # 4 synthetic anonymised test resumes
├── src/
│   ├── App.tsx                    # Workspace shell, AnimatePresence transitions, MotionConfig
│   ├── lib/api.ts                 # Typed API client
│   ├── types.ts                   # Shared frontend/backend TypeScript interfaces
│   └── components/
│       ├── ui/MotionPrimitives.tsx # BrandMark, AnimatedCounter, SpotlightCard, SafeMarkdown, etc.
│       └── ...                    # All 17 feature views & responsive Layout
└── tests/
    └── run_tests.ts               # Automated verification suite (20 tests)
```

## Setup & Local Run

1. Install dependencies (Node.js 22+):
   ```bash
   npm install
   ```
2. Optional: configure `GEMINI_API_KEY` in `.env` (see `.env.example`) for live Gemini writing feedback, copilot chat, JD analysis, and interview evaluation. Without it, every feature works with honest, deterministic rule-based fallbacks.
3. Run the automated test suite (20 tests):
   ```bash
   npm test
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```
5. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
6. Run the production server:
   ```bash
   npm start
   ```

## Privacy & Limitations

- Uploaded resumes are processed strictly in memory (5 MB max) and never persisted to disk or a database.
- Emails, phone numbers, URLs, and protected attributes are redacted prior to scoring and before any optional Gemini API call.
- **Estimates only**: Match scores, ATS scores, readiness radar axes, and interview evaluation scores are automated heuristics for learning guidance — not guarantees of hiring outcomes.
- **Compensation data**: Salary bands shown in Career Explorer are explicitly labeled **illustrative estimates**, not live market feeds.
- **No OCR**: Image-only / scanned PDFs cannot be extracted in this runtime.
- **AI Key**: Set `GEMINI_API_KEY` in your deployment environment to switch AI modules from rule-based fallbacks to live Gemini (`gemini-helium`).

## Push to GitHub

```bash
git status
git add .
git commit -m "Upgrade CareerLens AI to next-generation career intelligence platform"
git push origin main
```
