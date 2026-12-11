'use client';

// Final Report View - full cited report + verification dashboard
// Citations [sX] are clickable and open the real source.

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  BadgeMinus,
  BadgeX,
  Check,
  CircleHelp,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  ListChecks,
  ScrollText,
  ShieldX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { exportReportPDF } from '@/lib/pdf-export';
import { downloadMarkdown, copyReport } from '@/lib/export-md';
import { VERDICT_LABEL, type Claim, type ResearchResult, type Source } from '@/types/research';
import { CitedText } from './cited-text';

interface ReportViewProps {
  result: ResearchResult;
  onBack: () => void;
}

const VERDICT_UI: Record<Claim['verdict'], { icon: typeof BadgeCheck; cls: string }> = {
  verified: { icon: BadgeCheck, cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  'partially-verified': { icon: BadgeMinus, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  contradicted: { icon: BadgeX, cls: 'text-red-400 bg-red-500/10 border-red-500/30' },
  'insufficient-evidence': { icon: CircleHelp, cls: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/30' },
};

const RELIABILITY_CLS: Record<Source['reliability'], string> = {
  high: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  medium: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  low: 'text-red-400 border-red-500/40 bg-red-500/10',
};

export function ReportView({ result, onBack }: ReportViewProps) {
  const { report, sources, claims, insights } = result;
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const verified = claims.filter((c) => c.verdict === 'verified').length;
  const partial = claims.filter((c) => c.verdict === 'partially-verified').length;
  const contradicted = claims.filter((c) => c.verdict === 'contradicted').length;

  // Spec section 8: show both sides when sources disagree
  const supportingClaims = claims.filter((c) => c.verdict === 'verified' || c.verdict === 'partially-verified');
  const contradictingClaims = claims.filter((c) => c.verdict === 'contradicted');
  const unresolvedClaims = claims.filter((c) => c.verdict === 'insufficient-evidence');

  const handleCopy = async () => {
    const ok = await copyReport(result);
    setCopied(ok);
    toast({
      title: ok ? 'Report copied' : 'Copy failed',
      description: ok ? 'Full report with citations copied to clipboard as Markdown.' : 'Clipboard permission denied - use Markdown export instead.',
      variant: ok ? 'default' : 'destructive',
    });
    if (ok) setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-zinc-400 hover:text-zinc-200">
          <ArrowLeft className="mr-1 h-4 w-4" />
          New research
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleCopy}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-cyan-300"
          >
            {copied ? <Check className="mr-1.5 h-4 w-4 text-emerald-400" /> : <Copy className="mr-1.5 h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button
            onClick={() => downloadMarkdown(result)}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-cyan-300"
          >
            <ScrollText className="mr-1.5 h-4 w-4" />
            Markdown
          </Button>
          <Button
            onClick={() => exportReportPDF(result)}
            className="bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
            size="sm"
          >
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card-solid mt-4 rounded-xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
            <FileText className="mr-1 h-3 w-3" /> {result.depth} research
          </Badge>
          {result.demoMode && (
            <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-400">
              Demo mode - sample data, not real research
            </Badge>
          )}
          <Badge variant="outline" className="border-zinc-700 text-zinc-400">
            <Clock3 className="mr-1 h-3 w-3" /> {(result.durationMs / 1000).toFixed(1)}s
          </Badge>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-zinc-50 sm:text-3xl">{report.title}</h1>
        <p className="mt-2 border-l-2 border-cyan-500/50 pl-3 text-sm italic text-zinc-400">
          Question: &ldquo;{result.question}&rdquo;
        </p>
      </motion.div>

      {/* Stats strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={Globe2} label="Sources" value={sources.length} />
        <Stat icon={ListChecks} label="Supported" value={verified} />
        <Stat icon={BadgeMinus} label="Partial" value={partial} />
        <Stat icon={BadgeX} label="Contradicted" value={contradicted} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* Main report column */}
        <div className="space-y-5 lg:col-span-2">
          <Section title="1. Executive Summary">
            <CitedText
              text={report.executiveSummary}
              sources={sources}
              className="text-sm leading-relaxed text-zinc-300"
            />
          </Section>

          <Section title="2. Key Findings">
            <ul className="space-y-2.5">
              {report.keyFindings.map((f, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-zinc-300">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <CitedText text={f} sources={sources} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="3. Detailed Analysis">
            <div className="space-y-3">
              {report.detailedAnalysis.map((p, i) => (
                <CitedText key={i} text={p} sources={sources} className="block text-sm leading-relaxed text-zinc-300" />
              ))}
            </div>
          </Section>

          <Section title="4. Verification Results">
            <div className="space-y-3">
              {claims.map((c) => {
                const v = VERDICT_UI[c.verdict];
                const Icon = v.icon;
                return (
                  <div key={c.id} className="glass-card rounded-lg p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <CitedText text={c.claim} sources={sources} className="text-sm font-medium text-zinc-200" />
                      <Badge variant="outline" className={`shrink-0 gap-1 ${v.cls}`}>
                        <Icon className="h-3 w-3" />
                        {VERDICT_LABEL[c.verdict]}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                      <span>Evidence strength: <span className="text-zinc-300">{c.confidence}%</span></span>
                      <span>Sources: <span className="font-mono text-cyan-400/80">{c.sourceIds.map((s) => `[${s}]`).join(' ') || '\u2014'}</span></span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500">{c.note}</p>
                  </div>
                );
              })}
            </div>
          </Section>

          {/* Spec section 8: both sides displayed when sources disagree */}
          <Section title="5. Supporting vs Contradicting Evidence">
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <BadgeCheck className="h-3.5 w-3.5" /> Supporting evidence
                </p>
                {supportingClaims.length === 0 ? (
                  <p className="text-xs text-zinc-500">No claim reached a supported verdict.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {supportingClaims.map((c) => (
                      <li key={c.id} className="glass-card rounded px-2.5 py-1.5 text-xs text-zinc-300">
                        <CitedText text={c.claim} sources={sources} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-400">
                  <ShieldX className="h-3.5 w-3.5" /> Contradicting / unresolved evidence
                </p>
                {contradictingClaims.length === 0 && unresolvedClaims.length === 0 ? (
                  <p className="text-xs text-zinc-500">No contradictions or unresolved claims were found.</p>
                ) : (
                  <div className="space-y-1.5">
                    {contradictingClaims.map((c) => (
                      <div key={c.id} className="rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-200/90">
                        <CitedText text={c.claim} sources={sources} />
                        {c.contradiction && <p className="mt-1 text-[11px] text-red-300/80">Disagreement: {c.contradiction}</p>}
                        <p className="mt-0.5 text-[10px] text-zinc-500">Marked unresolved - this report does not pick a winner.</p>
                      </div>
                    ))}
                    {unresolvedClaims.map((c) => (
                      <div key={c.id} className="glass-card rounded px-2.5 py-1.5 text-xs text-zinc-400">
                        <CitedText text={c.claim} sources={sources} />
                        <p className="mt-0.5 text-[10px] text-zinc-500">Unresolved: {c.note}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section title="6. Limitations">
            <ul className="space-y-2">
              {report.limitations.map((l, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-zinc-400">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/70" />
                  <span>{l}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="7. Conclusion">
            <CitedText text={report.conclusion} sources={sources} className="text-sm leading-relaxed text-zinc-300" />
          </Section>
        </div>

        {/* Side column: plan + sources */}
        <div className="space-y-5">
          <Section title="Research Plan">
            <div className="space-y-2.5 text-sm">
              <p className="text-zinc-300">
                <span className="font-semibold text-zinc-100">Interpretation:</span> {result.plan.interpretation}
              </p>
              <div>
                <p className="mb-1.5 font-semibold text-zinc-100">Search queries</p>
                <ul className="space-y-1">
                  {result.plan.searchQueries.map((q) => (
                    <li key={q} className="rounded bg-zinc-800/60 px-2.5 py-1.5 font-mono text-xs text-zinc-300">
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-zinc-100">Focus areas</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.plan.focusAreas.map((f) => (
                    <Badge key={f} variant="outline" className="border-zinc-700 text-xs text-zinc-400">
                      {f}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section title={`Sources & Citations (${sources.length})`}>
            <ScrollArea className="max-h-96 pr-2">
              <div className="space-y-3">
                {sources.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-card block rounded-lg p-3 transition-colors hover:border-cyan-500/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-cyan-400">[{s.id}]</span>
                      <Badge variant="outline" className={`text-[10px] uppercase ${RELIABILITY_CLS[s.reliability]}`}>
                        {s.reliability}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-zinc-200">{s.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{s.snippet}</p>
                    {s.publishedDate && <p className="mt-1 text-[10px] text-zinc-600">Published: {s.publishedDate}</p>}
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500">
                      <ExternalLink className="h-3 w-3" />
                      {s.domain}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-zinc-600">{s.reliabilityReason}</p>
                  </a>
                ))}
              </div>
            </ScrollArea>
          </Section>

          <Section title={`Extracted Insights (${insights.length})`}>
            <ScrollArea className="max-h-72 pr-2">
              <ul className="space-y-2">
                {insights.map((ins) => (
                  <li key={ins.id} className="rounded-lg bg-zinc-800/50 p-2.5">
                    <p className="text-xs leading-relaxed text-zinc-300">{ins.insight}</p>
                    <p className="mt-1 font-mono text-[10px] text-cyan-500/70">
                      {ins.category} · {ins.sourceIds.map((s) => `[${s}]`).join(' ')}
                    </p>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card-solid rounded-xl p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-zinc-100">
        <span className="h-4 w-1 rounded-full bg-cyan-400" />
        {title}
      </h2>
      {children}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Globe2; label: string; value: number }) {
  return (
    <div className="glass-card flex items-center gap-3 rounded-lg px-4 py-3">
      <Icon className="h-5 w-5 text-cyan-400" />
      <div>
        <p className="text-xl font-bold leading-none text-zinc-100">{value}</p>
        <p className="mt-1 text-xs text-zinc-500">{label}</p>
      </div>
    </div>
  );
}
