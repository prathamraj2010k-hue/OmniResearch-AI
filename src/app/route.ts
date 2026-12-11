// ============================================
// POST /api/research - runs the multi-agent pipeline
// Streams live events via Server-Sent Events
// Security: input sanitisation, per-IP rate limiting,
// duplicate-submission prevention, bounded retries inside the pipeline
// ============================================

import { NextRequest } from 'next/server';
import { orchestrateResearch } from '@/agents/orchestrator';
import { sanitizeInput, rateLimit, tryRegisterRun, releaseRun, flightKey, clientIp } from '@/lib/sanitize';
import type { LiveEvent, ResearchDepth, ResearchResult } from '@/types/research';

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let question = '';
  let context = '';
  let depth: ResearchDepth = 'standard';

  try {
    const body = (await req.json()) as { question?: string; context?: string; depth?: ResearchDepth };
    question = sanitizeInput(body.question ?? '', 500);
    context = sanitizeInput(body.context ?? '', 500);
    depth = ['quick', 'standard', 'deep'].includes(body.depth ?? '') ? (body.depth as ResearchDepth) : 'standard';
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // ---- Validation ----
  if (!question || question.length < 5) {
    return Response.json({ error: 'Please enter a research question (at least 5 characters).' }, { status: 400 });
  }

  // ---- Rate limit (per client IP) ----
  const ip = clientIp(req);
  const rl = rateLimit(ip);
  if (!rl.allowed) {
    return Response.json(
      { error: `Too many research runs from this client. Please try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  // ---- Duplicate submission prevention ----
  const key = flightKey(question, depth);
  if (!tryRegisterRun(key)) {
    return Response.json(
      { error: 'This exact research is already running. Please wait for it to finish.' },
      { status: 409 }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let result: ResearchResult | null = null;
      let failure: string | null = null;

      const send = (event: Omit<LiveEvent, 'timestamp'>) => {
        const payload = JSON.stringify({ ...event, timestamp: Date.now() } satisfies LiveEvent);
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      };

      try {
        result = await orchestrateResearch(question, depth, send, context || undefined);
      } catch (err) {
        failure = err instanceof Error ? err.message : 'Unknown pipeline error';
      } finally {
        releaseRun(key);
      }

      if (result) {
        // No database - results live only in the browser session (privacy-first)
        send({ type: 'done', data: result });
      } else {
        send({ type: 'error', message: failure ?? 'Research pipeline failed' });
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
