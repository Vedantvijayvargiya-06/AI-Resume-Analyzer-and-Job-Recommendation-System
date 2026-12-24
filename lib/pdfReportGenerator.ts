/** Server-side PDF Report Generator using PDFKit with vector charts and clean multi-page formatting. */
import PDFDocument from 'pdfkit';
import type { AnalysisResult, TargetAnalysis } from './pipeline.js';
import { DISCLAIMER } from './roadmapGenerator.js';

export function generatePdfReportBuffer(
  result: AnalysisResult,
  target: TargetAnalysis
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 46, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const indigo = '#4F46E5';
    const slate900 = '#0F172A';
    const slate600 = '#475569';
    const slate200 = '#E2E8F0';
    const emerald = '#16A34A';
    const amber = '#D97706';
    const pageWidth = doc.page.width - 92;

    const ensureSpace = (needed: number) => {
      if (doc.y + needed > doc.page.height - 56) {
        doc.addPage();
      }
    };

    const drawSectionHeading = (title: string) => {
      ensureSpace(44);
      doc.moveDown(0.9);
      doc.font('Helvetica-Bold').fontSize(13).fillColor(slate900).text(title);
      doc.moveTo(46, doc.y + 3).lineTo(46 + pageWidth, doc.y + 3).lineWidth(0.75).strokeColor(slate200).stroke();
      doc.moveDown(0.6);
    };

    // Header band
    doc.rect(0, 0, doc.page.width, 96).fill(slate900);
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#FFFFFF').text('CareerLens AI', 46, 28);
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#CBD5E1')
      .text('Career Intelligence & Resume Analysis Report', 46, 54);
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#94A3B8')
      .text(`Generated ${new Date().toISOString().slice(0, 10)}  |  File: ${result.filename}`, 46, 72);

    doc.y = 114;

    // Executive Summary KPIs
    const kpis = [
      { label: 'Target Role Match', value: `${Math.round(target.score)}%`, sub: target.label },
      { label: 'Skills Detected', value: String(Object.keys(result.found).length), sub: `${result.technical_skills.length} tech / ${result.soft_skills.length} soft` },
      { label: 'Profile Quality', value: `${result.quality.overall_score}/100`, sub: `${result.quality.word_count} words` },
      { label: 'Missing Core Skills', value: String(target.missing_core.length), sub: target.role },
    ];
    const cardW = (pageWidth - 24) / 4;
    const startY = doc.y;
    kpis.forEach((k, i) => {
      const x = 46 + i * (cardW + 8);
      doc.roundedRect(x, startY, cardW, 64, 6).lineWidth(0.75).strokeColor(slate200).fillAndStroke('#F8FAFC', slate200);
      doc.font('Helvetica').fontSize(8).fillColor(slate600).text(k.label, x + 10, startY + 10, { width: cardW - 20 });
      doc.font('Helvetica-Bold').fontSize(16).fillColor(indigo).text(k.value, x + 10, startY + 24, { width: cardW - 20 });
      doc.font('Helvetica').fontSize(7.5).fillColor(slate600).text(k.sub, x + 10, startY + 46, { width: cardW - 20, ellipsis: true });
    });
    doc.y = startY + 78;

    // Top 5 Recommended Roles Chart (vector bars)
    drawSectionHeading('Top 5 Recommended Job Roles');
    const top5 = result.ranking.slice(0, 5);
    top5.forEach((r) => {
      ensureSpace(26);
      const rowY = doc.y;
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(slate900).text(`${r.rank}. ${r.role}`, 46, rowY, { width: 165 });
      const barX = 216;
      const barW = pageWidth - 220;
      doc.roundedRect(barX, rowY + 2, barW, 11, 3).fill('#E2E8F0');
      const fillW = Math.max(4, (Math.min(100, r.score) / 100) * barW);
      doc.roundedRect(barX, rowY + 2, fillW, 11, 3).fill(r.role === target.role ? indigo : '#0891B2');
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(slate900)
        .text(`${r.score.toFixed(1)}%`, barX + barW + 8, rowY, { width: 42, align: 'right' });
      doc.font('Helvetica').fontSize(7.5).fillColor(slate600).text(
        `Coverage ${r.coverage.toFixed(1)}%  |  TF-IDF Cosine ${r.cosine.toFixed(1)}%`,
        barX,
        rowY + 15
      );
      doc.y = rowY + 28;
    });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(slate600)
      .text('Formula: 60% weighted skill coverage (core skills count 2x) + 40% TF-IDF cosine similarity.', 46, doc.y + 2);

    // Extracted Skills by Category
    drawSectionHeading('Extracted Skills by Category');
    for (const [cat, skills] of Object.entries(result.by_category)) {
      ensureSpace(22);
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(slate900)
        .text(`${cat}: `, { continued: true })
        .font('Helvetica')
        .fillColor(slate600)
        .text(skills.join(', '));
      doc.moveDown(0.25);
    }

    // Skill Gap Analysis for Target Role
    drawSectionHeading(`Skill Gap Analysis — ${target.role}`);
    const gapBlocks = [
      { title: 'Matched Skills', items: target.matched, color: emerald },
      { title: 'Partially Matched (Needs Project Evidence)', items: target.weak, color: amber },
      { title: 'Missing Core Skills', items: target.missing_core, color: '#DC2626' },
      { title: 'Missing Nice-to-Have Skills', items: target.missing_optional, color: slate600 },
    ];
    for (const block of gapBlocks) {
      ensureSpace(28);
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(block.color).text(block.title);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(slate600)
        .text(block.items.length > 0 ? block.items.join(', ') : 'None');
      doc.moveDown(0.4);
    }

    // Personalized Learning Roadmap
    drawSectionHeading(`Weekly Learning Roadmap (${target.role})`);
    if (target.roadmap.length === 0) {
      doc.font('Helvetica').fontSize(9.5).fillColor(emerald).text('No skill gaps found for the mapped skills in this role.');
    } else {
      target.roadmap.forEach((item) => {
        ensureSpace(46);
        const y = doc.y;
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(indigo)
          .text(`${item.weeks}  ·  ${item.skill} (${item.priority}, ~${item.hours}h)`, 46, y);
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(slate900)
          .text(`Topic: ${item.topic}`, 46, y + 12, { width: pageWidth });
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(slate600)
          .text(`Practice: ${item.practice}  |  Milestone: ${item.milestone}`, 46, doc.y + 1, {
            width: pageWidth,
          });
        doc.moveDown(0.45);
      });
    }

    // Resume Quality & Improvement Suggestions
    drawSectionHeading('Resume Quality & Improvement Suggestions');
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(slate600)
      .text(
        `Detected sections: ${result.quality.detected_sections.join(', ') || 'None'}  |  ` +
          `Missing sections: ${result.quality.missing_sections.join(', ') || 'None'}`
      );
    doc.moveDown(0.4);
    for (const tip of target.tips) {
      ensureSpace(18);
      doc.font('Helvetica').fontSize(9).fillColor(slate900).text(`•  ${tip}`, { width: pageWidth });
      doc.moveDown(0.2);
    }

    // Responsible AI Disclaimer Footer
    ensureSpace(48);
    doc.moveDown(1);
    doc.rect(46, doc.y, pageWidth, 42).fill('#F1F5F9');
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(slate600)
      .text(`Responsible AI Notice: ${DISCLAIMER}`, 56, doc.y + 10, { width: pageWidth - 20 });

    doc.end();
  });
}
