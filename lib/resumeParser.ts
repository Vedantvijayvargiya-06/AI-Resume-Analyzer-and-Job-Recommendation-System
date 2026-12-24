/** Module 1: resume & job description upload validation and safe in-memory text extraction. */
import path from 'node:path';
import mammoth from 'mammoth';
import { extractText as extractPdfPagesText } from 'unpdf';

export const MAX_MB = 5;
export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
export const ALLOWED_JD_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

export function validateFile(
  filename: string,
  sizeBytes: number,
  maxMb: number = MAX_MB,
  allowed: Set<string> = ALLOWED_EXTENSIONS
): [boolean, string] {
  const ext = path.extname(filename).toLowerCase();
  if (!allowed.has(ext)) {
    const exts = Array.from(allowed).map((e) => e.replace('.', '').toUpperCase());
    const allowedList =
      exts.length <= 1
        ? exts[0] ?? 'valid'
        : `${exts.slice(0, -1).join(', ')} or ${exts[exts.length - 1]}`;
    return [false, `Unsupported file type '${ext || 'unknown'}'. Please upload a ${allowedList} file.`];
  }
  if (sizeBytes <= 0) {
    return [false, 'The uploaded file is empty.'];
  }
  if (sizeBytes > maxMb * 1024 * 1024) {
    const mb = (sizeBytes / 1024 / 1024).toFixed(1);
    return [false, `File is too large (${mb} MB). Maximum allowed size is ${maxMb} MB.`];
  }
  return [true, 'OK'];
}

export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const result = await extractPdfPagesText(new Uint8Array(buffer), { mergePages: true });
    return Array.isArray(result.text) ? result.text.join('\n') : String(result.text ?? '');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password|encrypt/i.test(msg)) {
      throw new Error(
        'This PDF appears to be password-protected. Please remove the password protection and re-upload.'
      );
    }
    throw new Error(
      'Could not parse this PDF. The file may be corrupted or use an unsupported format. Try exporting a fresh text-based PDF.'
    );
  }
}

export async function extractDocxText(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? '';
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/encrypt|password/i.test(msg)) {
      throw new Error('This DOCX file appears to be password-protected. Please unlock it and re-upload.');
    }
    throw new Error(
      'Could not parse this DOCX file. The document may be corrupted or saved in an older binary .doc format.'
    );
  }
}

export async function extractText(
  buffer: Buffer,
  filename: string,
  options?: { allowTxt?: boolean; minChars?: number; label?: string }
): Promise<string> {
  const allowTxt = options?.allowTxt ?? false;
  const minChars = options?.minChars ?? 30;
  const label = options?.label ?? 'resume';
  const ext = path.extname(filename).toLowerCase();

  let text = '';
  if (ext === '.pdf') {
    text = await extractPdfText(buffer);
  } else if (ext === '.docx') {
    text = await extractDocxText(buffer);
  } else if (allowTxt && ext === '.txt') {
    text = buffer.toString('utf-8');
  } else {
    throw new Error(`Unsupported file type '${ext || 'unknown'}'. Use PDF or DOCX.`);
  }

  if (text.trim().length < minChars) {
    throw new Error(
      `No readable text found in this ${label}. The file may be a scanned image or blank. OCR is not enabled in this runtime — please upload a text-based PDF or DOCX.`
    );
  }
  return text;
}
