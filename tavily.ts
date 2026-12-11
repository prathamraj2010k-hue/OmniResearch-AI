// ============================================
// OmniResearch AI - Tavily Search Client (server-only)
// Real-time web search + source discovery
// ============================================

export function hasTavilyKey(): boolean {
  return Boolean(process.env.TAVILY_API_KEY?.trim());
}

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  published_date?: string;
  score?: number;
}

interface TavilyResponse {
  results?: TavilyResult[];
  answer?: string;
  error?: string;
}

/**
 * Search the web via Tavily API.
 * @param query - search query
 * @param maxResults - number of results (default 8)
 */
export async function tavilySearch(query: string, maxResults = 8): Promise<TavilyResult[]> {
  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) throw new Error('TAVILY_API_KEY is not configured');

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: 'advanced',
      max_results: Math.min(maxResults, 20),
      include_answer: false,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as TavilyResponse;
    throw new Error(
      `Tavily API error (${res.status}): ${body.error ?? res.statusText}`
    );
  }

  const data = (await res.json()) as TavilyResponse;
  return data.results ?? [];
}
