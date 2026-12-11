// ============================================
// GET /api/config - tells the UI whether real API keys are configured
// (never returns the keys themselves, only booleans)
// ============================================

import { hasGroqKey } from '@/lib/groq';
import { hasTavilyKey } from '@/lib/tavily';

export async function GET() {
  const groq = hasGroqKey();
  const tavily = hasTavilyKey();
  return Response.json({
    demoMode: !(groq && tavily),
    groqConfigured: groq,
    tavilyConfigured: tavily,
  });
}
