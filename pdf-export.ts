// ============================================
// Client-side PDF export of the final research report (jsPDF)
// Professional typography, section headings, page numbers, branding.
// Citations [sX] are preserved and the bibliography carries real URLs.
// ============================================

import { jsPDF } from 'jspdf';
import { VERDICT_LABEL, type ResearchResult } from '@/types/research';

const MARGIN = 18;
const PAGE_W = 210; // A4 mm
const PAGE_H = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

// Electric cyan / blue brand palette (matches the UI)
const ACCENT: [number, number, number] = hexToRgb('#22d3ee'); // cyan-400
const LINK: [number, number, number] = hexToRgb('#38bdf8'); // sky-400
const DARK: [number, number, number] = hexToRgb('#050a14'); // dark navy
const GRAY: [number, number, number] = hexToRgb('#52525b');

interface Ctx {
  doc: jsPDF;
  y: number;
}

function ensureSpace(ctx: Ctx, needed: number) {
  if (ctx.y + needed > PAGE_H - MARGIN) {
    ctx.doc.addPage();
    ctx.y = MARGIN;
  }
}

function text(ctx: Ctx, str: string, opts: { size?: number; style?: 'normal' | 'bold' | 'italic'; color?: [number, number, number]; indent?: number; gap?: number } = {}) {
  const { size = 10, style = 'normal', color = DARK, indent = 0, gap = 2 } = opts;
  const doc = ctx.doc;
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(str, CONTENT_W - indent);
  const lineH = size * 0.45 + 0.8;
  ensureSpace(ctx, lines.length * lineH + gap);
  doc.text(lines, MARGIN + indent, ctx.y);
  ctx.y += lines.length * lineH + gap;
}

function sectionHeading(ctx: Ctx, num: string, title: string) {
  ensureSpace(ctx, 16);
  ctx.doc.setFillColor(...ACCENT);
  ctx.doc.rect(MARGIN, ctx.y - 3.2, 2.4, 6.4, 'F');
  text(ctx, `${num}  ${title}`, { size: 13, style: 'bold', color: DARK, indent: 5, gap: 3 });
}

function bullet(ctx: Ctx, str: string, opts: { size?: number; indent?: number } = {}) {
  const { size = 10, indent = 6 } = opts;
  text(ctx, `-  ${str}`, { size, indent, gap: 1.5 });
}

export function exportReportPDF(result: ResearchResult) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ctx: Ctx = { doc, y: MARGIN };

  // ---------- Cover header ----------
  doc.setFillColor(...DARK);
  doc.rect(0, 0, PAGE_W, 52, 'F');
  doc.setFillColor(...ACCENT);
  doc.rect(0, 50, PAGE_W, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('OmniResearch AI', MARGIN, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(161, 161, 170);
  doc.text('From Questions to Verified Knowledge', MARGIN, 27);

  doc.setFontSize(9);
  doc.text(
    `Depth: ${result.depth}   |   Sources: ${result.sources.length}   |   Claims: ${result.claims.length}   |   ${result.demoMode ? 'DEMO MODE (sample data)' : 'Live pipeline'}   |   ${new Date(result.createdAt).toLocaleString()}`,
    MARGIN,
    36
  );

  // Research question
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  const qLines = doc.splitTextToSize(`"${result.question}"`, CONTENT_W - 10);
  doc.text(qLines, MARGIN + 5, 44);
  ctx.y = 62;

  // ---------- 1. Executive summary ----------
  sectionHeading(ctx, '1.', 'Executive Summary');
  text(ctx, result.report.executiveSummary, { size: 10 });

  // ---------- 2. Key findings ----------
  sectionHeading(ctx, '2.', 'Key Findings');
  result.report.keyFindings.forEach((f) => bullet(ctx, f, { size: 10 }));
  ctx.y += 2;

  // ---------- 3. Detailed analysis ----------
  sectionHeading(ctx, '3.', 'Detailed Analysis');
  result.report.detailedAnalysis.forEach((p) => text(ctx, p, { size: 10, gap: 3 }));

  // ---------- 4. Verification results ----------
  sectionHeading(ctx, '4.', 'Verification Results');
  result.claims.forEach((c) => {
    const label = (VERDICT_LABEL[c.verdict] ?? c.verdict).toUpperCase();
    ensureSpace(ctx, 18);
    text(ctx, c.claim, { size: 10, style: 'bold' });
    text(
      ctx,
      `${label}  |  evidence strength ${c.confidence}%  |  sources: ${c.sourceIds.map((s) => `[${s}]`).join(' ')}  |  ${c.note}`,
      { size: 8.5, color: GRAY, indent: 4, gap: 3 }
    );
    if (c.contradiction) {
      text(ctx, `Contradiction: ${c.contradiction}`, { size: 8.5, style: 'italic', color: GRAY, indent: 4, gap: 3 });
    }
  });

  // ---------- 5. Supporting vs contradicting evidence ----------
  sectionHeading(ctx, '5.', 'Supporting vs Contradicting Evidence');
  const supported = result.claims.filter((c) => c.verdict === 'verified' || c.verdict === 'partially-verified');
  const contradicted = result.claims.filter((c) => c.verdict === 'contradicted');
  const unresolved = result.claims.filter((c) => c.verdict === 'insufficient-evidence');

  text(ctx, 'Supporting evidence', { size: 10, style: 'bold', gap: 1.5 });
  if (supported.length === 0) text(ctx, 'No claim reached a supported verdict.', { size: 9.5, color: GRAY });
  supported.forEach((c) =>
    bullet(ctx, `${c.claim} ${c.sourceIds.map((s) => `[${s}]`).join(' ')} (${VERDICT_LABEL[c.verdict]})`, { size: 9.5 })
  );
  ctx.y += 1.5;
  text(ctx, 'Contradicting / unresolved evidence', { size: 10, style: 'bold', gap: 1.5 });
  if (contradicted.length === 0 && unresolved.length === 0) {
    text(ctx, 'No contradictions or unresolved claims were found.', { size: 9.5, color: GRAY });
  }
  contradicted.forEach((c) =>
    bullet(ctx, `${c.claim} ${c.sourceIds.map((s) => `[${s}]`).join(' ')} - Contradiction: ${c.contradiction ?? 'sources disagree'} (unresolved)`, { size: 9.5 })
  );
  unresolved.forEach((c) =>
    bullet(ctx, `${c.claim} ${c.sourceIds.map((s) => `[${s}]`).join(' ')} - Unresolved: ${c.note}`, { size: 9.5 })
  );
  ctx.y += 2;

  // ---------- 6. Limitations ----------
  sectionHeading(ctx, '6.', 'Limitations');
  result.report.limitations.forEach((l) => bullet(ctx, l, { size: 9.5 }));
  ctx.y += 2;

  // ---------- 7. Conclusion ----------
  sectionHeading(ctx, '7.', 'Conclusion');
  text(ctx, result.report.conclusion, { size: 10 });

  // ---------- 8. Research strategy ----------
  sectionHeading(ctx, '8.', 'Research Strategy');
  text(ctx, `Interpretation: ${result.plan.interpretation}`, { size: 9.5, gap: 1.5 });
  bullet(ctx, `Search queries: ${result.plan.searchQueries.join(' | ')}`, { size: 9 });
  bullet(ctx, `Focus areas: ${result.plan.focusAreas.join(', ')}`, { size: 9 });
  ctx.y += 2;

  // ---------- 9. Sources ----------
  sectionHeading(ctx, '9.', 'Sources & Citations');
  result.sources.forEach((s) => {
    ensureSpace(ctx, 16);
    text(ctx, `[${s.id}] ${s.title} (${s.domain})`, { size: 9.5, style: 'bold', gap: 0.5 });
    text(ctx, `${s.url}`, { size: 8.5, color: LINK, indent: 6, gap: 0.5 });
    text(
      ctx,
      `Reliability: ${s.reliability} - ${s.reliabilityReason}${s.publishedDate ? ` | Published: ${s.publishedDate}` : ''}`,
      { size: 8.5, color: GRAY, indent: 6, gap: 2.5 }
    );
  });

  // ---------- Footer on every page (page numbers + branding) ----------
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 155);
    doc.text(`OmniResearch AI - Multi-Agent Deep Research  |  ${result.question.slice(0, 60)}`, MARGIN, PAGE_H - 8);
    doc.text(`${i} / ${pages}`, PAGE_W - MARGIN, PAGE_H - 8, { align: 'right' });
  }

  const safe = result.question.replace(/[^a-z0-9]+/gi, '-').slice(0, 40).replace(/^-+|-+$/g, '') || 'report';
  doc.save(`omniresearch-${safe}.pdf`);
}
