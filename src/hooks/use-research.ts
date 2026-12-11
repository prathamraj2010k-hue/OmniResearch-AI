'use client';

// ============================================
// useResearch - client hook managing the live SSE pipeline
// ============================================

import { useCallback, useRef, useState } from 'react';
import type {
  AgentName,
  AgentState,
  Claim,
  ExtractedInsight,
  FinalReport,
  LiveEvent,
  ResearchDepth,
  ResearchPlan,
  ResearchResult,
  Source,
} from '@/types/research';
import { AGENT_DEFS } from '@/types/research';

export type RunStatus = 'idle' | 'running' | 'done' | 'error';

function initialAgents(): Record<AgentName, AgentState> {
  return Object.fromEntries(
    AGENT_DEFS.map((d) => [d.name, { ...d, status: 'pending' as const, detail: 'Waiting' }])
  ) as Record<AgentName, AgentState>;
}

export interface ResearchState {
  status: RunStatus;
  agents: Record<AgentName, AgentState>;
  plan: ResearchPlan | null;
  sources: Source[];
  insights: ExtractedInsight[];
  claims: Claim[];
  report: FinalReport | null;
  logs: string[];
  result: ResearchResult | null;
  error: string | null;
}

const EMPTY: ResearchState = {
  status: 'idle',
  agents: initialAgents(),
  plan: null,
  sources: [],
  insights: [],
  claims: [],
  report: null,
  logs: [],
  result: null,
  error: null,
};

export function useResearch() {
  const [state, setState] = useState<ResearchState>(EMPTY);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => setState({ ...EMPTY, agents: initialAgents() }), []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState((s) => ({ ...s, status: 'error', error: 'Research cancelled by user' }));
  }, []);

  const start = useCallback(async (question: string, depth: ResearchDepth, context?: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({ ...EMPTY, agents: initialAgents(), status: 'running' });

    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, depth, context }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error ?? `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const handleEvent = (event: LiveEvent) => {
        switch (event.type) {
          case 'run_started':
            setState((s) => ({ ...s, logs: [`[Orchestrator] Starting research: "${event.message}"`, ...s.logs] }));
            break;
          case 'agent_status':
            setState((s) => {
              if (!event.agent) return s;
              const prev = s.agents[event.agent];
              return {
                ...s,
                agents: {
                  ...s.agents,
                  [event.agent]: {
                    ...prev,
                    status: event.status ?? prev.status,
                    detail: event.detail ?? prev.detail,
                  },
                },
              };
            });
            break;
          case 'plan':
            setState((s) => ({ ...s, plan: event.data as ResearchPlan }));
            break;
          case 'sources':
            setState((s) => ({ ...s, sources: (event.data as Source[]) ?? [] }));
            break;
          case 'insights':
            setState((s) => ({ ...s, insights: (event.data as ExtractedInsight[]) ?? [] }));
            break;
          case 'claims':
            setState((s) => ({ ...s, claims: (event.data as Claim[]) ?? [] }));
            break;
          case 'report':
            setState((s) => ({ ...s, report: event.data as FinalReport }));
            break;
          case 'log':
            setState((s) => ({ ...s, logs: [event.message ?? '', ...s.logs].slice(0, 200) }));
            break;
          case 'done': {
            const result = event.data as ResearchResult;
            setState((s) => ({ ...s, status: 'done', result, error: null }));
            break;
          }
          case 'error':
            setState((s) => ({ ...s, status: 'error', error: event.message ?? 'Unknown error' }));
            break;
        }
      };

      // Parse SSE stream
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          const line = part.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            handleEvent(JSON.parse(line.slice(6)) as LiveEvent);
          } catch {
            // ignore malformed chunk
          }
        }
      }

      // If stream ended without done/error, mark gracefully
      setState((s) => (s.status === 'running' ? { ...s, status: 'done', result: s.result } : s));
    } catch (err) {
      if ((err as Error).name === 'AbortError') return; // handled by stop()
      setState((s) => ({
        ...s,
        status: 'error',
        error: err instanceof Error ? err.message : 'Failed to run research',
      }));
    } finally {
      abortRef.current = null;
    }
  }, []);

  return { state, start, stop, reset };
}
