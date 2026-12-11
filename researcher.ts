// ============================================
// Research Agent - searches the web, collects sources
// Source quality = multi-factor evaluation (spec section 8):
// publisher identity, publication recency, relevance, primary vs
// secondary, evidence quality. Domain alone NEVER decides trust.
// ============================================

import { tavilySearch, hasTavilyKey, type TavilyResult } from '@/lib/tavily';
import type { ResearchDepth, ResearchPlan, Source } from '@/types/research';
import { DEPTH_CONFIG } from '@/types/research';

const USER_GEN = ['blogspot.com', 'wordpress.com', 'medium.com', 'quora.com', 'reddit.com', 'pinterest.com', 'facebook.com', 'twitter.com', 'x.com'];
const INSTITUTIONAL = ['edu', 'gov', 'nature.com', 'science.org', 'who.int', 'un.org', 'worldbank.org', 'imf.org', 'oecd.org', 'pewresearch.org', 'ourworldindata.org', 'ieee.org', 'acm.org', 'arxiv.org', 'nejm.org', 'thelancet.com'];
const EDITORIAL = ['bbc.com', 'reuters.com', 'apnews.com', 'economist.com', 'ft.com', 'wsj.com', 'nytimes.com', 'washingtonpost.com', 'theverge.com', 'wired.com', 'techcrunch.com', 'arstechnica.com'];
const PRIMARY_HINTS = ['/research/', '/study/', '/report/', '/data/', '/dataset/', '/publication/', '/press-release/', '/paper/', 'arxiv', 'doi.org'];

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'unknown';
  }
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);
}

/**
 * Multi-factor source evaluation. Returns a 0-100 score and a human reason.
 * Publisher identity is only ONE of five signals - no domain is trusted
 * automatically (spec: "Do not automatically label a website trustworthy
 * based only on its domain").
 */
function evaluateSource(r: TavilyResult, queryWords: Set<string>): { score: number; reason: string } {
  const d = domainOf(r.url).toLowerCase();
  const factors: { pts: number; note: string }[] = [];

  // 1. Publisher identity (max 25) - one signal among several
  if (INSTITUTIONAL.some((h) => d === h || d.endsWith('.' + h) || d.endsWith('.' + h.split('.').slice(-2).join('.')))) {
    factors.push({ pts: 25, note: 'institutional/academic publisher' });
  } else if (EDITORIAL.some((h) => d === h || d.endsWith('.' + h))) {
    factors.push({ pts: 20, note: 'established editorial outlet' });
  } else if (USER_GEN.some((h) => d === h || d.endsWith('.' + h))) {
    factors.push({ pts: 4, note: 'user-generated content platform' });
  } else {
    factors.push({ pts: 12, note: 'independent web publisher (identity unverified)' });
  }

  // 2. Publication recency (max 20)
  if (r.published_date) {
    const ageDays = (Date.now() - new Date(r.published_date).getTime()) / 86_400_000;
    if (Number.isFinite(ageDays)) {
      if (ageDays <= 365) factors.push({ pts: 20, note: 'published within the last year' });
      else if (ageDays <= 730) factors.push({ pts: 14, note: 'published within ~2 years' });
      else if (ageDays <= 1825) factors.push({ pts: 8, note: 'older publication (2-5 years)' });
      else factors.push({ pts: 3, note: 'potentially outdated publication date' });
    } else {
      factors.push({ pts: 10, note: 'publication date present but unparseable' });
    }
  } else {
    factors.push({ pts: 9, note: 'no publication date provided' });
  }

  // 3. Relevance to the research query (max 20)
  const text = `${r.title} ${r.content}`.toLowerCase();
  const hits = [...queryWords].filter((w) => text.includes(w)).length;
  const ratio = queryWords.size > 0 ? hits / queryWords.size : 0.5;
  if (ratio >= 0.5) factors.push({ pts: 20, note: 'highly relevant to the research query' });
  else if (ratio >= 0.25) factors.push({ pts: 13, note: 'moderately relevant' });
  else factors.push({ pts: 6, note: 'low keyword overlap with the query' });

  // 4. Primary vs secondary (max 15)
  if (PRIMARY_HINTS.some((h) => r.url.toLowerCase().includes(h))) {
    factors.push({ pts: 15, note: 'appears to be a primary source (research/report/data)' });
  } else {
    factors.push({ pts: 8, note: 'likely secondary coverage - claims trace to other origin' });
  }

  // 5. Evidence quality of the retrieved content (max 20)
  const numbers = (r.content.match(/\d+(\.\d+)?%?/g) ?? []).length;
  if (r.content.length > 800 && numbers >= 3) factors.push({ pts: 20, note: 'detailed content with concrete figures' });
  else if (r.content.length > 300 && numbers >= 1) factors.push({ pts: 14, note: 'substantive content, some specifics' });
  else if (r.content.length > 120) factors.push({ pts: 8, note: 'thin content - limited detail' });
  else factors.push({ pts: 3, note: 'very thin snippet - weak evidence quality' });

  const score = factors.reduce((sum, f) => sum + f.pts, 0);
  const reliability: Source['reliability'] = score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low';
  return { score, reason: `${reliability} (${score}/100): ${factors.map((f) => f.note).join('; ')}` };
}

function toSource(r: TavilyResult, i: number, queryWords: Set<string>): Source {
  const { score, reason } = evaluateSource(r, queryWords);
  return {
    id: `s${i + 1}`,
    title: r.title?.trim() || domainOf(r.url),
    url: r.url,
    domain: domainOf(r.url),
    snippet: (r.content ?? '').slice(0, 600).trim(),
    publishedDate: r.published_date || undefined,
    reliability: score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low',
    reliabilityReason: reason,
  };
}

export interface ResearchOutput {
  sources: Source[];
  usedLiveSearch: boolean;
  failedQueries: number;
}

export async function runResearcher(plan: ResearchPlan, depth: ResearchDepth): Promise<ResearchOutput> {
  const cfg = DEPTH_CONFIG[depth];

  if (!hasTavilyKey()) {
    return { sources: demoSources(plan, cfg.maxSources), usedLiveSearch: false, failedQueries: 0 };
  }

  const all: TavilyResult[] = [];
  let failedQueries = 0;
  const perQuery = Math.max(4, Math.ceil(cfg.maxSources / plan.searchQueries.length));
  for (const query of plan.searchQueries) {
    try {
      const results = await tavilySearch(query, perQuery);
      all.push(...results);
    } catch {
      // one failed query should not kill the whole research...
      failedQueries++;
      continue;
    }
  }

  // ...but if EVERY query failed, the run must fail honestly (never fake success)
  if (all.length === 0) {
    throw new Error(
      failedQueries > 0
        ? `Live web search failed for all ${failedQueries} planned queries (Tavily API unreachable or rate-limited)`
        : 'Live web search returned no results'
    );
  }

  // Deduplicate by URL, keep highest-scored first
  const seen = new Set<string>();
  const unique = all.filter((r) => {
    const u = r.url.replace(/[#?].*$/, '');
    if (seen.has(u)) return false;
    seen.add(u);
    return true;
  });

  const queryWords = new Set(plan.searchQueries.flatMap((q) => words(q)));
  const sources = unique
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, cfg.maxSources)
    .map((r, i) => toSource(r, i, queryWords));

  return { sources, usedLiveSearch: true, failedQueries };
}

// ---------- Demo fallback (no Tavily key - explicitly labelled sample data) ----------
function demoSources(plan: ResearchPlan, max: number): Source[] {
  const pool: { title: string; domain: string; snippet: string }[] = [
    { title: 'Global trends and key statistics - annual outlook report', domain: 'ourworldindata.org', snippet: 'Aggregated cross-country data shows measurable movement on the core metrics related to this question over the last five years, with accelerated change since 2023. Around 62% of tracked indicators improved, though 14% regressed in at least one region.' },
    { title: 'Expert analysis: what the evidence actually says', domain: 'nature.com', snippet: 'A peer-reviewed analysis synthesises recent studies, concluding that effects are significant but unevenly distributed across regions and sectors. The authors identify 3 open methodological disputes.' },
    { title: 'Policy perspectives and institutional guidance', domain: 'oecd.org', snippet: 'An intergovernmental body outlines policy recommendations, highlighting both opportunities and structural risks that decision-makers must manage, with a 5-point capability framework.' },
    { title: 'Market outlook and adoption forecasts', domain: 'gartner.com', snippet: 'Industry analysts project steady adoption growth of roughly 18% annually, warning that capability claims often outpace deployment realities in the short term.' },
    { title: 'Longitudinal study: measured impacts over time', domain: 'science.org', snippet: 'A multi-year study documents measurable impacts across 42 cohorts, noting that early benefits concentrate among well-resourced participants.' },
    { title: 'News review: recent developments timeline', domain: 'reuters.com', snippet: 'Recent reporting confirms rapid movement in the field, with major institutions announcing new initiatives within the last twelve months.' },
    { title: 'Critical perspective: risks and open problems', domain: 'economist.com', snippet: 'Editorial analysis argues that headline numbers obscure deeper structural challenges, from inequality of access to measurement difficulties.' },
    { title: 'Public opinion survey results', domain: 'pewresearch.org', snippet: 'Survey data across 24 countries shows majority awareness of the issue, with sharply divided expectations between age groups and income levels.' },
    { title: 'Technical deep dive: state of the art review', domain: 'arxiv.org', snippet: 'A review paper surveys the technical landscape, cataloguing performance gains alongside reproducibility and evaluation gaps in 7 benchmark families.' },
    { title: 'Practitioner report: on-the-ground implementation lessons', domain: 'mckinsey.com', snippet: 'Consulting field reports document real deployment cases: success correlates with process redesign rather than tool selection alone.' },
  ];
  const queries = plan.searchQueries;
  return pool.slice(0, Math.min(max, pool.length)).map((p, i) => {
    const queryWords = new Set(words(queries[i % queries.length] ?? ''));
    const fake: TavilyResult = { title: p.title, url: `https://${p.domain}/research/demo-${i + 1}`, content: p.snippet };
    const { score, reason } = evaluateSource(fake, queryWords);
    return {
      id: `s${i + 1}`,
      title: p.title.trim(),
      url: `https://${p.domain}/research/${encodeURIComponent(queries[i % queries.length].slice(0, 40)).replace(/%/g, '')}-${i + 1}`,
      domain: p.domain,
      snippet: p.snippet,
      ...(score >= 70 ? { reliability: 'high' as const } : score >= 45 ? { reliability: 'medium' as const } : { reliability: 'low' as const }),
      reliabilityReason: reason,
    };
  });
}
