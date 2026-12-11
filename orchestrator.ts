// ============================================
// Orchestrator - coordinates the research pipeline (v2 - token optimised)
// orchestrator (local strategy, zero tokens) -> researcher -> analyzer
// (extract + verify in ONE call) -> reporter
// Emits live SSE events at every step.
// - Passes structured outputs between agents
// - Retries failed tasks within reasonable limits (max 2 attempts per stage)
// - Bounded loops everywhere (no infinite retries)
// - Tracks per-agent execution state
// ============================================

import { runResearcher } from './researcher';
import { runAnalyzer } from './analyzer';
import { runReporter } from './reporter';
import type {
  AgentName,
  AgentStatus,
  Claim,
  ExtractedInsight,
  LiveEvent,
  ResearchDepth,
  ResearchPlan,
  ResearchResult,
  Source,
} from '@/types/research';
import { DEPTH_CONFIG } from '@/types/research';

type Emit = (event: Omit<LiveEvent, 'timestamp'>) => void;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run one pipeline stage with at most `maxAttempts` tries (bounded retry). */
async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  maxAttempts = 2,
  backoffMs = 1200
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) await sleep(backoffMs * attempt);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`${label} failed after ${maxAttempts} attempts`);
}

/**
 * Deterministic search strategy built locally from the question + depth config.
 * Zero LLM tokens - replaces the old Planner agent call.
 */
function buildPlan(question: string, depth: ResearchDepth): ResearchPlan {
  const cfg = DEPTH_CONFIG[depth];
  const q = question.trim();
  return {
    title: q.length > 70 ? q.slice(0, 67) + '...' : q,
    interpretation: `The question asks for a verified, multi-source understanding of: "${q}". A good answer must combine recent statistics, expert opinions and documented trends, and explicitly flag disputed points.`,
    searchQueries: [
      `${q} latest statistics 2025 2026`,
      `${q} expert analysis and trends`,
      `${q} challenges benefits evidence`,
    ].slice(0, cfg.searchQueries),
    focusAreas: [
      'Current state and key statistics',
      'Expert opinions and forecasts',
      'Main benefits, risks and open debates',
    ],
    expectedSources: cfg.maxSources,
  };
}

export async function orchestrateResearch(
  question: string,
  depth: ResearchDepth,
  emit: Emit,
  context?: string
): Promise<ResearchResult> {
  const startedAt = Date.now();

  const agent = (name: AgentName, status: AgentStatus, detail: string) =>
    emit({ type: 'agent_status', agent: name, status, detail });
  const log = (message: string) => emit({ type: 'log', message });

  emit({ type: 'run_started', message: question });

  let sources: Source[] = [];
  let insights: ExtractedInsight[] = [];
  let claims: Claim[] = [];
  let usedLiveSearch = false;

  // ---------- Phase 0: Orchestrator (local strategy - no tokens) ----------
  agent('orchestrator', 'working', 'Initialising 3-agent pipeline and building search strategy');
  await sleep(600);
  const plan = buildPlan(question, depth);
  emit({ type: 'plan', data: plan });
  log(`Strategy built instantly (zero tokens): ${plan.searchQueries.length} search queries`);
  agent('orchestrator', 'completed', 'Pipeline ready - strategy built locally');

  // ---------- Phase 1: Researcher ----------
  agent('researcher', 'working', 'Searching the web and collecting sources');
  try {
    const r = await withRetry('Researcher', () => runResearcher(plan, depth));
    sources = r.sources;
    usedLiveSearch = r.usedLiveSearch;
    emit({ type: 'sources', data: sources });
    agent(
      'researcher',
      'completed',
      `${sources.length} sources collected${usedLiveSearch ? ' via live web search' : ' (demo dataset - no Tavily key configured)'}`
    );
    log(`Collected ${sources.length} sources`);
    if (r.failedQueries > 0) {
      log(`Warning: ${r.failedQueries} search queries failed and were skipped`);
    }
  } catch (err) {
    agent('researcher', 'failed', err instanceof Error ? err.message : 'Research failed');
    throw err;
  }

  // ---------- Phase 2: Analyzer (extract + verify in ONE call) ----------
  agent('analyzer', 'working', 'Extracting key information and verifying claims against sources');
  try {
    const maxInsights = depth === 'deep' ? 12 : depth === 'quick' ? 6 : 8;
    const out = await withRetry('Analyzer', () => runAnalyzer(question, sources, plan.focusAreas, maxInsights, context));
    insights = out.insights;
    claims = out.claims;
    emit({ type: 'insights', data: insights });
    emit({ type: 'claims', data: claims });
    const verified = claims.filter((c) => c.verdict === 'verified').length;
    agent(
      'analyzer',
      'completed',
      `${insights.length} insights extracted, ${verified}/${claims.length} claims verified in one pass`
    );
    log(`Extracted ${insights.length} insights, verified ${verified}/${claims.length} claims`);
  } catch (err) {
    agent('analyzer', 'failed', err instanceof Error ? err.message : 'Analysis failed');
    throw err;
  }

  // ---------- Phase 3: Reporter ----------
  agent('reporter', 'working', 'Writing the final cited report');
  try {
    const report = await withRetry('Reporter', () => runReporter(question, plan, sources, insights, claims));
    emit({ type: 'report', data: report });
    agent('reporter', 'completed', 'Final report generated with citations');

    const durationMs = Date.now() - startedAt;
    agent('orchestrator', 'working', 'Finalising research package');
    await sleep(400);
    agent('orchestrator', 'completed', `Research completed in ${(durationMs / 1000).toFixed(1)}s`);

    return {
      question,
      depth,
      demoMode: !(process.env.GROQ_API_KEY?.trim() && process.env.TAVILY_API_KEY?.trim()),
      plan,
      sources,
      insights,
      claims,
      report,
      durationMs,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    agent('reporter', 'failed', err instanceof Error ? err.message : 'Report generation failed');
    throw err;
  }
}
