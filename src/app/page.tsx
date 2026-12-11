'use client';

// ============================================
// OmniResearch AI - main page (single-route app)
// Landing -> Workspace (live run) -> Final Report
// Privacy-first: no history, nothing is stored anywhere
// ============================================

import { useState } from 'react';
import { Loader2, Telescope } from 'lucide-react';
import { Landing } from '@/components/omni/landing';
import { Workspace } from '@/components/omni/workspace';
import { ReportView } from '@/components/omni/report-view';
import { useResearch } from '@/hooks/use-research';
import type { ResearchDepth, ResearchResult } from '@/types/research';

type View = 'landing' | 'workspace' | 'report';

export default function Home() {
  const [view, setView] = useState<View>('landing');
  const { state, start, stop, reset } = useResearch();

  const handleRunDone = () => {
    setView('report');
  };

  const handleNewResearch = () => {
    reset();
    setView('workspace');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#050a14] text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050a14]/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button onClick={() => setView('landing')} className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15">
              <Telescope className="h-4.5 w-4.5 text-cyan-400" />
            </span>
            <span className="text-base font-bold tracking-tight">
              OmniResearch <span className="text-cyan-400">AI</span>
            </span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1">
        {view === 'landing' && <Landing onStart={handleNewResearch} />}

        {view === 'workspace' && (
          <Workspace
            state={state}
            onStart={(q: string, d: ResearchDepth, ctx?: string) => start(q, d, ctx)}
            onStop={stop}
            onDone={handleRunDone}
            onBack={() => setView('landing')}
          />
        )}

        {view === 'report' &&
          (state.result ? (
            <ReportView result={state.result} onBack={handleNewResearch} />
          ) : (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-zinc-500">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              Loading report...
            </div>
          ))}
      </main>

      {/* Footer - sticks to bottom, pushed down naturally on long pages */}
      <footer className="mt-auto border-t border-white/10 bg-[#050a14]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-zinc-600">
          <p>OmniResearch AI - From Questions to Verified Knowledge · Groq (OpenAI GPT-OSS) + Tavily · No data stored</p>
          <p>Agent Stack 48 · AI Agents &amp; Tools Hackathon</p>
        </div>
      </footer>
    </div>
  );
}
