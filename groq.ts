// ============================================
// OmniResearch AI - Groq API Client (server-only)
// OpenAI-compatible chat completions endpoint
// One LLM, different instructions per agent
// ============================================

const API_BASE = 'https://api.groq.com/openai/v1';

/** Model preference list - first available wins (configurable via GROQ_MODEL) */
function modelCandidates(): string[] {
  const preferred = process.env.GROQ_MODEL?.trim();
  const candidates = preferred ? [preferred] : [];
  // OpenAI GPT-OSS models hosted on Groq, plus a Llama fallback
  for (const m of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile']) {
    if (!candidates.includes(m)) candidates.push(m);
  }
  return candidates;
}

export function hasGroqKey(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

interface ChatChoice {
  message?: { content?: string };
}

interface ChatResponse {
  choices?: ChatChoice[];
  error?: { message?: string };
}

/** Extract the first JSON object/array found in a raw LLM string */
export function extractJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/gim, '')
    .replace(/```\s*$/gim, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // fallback: slice from first { or [ to last } or ]
    const start = Math.min(
      ...['{', '['].map((c) => cleaned.indexOf(c)).filter((i) => i >= 0)
    );
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (Number.isFinite(start) && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Groq response was not valid JSON');
  }
}

async function callGroqModel(
  model: string,
  apiKey: string,
  prompt: string,
  systemInstruction: string,
  temperature: number
): Promise<string> {
  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      max_completion_tokens: 8192,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ChatResponse;
    throw new Error(
      `Groq API error (${res.status}): ${body.error?.message ?? res.statusText}`
    );
  }

  const data = (await res.json()) as ChatResponse;
  const text = data.choices?.[0]?.message?.content ?? '';
  if (!text) throw new Error('Groq returned an empty response');
  return text;
}

/**
 * Call Groq (OpenAI-compatible) with JSON output.
 * Tries every model candidate in order. Returns parsed JSON of type T.
 */
export async function groqJSON<T>(
  systemInstruction: string,
  prompt: string,
  temperature = 0.4
): Promise<T> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new Error('GROQ_API_KEY is not configured');

  const errors: string[] = [];
  for (const model of modelCandidates()) {
    try {
      const raw = await callGroqModel(model, apiKey, prompt, systemInstruction, temperature);
      return extractJson<T>(raw);
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(`All Groq models failed -> ${errors.join(' | ')}`);
}
