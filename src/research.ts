// ============================================
// OmniResearch AI - Core Types
// Multi-agent deep research platform
// ============================================

export type ResearchDepth = 'quick' | 'standard' | 'deep';

export type AgentName =
  | 'orchestrator'
  | 'researcher'
  | 'analyzer'
  | 'reporter';

export type AgentStatus = 'pending' | 'working' | 'completed' | 'failed';

export interface AgentState {
  name: AgentName;
  label: string;
  role: string;
  status: AgentStatus;
  detail: string;
  startedAt?: number;
  endedAt?: number;
}

/** Research strategy (built locally by the Orchestrator - zero tokens) */
export interface ResearchPlan {
  title: string;
  interpretation: string;
  searchQueries: string[];
  focusAreas: string[];
  expectedSources: number;
}

/** A single source found by the Research Agent */
export interface Source {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  publishedDate?: string;
  reliability: 'high' | 'medium' | 'low';
  reliabilityReason: string;
}

/** Key information extracted by the Analysis Agent */
export interface ExtractedInsight {
  id: string;
  insight: string;
  sourceIds: string[];
  category: string;
}

/** A factual claim checked by the Verification Agent */
export interface Claim {
  id: string;
  claim: string;
  verdict: 'verified' | 'partially-verified' | 'contradicted' | 'insufficient-evidence';
  confidence: number; // 0-100 evidence strength
  sourceIds: string[];
  note: string;
  contradiction?: string;
}

/** Spec wording for verification statuses (internal ids stay stable) */
export const VERDICT_LABEL: Record<Claim['verdict'], string> = {
  verified: 'Supported',
  'partially-verified': 'Partially Supported',
  contradicted: 'Contradicted',
  'insufficient-evidence': 'Insufficient Evidence',
};

/** Final structured report from the Report Agent */
export interface FinalReport {
  title: string;
  executiveSummary: string;
  keyFindings: string[];
  detailedAnalysis: string[];
  limitations: string[];
  conclusion: string;
}

export interface LiveEvent {
  type:
    | 'run_started'
    | 'agent_status'
    | 'plan'
    | 'sources'
    | 'insights'
    | 'claims'
    | 'report'
    | 'log'
    | 'done'
    | 'error';
  agent?: AgentName;
  status?: AgentStatus;
  detail?: string;
  message?: string;
  data?: unknown;
  timestamp: number;
}

export interface ResearchResult {
  question: string;
  depth: ResearchDepth;
  demoMode: boolean;
  plan: ResearchPlan;
  sources: Source[];
  insights: ExtractedInsight[];
  claims: Claim[];
  report: FinalReport;
  durationMs: number;
  createdAt: string;
}

export const AGENT_DEFS: { name: AgentName; label: string; role: string }[] = [
  { name: 'orchestrator', label: 'Orchestrator', role: 'Coordinates the pipeline and builds the search strategy (zero tokens)' },
  { name: 'researcher', label: 'Research Agent', role: 'Searches and collects sources' },
  { name: 'analyzer', label: 'Analysis Agent', role: 'Extracts key information and verifies claims against sources' },
  { name: 'reporter', label: 'Report Agent', role: 'Generates the final cited report' },
];

export const DEPTH_CONFIG: Record<
  ResearchDepth,
  { label: string; searchQueries: number; maxSources: number; minClaims: number; expectedSources: number }
> = {
  quick: { label: 'Quick', searchQueries: 2, maxSources: 6, minClaims: 4, expectedSources: 6 },
  standard: { label: 'Standard', searchQueries: 3, maxSources: 10, minClaims: 6, expectedSources: 10 },
  deep: { label: 'Deep', searchQueries: 4, maxSources: 16, minClaims: 8, expectedSources: 16 },
};
