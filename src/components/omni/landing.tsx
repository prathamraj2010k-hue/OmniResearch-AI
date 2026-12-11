'use client';

// Landing page - hero, architecture visualization, features, how-it-works
// Design: dark navy background, electric blue / cyan accents, glassmorphism

import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  FileCheck2,
  FileDown,
  Layers,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AGENT_DEFS } from '@/types/research';

interface LandingProps {
  onStart: () => void;
}

const FEATURES = [
  {
    icon: Layers,
    title: '3 Specialised Agents',
    desc: 'Researcher, Analyzer and Report agents work as a coordinated pipeline - the Analyzer verifies in the same pass, so the pipeline uses about half the tokens.',
  },
  {
    icon: Search,
    title: 'Real Web Research',
    desc: 'Live multi-query web search via Tavily collects real, current sources for every run.',
  },
  {
    icon: ShieldCheck,
    title: 'Built-in Fact Verification',
    desc: 'Every claim is checked against collected sources during analysis and gets an evidence-based verdict. Contradictions are flagged, not hidden.',
  },
  {
    icon: FileCheck2,
    title: 'Transparent Citations',
    desc: 'Each finding carries clickable inline source references, so every statement can be traced back to the real source.',
  },
];

const STEPS = [
  'Build a targeted search strategy instantly (zero tokens)',
  'Search multiple sources across the live web',
  'Extract key information and verify claims in a single pass',
  'Generate the final report with full citations',
];

const AGENT_FLOW = ['Source Collection', 'Extract + Verify', 'Cited Report'];

export function Landing({ onStart }: LandingProps) {
  return (
    <div className="relative">
      {/* Subtle background gradients */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[480px] overflow-hidden">
        <div className="absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute right-[8%] top-40 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      {/* Hero */}
      <section className="relative mx-auto max-w-5xl px-4 pt-16 pb-10 text-center sm:pt-24">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Badge variant="outline" className="mb-5 border-cyan-500/40 bg-cyan-500/10 px-4 py-1.5 text-cyan-300">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            OmniResearch AI - Multi-Agent Deep Research Platform
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-50 sm:text-6xl">
            Research Smarter.{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-sky-500 bg-clip-text text-transparent">
              Discover Deeper.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-zinc-400 sm:text-xl">
            From Questions to Verified Knowledge. Ask any research question - AI agents
            search, analyze with built-in verification and write a fully cited report at
            <span className="text-zinc-200"> half the token cost</span>.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              onClick={onStart}
              className="h-12 bg-cyan-500 px-8 text-base font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Start Research
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <span className="text-sm text-zinc-500">No sign-up - runs in your browser</span>
          </div>
        </motion.div>
      </section>

      {/* Multi-agent architecture visualization */}
      <section className="relative mx-auto max-w-5xl px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="glass-card rounded-2xl p-5 sm:p-7"
        >
          <p className="mb-5 flex items-center justify-center gap-2 text-center text-sm font-semibold text-zinc-300">
            <Network className="h-4 w-4 text-cyan-400" />
            Multi-Agent Architecture - one orchestrator, three specialised agents
          </p>

          {/* Orchestrator node */}
          <div className="mx-auto w-fit rounded-xl border border-sky-500/50 bg-sky-500/10 px-5 py-2.5 shadow-[0_0_28px_-8px_rgba(56,189,248,0.5)]">
            <div className="flex items-center gap-2">
              <Bot className="h-4.5 w-4.5 text-sky-400" />
              <span className="text-sm font-bold text-sky-300">Central Orchestrator</span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-500">coordinates · retries · passes structured outputs</p>
          </div>

          {/* Connector */}
          <div className="mx-auto h-6 w-px bg-gradient-to-b from-sky-500/60 to-cyan-500/60" />

          {/* 3 agents with flow outputs */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {AGENT_DEFS.filter((a) => a.name !== 'orchestrator').map((a, i) => (
              <div key={a.name} className="glass-card rounded-xl p-3 text-center transition-colors hover:border-cyan-500/40">
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-500/80">Agent {i + 1}</p>
                <div className="mt-1.5 flex items-center justify-center gap-1.5">
                  <Bot className="h-4 w-4 text-cyan-400" />
                  <span className="text-xs font-semibold text-zinc-200">{a.label.replace(' Agent', '')}</span>
                </div>
                <p className="mt-1 text-[10px] leading-tight text-zinc-500">{AGENT_FLOW[i]}</p>
                {i < 2 && <p className="mt-1 hidden text-cyan-600/70 sm:block">&darr;</p>}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="glass-card rounded-xl p-6 transition-colors hover:border-cyan-500/30"
            >
              <f.icon className="h-6 w-6 text-cyan-400" />
              <h3 className="mt-3 text-lg font-semibold text-zinc-100">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="relative mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-zinc-100">How it works</h2>
        <ol className="mt-8 space-y-4">
          {STEPS.map((s, i) => (
            <li key={s} className="glass-card flex items-start gap-4 rounded-lg p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-sm font-bold text-cyan-400">
                {i + 1}
              </span>
              <p className="pt-1.5 text-sm text-zinc-300 sm:text-base">{s}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 text-center">
          <Button
            size="lg"
            variant="outline"
            onClick={onStart}
            className="h-12 border-cyan-500/40 px-8 text-base text-cyan-300 hover:bg-cyan-500/10 hover:text-cyan-200"
          >
            <FileDown className="mr-2 h-5 w-5" />
            Try it now
          </Button>
        </div>
      </section>
    </div>
  );
}
