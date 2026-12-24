/** Server-side PDF Resume Builder export with 2 crisp templates (Modern & Classic). */
import PDFDocument from 'pdfkit';
import { z } from 'zod';

export const BuilderResumeSchema = z.object({
  template: z.enum(['modern', 'classic']).default('modern'),
  fullName: z.string().min(1).max(120),
  headline: z.string().max(160).default(''),
  email: z.string().max(120).default(''),
  phone: z.string().max(60).default(''),
  location: z.string().max(120).default(''),
  summary: z.string().max(1200).default(''),
  skills: z.string().max(1200).default(''),
  experience: z
    .array(
      z.object({
        role: z.string().max(120),
        company: z.string().max(120),
        period: z.string().max(80),
        bullets: z.string().max(1200),
      })
    )
    .max(10)
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().max(120),
        stack: z.string().max(180),
        description: z.string().max(1000),
      })
    )
    .max(10)
    .default([]),
  education: z.string().max(600).default(''),
});

export type BuilderResumeInput = z.infer<typeof BuilderResumeSchema>;

export function generateBuilderResumePdf(data: BuilderResumeInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 44 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const accent = data.template === 'modern' ? '#D93800' : '#0C0C0D';
    const textDark = '#0C0C0D';
    const textMuted = '#585A60';
    const divider = '#D4D2CC';
    const width = doc.page.width - 88;

    const sectionTitle = (title: string) => {
      doc.moveDown(0.75);
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor(accent).text(title.toUpperCase());
      doc.moveTo(44, doc.y + 2).lineTo(44 + width, doc.y + 2).lineWidth(0.7).strokeColor(divider).stroke();
      doc.moveDown(0.4);
    };

    if (data.template === 'modern') {
      doc.rect(0, 0, doc.page.width, 84).fill('#070708');
      doc.font('Helvetica-Bold').fontSize(22).fillColor('#F4F2EC').text(data.fullName, 44, 22);
      if (data.headline) {
        doc.font('Helvetica').fontSize(10.5).fillColor('#FF4F17').text(data.headline, 44, 48);
      }
      const contact = [data.email, data.phone, data.location].filter(Boolean).join('  ·  ');
      if (contact) {
        doc.font('Helvetica').fontSize(8.5).fillColor('#CBD5E1').text(contact, 44, 65);
      }
      doc.y = 98;
    } else {
      doc.font('Helvetica-Bold').fontSize(21).fillColor(textDark).text(data.fullName, { align: 'center' });
      if (data.headline) {
        doc.font('Helvetica').fontSize(10.5).fillColor(textMuted).text(data.headline, { align: 'center' });
      }
      const contact = [data.email, data.phone, data.location].filter(Boolean).join('  |  ');
      if (contact) {
        doc.font('Helvetica').fontSize(8.5).fillColor(textMuted).text(contact, { align: 'center' });
      }
      doc.moveDown(0.3);
      doc.moveTo(44, doc.y).lineTo(44 + width, doc.y).lineWidth(1).strokeColor(textDark).stroke();
      doc.moveDown(0.3);
    }

    if (data.summary.trim()) {
      sectionTitle('Summary');
      doc.font('Helvetica').fontSize(9.5).fillColor(textDark).text(data.summary.trim(), { lineGap: 2 });
    }

    if (data.skills.trim()) {
      sectionTitle('Skills');
      doc.font('Helvetica').fontSize(9.5).fillColor(textDark).text(data.skills.trim(), { lineGap: 2 });
    }

    if (data.experience.length > 0) {
      sectionTitle('Experience');
      data.experience.forEach((exp) => {
        if (!exp.role && !exp.company) return;
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(textDark)
          .text(`${exp.role}${exp.company ? ` — ${exp.company}` : ''}`, { continued: Boolean(exp.period) });
        if (exp.period) {
          doc.font('Helvetica').fontSize(9).fillColor(textMuted).text(`  (${exp.period})`);
        }
        exp.bullets
          .split(/\r?\n/)
          .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
          .filter(Boolean)
          .forEach((b) => {
            doc.font('Helvetica').fontSize(9).fillColor(textMuted).text(`•  ${b}`, { indent: 8, lineGap: 1.5 });
          });
        doc.moveDown(0.4);
      });
    }

    if (data.projects.length > 0) {
      sectionTitle('Projects');
      data.projects.forEach((p) => {
        if (!p.name) return;
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(textDark)
          .text(p.name, { continued: Boolean(p.stack) });
        if (p.stack) {
          doc.font('Helvetica').fontSize(8.5).fillColor(accent).text(`  ·  ${p.stack}`);
        }
        if (p.description.trim()) {
          doc.font('Helvetica').fontSize(9).fillColor(textMuted).text(p.description.trim(), { lineGap: 1.5 });
        }
        doc.moveDown(0.35);
      });
    }

    if (data.education.trim()) {
      sectionTitle('Education');
      doc.font('Helvetica').fontSize(9.5).fillColor(textDark).text(data.education.trim(), { lineGap: 2 });
    }

    doc.end();
  });
}
