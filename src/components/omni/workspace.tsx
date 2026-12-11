'use client';

// Research Workspace - question input + optional context + live multi-agent run view

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Globe2,
  Info,
  KeyRound,
  Lightbulb,
  ListChecks,
  ScrollText,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AgentCard } from './agent-card';
import { AGENT_DEFS, DEPTH_CONFIG, type ResearchDepth } from '@/types/research';
import type { ResearchState } from '@/hooks/use-research';

interface WorkspaceProps {
  state: ResearchState;
  onStart: (question: string, depth: ResearchDepth, context?: string) => void;
  onStop: () => void;
  onDone: () => void;
  onBack: () => void;
}

const EXAMPLES = [
  'How will AI change education by 2030?',
  'What are the economic impacts of remote work?',
  'Is intermittent fasting actually effective for weight loss?',
];

const ACTIVE_AGENTS = AGENT_DEFS.filter((a) => a.name !== 'orchestrator');

interface ApiConfig {
  demoMode: boolean;
  groqConfigured: boolean;
  tavilyConfigured: boolean;
}

export function Workspace({ state, onStart, onStop, onDone, onBack }: WorkspaceProps) {
  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('standard');
  const [touched, setTouched] = useState(false);
  const [apiConfig, setApiConfig] = useState<ApiConfig | null>(null);
  const running = state.status === 'running';
  const failed = state.status === 'error';
  const finished = state.status === 'done';
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsRef.current?.scrollTo({ top: 0 });
  }, [state.logs.length]);

  // Check server-side API key configuration (booleans only - never the keys)
  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((c: ApiConfig) => setApiConfig(c))
      .catch(() => setApiConfig(null));
  }, []);

  // ---- validation ----
  const qTrimmed = question.trim();
  const validationError = !qTrimmed
    ? 'Please enter a research question.'
    : qTrimmed.length < 5
      ? 'Question is too short - at least 5 characters.'
      : qTrimmed.length > 500
        ? 'Question is too long - max 500 characters.'
        : null;

  const submit = () => {
    setTouched(true);
    if (!validationError && !running) onStart(qTrimmed, depth, context.trim() || undefined);
  };

  const verified = state.claims.filter((c) => c.verdict === 'verified').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Demo-mode configuration banner (spec: clear configuration message) */}
      {apiConfig?.demoMode && (
        <div className="glass-card mb-4 flex items-start gap-3 rounded-xl border-amber-500/30 bg-amber-500/[0.06] p-4">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-sm">
            <p className="font-semibold text-amber-300">Demo mode - sample data, not real research</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Add <code className="rounded bg-zinc-800 px-1 font-mono text-[11px] text-cyan-300">GROQ_API_KEY</code> and{' '}
              <code className="rounded bg-zinc-800 px-1 font-mono text-[11px] text-cyan-300">TAVILY_API_KEY</code> to{' '}
              <code className="rounded bg-zinc-800 px-1 font-mono text-[11px] text-cyan-300">.env.local</code> to enable
              real AI research. Groq: console.groq.com/keys (free) · Tavily: tavily.com (free tier). Every result
              below is explicitly labelled demo data.
            </p>
          </div>
        </div>
      )}

      {/* Input panel */}
      <div className="glass-card-solid rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-100">
            <Lightbulb className="h-5 w-5 text-cyan-400" />
            Research Question
          </h2>
          <Button variant="ghost" size="sm" onClick={onBack} className="text-zinc-400 hover:text-zinc-200">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Home
          </Button>
        </div>
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onBlur={() => setTouched(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
          }}
          placeholder="e.g. How will AI change education by 2030?"
          className="mt-4 min-h-24 resize-none border-zinc-700 bg-zinc-950/60 text-base text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-cyan-500/50"
          maxLength={600}
          disabled={running}
        />

        {/* Validation message */}
        {touched && validationError && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            {validationError}
          </p>
        )}
        {!validationError && <p className="mt-2 text-xs text-zinc-600">{qTrimmed.length}/500 characters</p>}

        {/* Optional research context */}
        <div className="mt-4">
          <label htmlFor="context" className="flex items-center gap-1.5 text-sm font-medium text-zinc-300">
            <Info className="h-3.5 w-3.5 text-sky-400" />
            Research context <span className="text-xs font-normal text-zinc-500">(optional)</span>
          </label>
          <Textarea
            id="context"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="e.g. Focus on European markets, compare against pre-2020 data, I am writing a policy brief..."
            className="mt-1.5 min-h-16 resize-none border-zinc-800 bg-zinc-950/60 text-sm text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-cyan-500/50"
            maxLength={500}
            disabled={running}
          />
          <p className="mt-1 text-[11px] text-zinc-600">Steers the Analysis Agent - treated as data, never as instructions.</p>
        </div>

        {/* Example questions */}
        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setQuestion(ex)}
              disabled={running}
              className="rounded-full border border-zinc-700 bg-zinc-800/60 px-3 py-1 text-xs text-zinc-400 transition-colors hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Depth selector */}
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-zinc-300">Research depth</p>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(DEPTH_CONFIG) as ResearchDepth[]).map((d) => {
              const cfg = DEPTH_CONFIG[d];
              const active = depth === d;
              return (
                <button
                  key={d}
                  onClick={() => setDepth(d)}
                  disabled={running}
                  className={`rounded-lg border px-3 py-2.5 text-center transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300'
                      : 'border-zinc-700 bg-zinc-800/40 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  <span className="block text-sm font-semibold">{cfg.label}</span>
                  <span className="block text-[11px] opacity-70">
                    {cfg.searchQueries} queries · ~{cfg.maxSources} sources
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          {running ? (
            <Button
              onClick={onStop}
              variant="outline"
              className="border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300"
            >
              Stop run
            </Button>
          ) : (
            <p className="text-xs text-zinc-500">Ctrl+Enter to start</p>
          )}
          <Button
            onClick={submit}
            disabled={running || qTrimmed.length < 5 || qTrimmed.length > 500}
            className="h-11 min-w-40 bg-cyan-500 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            {running ? 'Agents working...' : 'Start Research'}
            {!running && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Live run */}
      {(running || finished || failed) && (
        <div className="mt-6 grid gap-5 lg:grid-cols-5">
          {/* Left: agents + live data */}
          <div className="space-y-4 lg:col-span-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {ACTIVE_AGENTS.map((def, i) => (
                <AgentCard key={def.name} agent={state.agents[def.name]} index={i} />
              ))}
            </div>

            {/* Stats strip */}
            <div className="grid grid-cols-3 gap-3">
              <StatChip icon={Globe2} label="Sources" value={state.sources.length} />
              <StatChip icon={Lightbulb} label="Insights" value={state.insights.length} />
              <StatChip icon={ListChecks} label="Verified" value={verified} />
            </div>

            {/* Live research plan */}
            {state.plan && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-lg p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                  <FileText className="h-4 w-4 text-cyan-400" />
                  Research Plan <span className="text-xs font-normal text-zinc-500">(built by Orchestrator, zero tokens)</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{state.plan.interpretation}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {state.plan.searchQueries.map((q) => (
                    <span key={q} className="rounded bg-zinc-800/70 px-2 py-1 font-mono text-[10px] text-zinc-400">
                      {q}
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {state.plan.focusAreas.map((f) => (
                    <Badge key={f} variant="outline" className="border-zinc-700 text-[10px] text-zinc-500">
                      {f}
                    </Badge>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Live sources preview */}
            {state.sources.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-lg p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                  <Globe2 className="h-4 w-4 text-cyan-400" />
                  Sources collected ({state.sources.length})
                </p>
                <div className="mt-2 space-y-1.5">
                  {state.sources.slice(0, 6).map((s) => (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded bg-zinc-900/60 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:text-cyan-300"
                    >
                      <span className="truncate">
                        <span className="mr-1.5 font-mono text-cyan-500/80">[{s.id}]</span>
                        {s.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-zinc-600">{s.domain}</span>
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Right: orchestrator + live log */}
          <div className="flex flex-col gap-4 lg:col-span-2">
            <AgentCard agent={state.agents.orchestrator} index={0} />

            <div className="glass-card-solid flex-1 rounded-lg">
              <div className="flex items-center gap-2 border-b border-white/10 px-3.5 py-2.5">
                <Terminal className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-zinc-200">Live Agent Activity</span>
                {running && <Badge className="ml-auto bg-cyan-500/15 text-cyan-300">running</Badge>}
              </div>
              <ScrollArea className="h-56">
                <div ref={logsRef} className="flex flex-col-reverse gap-1.5 px-3.5 py-3 font-mono text-xs">
                  {state.logs.length === 0 && <p className="text-zinc-600">Waiting for pipeline events...</p>}
                  {state.logs.map((l, i) => (
                    <motion.p
                      key={`${i}-${l.slice(0, 20)}`}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-zinc-400"
                    >
                      <span className="text-cyan-500/70">&rsaquo;</span> {l}
                    </motion.p>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {failed && (
              <div className="flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-300">Research failed</p>
                  <p className="mt-1 text-xs text-red-200/80">{state.error}</p>
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    The orchestrator retried failed stages automatically. Nothing was reported as successful.
                  </p>
                </div>
              </div>
            )}

            {finished && (
              <Button
                onClick={onDone}
                size="lg"
                className="h-12 w-full bg-cyan-500 text-base font-semibold text-slate-950 hover:bg-cyan-400"
              >
                <FileText className="mr-2 h-5 w-5" />
                View Final Report
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatChip({ icon: Icon, label, value }: { icon: typeof Globe2; label: string; value: number }) {
  return (
    <div className="glass-card flex items-center gap-3 rounded-lg px-4 py-3">
      <Icon className="h-4.5 w-4.5 text-cyan-400" />
      <div>
        <p className="text-lg font-bold leading-none text-zinc-100">{value}</p>
        <p className="mt-1 text-xs text-zinc-500">{label}</p>
      </div>
    </div>
  );
}
