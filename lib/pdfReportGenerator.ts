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

    const vermilion = '#D93800';
    const signalOrange = '#FF4F17';
    const obsidian = '#070708';
    const ink = '#0C0C0D';
    const muted = '#585A60';
    const border = '#D4D2CC';
    const paper = '#FAF9F6';
    const emerald = '#15803D';
    const amber = '#B45309';
    const pageWidth = doc.page.width - 92;

    const ensureSpace = (needed: number) => {
      if (doc.y + needed > doc.page.height - 56) {
        doc.addPage();
      }
    };

    const drawSectionHeading = (title: string) => {
      ensureSpace(44);
      doc.moveDown(0.9);
      doc.font('Helvetica-Bold').fontSize(13).fillColor(ink).text(title);
      doc.moveTo(46, doc.y + 3).lineTo(46 + pageWidth, doc.y + 3).lineWidth(0.75).strokeColor(border).stroke();
      doc.moveDown(0.6);
    };

    // Header band
    doc.rect(0, 0, doc.page.width, 96).fill(obsidian);
    doc.rect(0, 93, doc.page.width, 3).fill(signalOrange);
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#F4F2EC').text('CareerLens AI', 46, 26);
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor(signalOrange)
      .text('Career Intelligence & Resume Analysis Report', 46, 52);
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#C5C7CD')
      .text(`Generated ${new Date().toISOString().slice(0, 10)}  |  File: ${result.filename}`, 46, 70, {
        width: pageWidth,
        ellipsis: true,
      });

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
      doc.roundedRect(x, startY, cardW, 64, 2).lineWidth(0.75).strokeColor(border).fillAndStroke(paper, border);
      doc.font('Helvetica').fontSize(8).fillColor(muted).text(k.label, x + 10, startY + 10, { width: cardW - 20 });
      doc.font('Helvetica-Bold').fontSize(16).fillColor(vermilion).text(k.value, x + 10, startY + 24, { width: cardW - 20 });
      doc.font('Helvetica').fontSize(7.5).fillColor(muted).text(k.sub, x + 10, startY + 46, { width: cardW - 20, ellipsis: true });
    });
    doc.y = startY + 78;

    // Top 5 Recommended Roles Chart (vector bars)
    drawSectionHeading('Top 5 Recommended Job Roles');
    const top5 = result.ranking.slice(0, 5);
    top5.forEach((r) => {
      ensureSpace(26);
      const rowY = doc.y;
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(ink).text(`${r.rank}. ${r.role}`, 46, rowY, { width: 165, ellipsis: true });
      const barX = 216;
      const barW = pageWidth - 220;
      doc.rect(barX, rowY + 2, barW, 11).fill('#E5E3DC');
      const fillW = Math.max(4, (Math.min(100, Math.max(0, r.score)) / 100) * barW);
      doc.rect(barX, rowY + 2, fillW, 11).fill(r.role === target.role ? vermilion : ink);
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(ink)
        .text(`${r.score.toFixed(1)}%`, barX + barW + 8, rowY, { width: 42, align: 'right' });
      doc.font('Helvetica').fontSize(7.5).fillColor(muted).text(
        `Coverage ${r.coverage.toFixed(1)}%  |  TF-IDF Cosine ${r.cosine.toFixed(1)}%`,
        barX,
        rowY + 15
      );
      doc.y = rowY + 28;
    });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(muted)
      .text('Formula: 60% weighted skill coverage (core skills count 2x) + 40% TF-IDF cosine similarity.', 46, doc.y + 2);

    // Extracted Skills by Category
    drawSectionHeading('Extracted Skills by Category');
    for (const [cat, skills] of Object.entries(result.by_category)) {
      ensureSpace(22);
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(ink)
        .text(`${cat}: `, { continued: true })
        .font('Helvetica')
        .fillColor(muted)
        .text(skills.join(', '));
      doc.moveDown(0.25);
    }

    // Skill Gap Analysis for Target Role
    drawSectionHeading(`Skill Gap Analysis — ${target.role}`);
    const gapBlocks = [
      { title: 'Matched Skills', items: target.matched, color: emerald },
      { title: 'Partially Matched (Needs Project Evidence)', items: target.weak, color: amber },
      { title: 'Missing Core Skills', items: target.missing_core, color: vermilion },
      { title: 'Missing Nice-to-Have Skills', items: target.missing_optional, color: muted },
    ];
    for (const block of gapBlocks) {
      ensureSpace(28);
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(block.color).text(block.title);
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(muted)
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
          .fillColor(vermilion)
          .text(`${item.weeks}  ·  ${item.skill} (${item.priority}, ~${item.hours}h)`, 46, y, { width: pageWidth });
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(ink)
          .text(`Topic: ${item.topic}`, 46, doc.y + 2, { width: pageWidth });
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(muted)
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
      .fillColor(muted)
      .text(
        `Detected sections: ${result.quality.detected_sections.join(', ') || 'None'}  |  ` +
          `Missing sections: ${result.quality.missing_sections.join(', ') || 'None'}`,
        { width: pageWidth }
      );
    doc.moveDown(0.4);
    for (const tip of target.tips) {
      ensureSpace(18);
      doc.font('Helvetica').fontSize(9).fillColor(ink).text(`•  ${tip}`, { width: pageWidth });
      doc.moveDown(0.2);
    }

    // Responsible AI Disclaimer Footer (dynamic height so text never overflows)
    const noticeText = `Responsible AI Notice: ${DISCLAIMER}`;
    doc.font('Helvetica').fontSize(7.5);
    const noticeBoxH = Math.max(36, Math.ceil(doc.heightOfString(noticeText, { width: pageWidth - 20 })) + 18);
    ensureSpace(noticeBoxH + 16);
    doc.moveDown(1);
    const boxY = doc.y;
    doc.rect(46, boxY, pageWidth, noticeBoxH).lineWidth(0.5).strokeColor(border).fillAndStroke(paper, border);
    doc.font('Helvetica').fontSize(7.5).fillColor(muted).text(noticeText, 56, boxY + 9, { width: pageWidth - 20 });

    doc.end();
  });
}
