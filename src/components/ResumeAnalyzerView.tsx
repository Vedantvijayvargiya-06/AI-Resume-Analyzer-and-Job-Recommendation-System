import { useRef, useState, type DragEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2, FileText, ShieldCheck, Upload } from 'lucide-react';
import type { AnalysisResult, SampleResumeSummary } from '../types';
import { SectionHeading } from './ui/MotionPrimitives';

interface ResumeAnalyzerViewProps {
  result: AnalysisResult | null;
  samples: SampleResumeSummary[];
  loading: boolean;
  error: string | null;
  onUploadFile: (file: File) => void;
  onTrySample: (sampleId: string) => void;
  onAnalyzeText: (text: string, filename: string) => void;
}

export function ResumeAnalyzerView({
  result,
  samples,
  loading,
  error,
  onUploadFile,
  onTrySample,
  onAnalyzeText,
}: ResumeAnalyzerViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFile = (file: File) => {
    setSelectedFile(file);
    onUploadFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-10">
      <SectionHeading
        index="01. Resume & Screening"
        title="Resume Analyzer"
        subtitle="Files are parsed strictly in memory (5 MB max). Personal identifiers and protected attributes are redacted before scoring."
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex border border-black/15 dark:border-white/15">
          <button
            onClick={() => setMode('upload')}
            className={`px-5 py-2 text-xs font-semibold transition-colors ${
              mode === 'upload'
                ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
            }`}
          >
            Upload PDF / DOCX
          </button>
          <button
            onClick={() => setMode('paste')}
            className={`px-5 py-2 text-xs font-semibold transition-colors ${
              mode === 'paste'
                ? 'bg-[#0C0C0D] text-[#F4F2EC] dark:bg-[#F4F2EC] dark:text-[#070708]'
                : 'text-[#585A60] hover:text-[#0C0C0D] dark:text-[#92959C] dark:hover:text-[#F4F2EC]'
            }`}
          >
            Paste Resume Text
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[#585A60] dark:text-[#92959C]">Try sample:</span>
          {samples.map((s) => (
            <button
              key={s.id}
              onClick={() => onTrySample(s.id)}
              disabled={loading}
              className="border border-black/12 px-2.5 py-1 text-xs transition-colors hover:border-[#D93800] hover:text-[#D93800] dark:border-white/15 dark:hover:border-[#FF4F17] dark:hover:text-[#FF4F17]"
            >
              {s.targetRole}
            </button>
          ))}
        </div>
      </div>

      {/* Signature Upload / Scan Aperture */}
      {mode === 'upload' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !loading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && !loading && inputRef.current?.click()}
          className={`group relative cursor-pointer overflow-hidden border px-8 py-16 text-center transition-colors sm:py-20 ${
            dragging
              ? 'border-[#D93800] bg-[#D93800]/[0.06] dark:border-[#FF4F17] dark:bg-[#FF4F17]/[0.08]'
              : 'border-dashed border-black/25 bg-white hover:border-[#0C0C0D] dark:border-white/25 dark:bg-[#0E0F11] dark:hover:border-[#F4F2EC]'
          }`}
        >
          {/* Architectural Corner Reticles */}
          <span className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l border-t border-[#D93800] dark:border-[#FF4F17]" />
          <span className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r border-t border-[#D93800] dark:border-[#FF4F17]" />
          <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l border-[#D93800] dark:border-[#FF4F17]" />
          <span className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b border-r border-[#D93800] dark:border-[#FF4F17]" />

          {/* Active Scan Beam when server is genuinely parsing */}
          {loading && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/10">
              <div className="animate-beam-sweep h-full w-1/2 bg-[#FF4F17]" />
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />

          <div className="mx-auto flex max-w-md flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center border border-black/15 bg-[#FAF9F6] transition-transform duration-200 group-hover:scale-105 dark:border-white/15 dark:bg-[#141518]">
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
                  className="h-5 w-5 border-2 border-[#D93800] border-t-transparent dark:border-[#FF4F17]"
                />
              ) : (
                <Upload className="h-5 w-5 text-[#D93800] dark:text-[#FF4F17]" />
              )}
            </div>
            <h3 className="mt-6 font-display text-xl font-semibold">
              {loading
                ? 'Extracting and redacting document in memory...'
                : dragging
                  ? 'Drop your resume to start parsing'
                  : 'Drop a PDF or DOCX resume here'}
            </h3>
            <p className="mt-2 text-sm text-[#585A60] dark:text-[#92959C]">
              {selectedFile && !loading
                ? `Last selected: ${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                : 'Click to browse files · Maximum 5 MB · No OCR for scanned images'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0E0F11]">
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={9}
            placeholder="Paste your resume text (Summary, Skills, Experience, Projects, Education)..."
            className="w-full resize-y border border-black/15 bg-[#FAF9F6] p-4 font-mono text-xs leading-relaxed text-[#0C0C0D] focus:border-[#D93800] dark:border-white/15 dark:bg-[#070708] dark:text-[#F4F2EC] dark:focus:border-[#FF4F17]"
          />
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs tabular-nums text-[#585A60] dark:text-[#92959C]">
              {pastedText.length} characters
            </span>
            <button
              onClick={() => onAnalyzeText(pastedText, 'pasted_resume.txt')}
              disabled={loading || pastedText.trim().length < 30}
              className="bg-[#D93800] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C0C0D] disabled:opacity-45 dark:bg-[#FF4F17] dark:text-[#070708] dark:hover:bg-[#F4F2EC]"
            >
              {loading ? 'Analyzing...' : 'Analyze Text'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 border border-red-500/40 bg-red-500/[0.06] p-4 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results View */}
      <AnimatePresence>
        {result && (
          <motion.div
            key={result.analyzed_at}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            {/* Completion Ledger Bar */}
            <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0E0F11] sm:grid-cols-4 sm:divide-y-0">
              <div className="p-5">
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Quality score</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{result.quality.overall_score}/100</p>
              </div>
              <div className="p-5">
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Word count</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{result.quality.word_count}</p>
              </div>
              <div className="p-5">
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">Skills matched</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#D93800] dark:text-[#FF4F17]">
                  {Object.keys(result.found).length}
                </p>
              </div>
              <div className="p-5">
                <p className="font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">PII redacted</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                  {result.pii_redacted.emailsRedacted +
                    result.pii_redacted.phonesRedacted +
                    result.pii_redacted.urlsRedacted +
                    result.pii_redacted.protectedFieldsRedacted}
                </p>
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              {/* Extracted Text Preview */}
              <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11] lg:col-span-6">
                <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5 dark:border-white/10">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <FileText className="h-3.5 w-3.5 text-[#D93800] dark:text-[#FF4F17]" />
                    <span>Extracted Document Preview</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#585A60] dark:text-[#92959C]">
                    <ShieldCheck className="h-3 w-3" /> PII scrubbed
                  </span>
                </div>
                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap p-5 font-mono text-[11px] leading-relaxed text-[#383A40] dark:text-[#C5C7CD]">
                  {result.preview_text}
                </pre>
              </div>

              {/* Section Audit & Quality Findings */}
              <div className="space-y-6 lg:col-span-6">
                <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
                  <div className="border-b border-black/10 px-5 py-3.5 text-xs font-semibold dark:border-white/10">
                    Section Completeness Audit
                  </div>
                  <div className="divide-y divide-black/10 dark:divide-white/10">
                    {result.quality.section_feedback.map((sf) => (
                      <div key={sf.section} className="flex items-start justify-between gap-4 px-5 py-3.5 text-xs">
                        <div>
                          <p className="font-semibold text-[#0C0C0D] dark:text-[#F4F2EC]">{sf.section}</p>
                          <p className="mt-0.5 text-[#585A60] dark:text-[#92959C]">{sf.feedback}</p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 font-mono text-[11px] ${
                            sf.status === 'present'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[#D93800] dark:text-[#FF4F17]'
                          }`}
                        >
                          {sf.status === 'present' && <CheckCircle2 className="h-3 w-3" />}
                          {sf.status === 'present' ? 'Found' : 'Missing'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {result.quality.vague_statements.length > 0 && (
                  <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
                    <div className="border-b border-black/10 px-5 py-3.5 text-xs font-semibold dark:border-white/10">
                      Clarity Diagnostics ({result.quality.vague_statements.length})
                    </div>
                    <div className="divide-y divide-black/10 dark:divide-white/10">
                      {result.quality.vague_statements.slice(0, 4).map((v, idx) => (
                        <div key={idx} className="px-5 py-3 text-xs">
                          <p className="font-mono text-[#585A60] dark:text-[#92959C]">“{v.line}”</p>
                          <p className="mt-1 text-[#0C0C0D] dark:text-[#F4F2EC]">{v.suggestion}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Extracted Skills by Category Index */}
            <div className="border border-black/10 bg-white dark:border-white/10 dark:bg-[#0E0F11]">
              <div className="border-b border-black/10 px-6 py-4 dark:border-white/10">
                <h3 className="font-display text-base font-semibold">
                  Extracted Skills by Domain ({Object.keys(result.found).length})
                </h3>
              </div>
              <div className="divide-y divide-black/10 dark:divide-white/10">
                {Object.entries(result.by_category).map(([cat, skills]) => (
                  <div key={cat} className="grid gap-2 px-6 py-4 sm:grid-cols-12 sm:items-baseline">
                    <span className="font-mono text-xs text-[#D93800] dark:text-[#FF4F17] sm:col-span-3">
                      {cat}
                    </span>
                    <p className="text-sm text-[#0C0C0D] dark:text-[#F4F2EC] sm:col-span-9">
                      {skills.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
