# OmniResearch AI - IMPROVED VERSION GUIDE (Roman Urdu)

## Is version mein kya kya change hua?

Aap ne 3 cheezein maangi thin, sab poori ho gayin:

### 1. Planner aur Verifier agents REMOVE (API token bachat)

**Pehle (5 agents):**
Planner → Researcher → Analyzer → Verifier → Reporter

**Ab (3 agents):**
Researcher → Analyzer → Reporter

- **Planner** hata diya: ab Orchestrator khud question + depth config se search strategy
  banata hai (search queries, focus areas) — **bilkul zero LLM tokens** lagte hain.
- **Verifier** hata diya: uska kaam (har claim ko verify karna — Supported / Partially
  Supported / Contradicted / Insufficient Evidence) ab **Analyzer agent ek hi call mein**
  karta hai (extract + verify merged).
- **Token saving:** pehle ek research run mein 4-5 LLM calls lagtin thin, ab sirf **2**
  (Analyzer + Reporter). Matlab token kharcha taqreeban **aadha** ya us se bhi kam.
- Report ka quality same hai: contradictions, verdicts, citations sab pehle jaisa.

### 2. Database / History REMOVE (kuch save nahi hota)

- **Prisma + SQLite poora hata diya** — na `prisma/` folder, na `db/custom.db`,
  na `DATABASE_URL` env variable.
- `/api/history` endpoint delete kar diya — History button UI se bhi hat gaya.
- Research results sirf **browser session** mein rehte hain; tab band karo to sab gayab.
- **Privacy by default:** server par, file mein, kahin bhi kuch store nahi hota.
- Deploy karte waqt ab koi database setup ki zaroorat nahi.

### 3. Gemini ki jagah GROQ API (OpenAI-compatible)

- `src/lib/groq.ts` naya client hai — OpenAI-compatible `/chat/completions` format.
- Model chain: `openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `llama-3.3-70b-versatile`
  (pehla available model chalta hai; `GROQ_MODEL` se override bhi kar sakte ho).
- JSON output `response_format: { type: 'json_object' }` se enforce hota hai.
- Key sirf server-side; `.env.local` mein `GROQ_API_KEY` dalo.

## Kaise chalayein? (A-to-Z)

```bash
# 1. Zip unzip karo aur folder mein jao
cd omniresearch-ai

# 2. Dependencies install karo
npm install          # ya: bun install

# 3. Environment variables
cp .env.example .env.local
# .env.local edit karo:
#   GROQ_API_KEY=...     (free: https://console.groq.com/keys)
#   TAVILY_API_KEY=...   (free: https://tavily.com)

# 4. Dev server chalao
npm run dev          # ya: bun run dev
```

Browser mein `http://localhost:3000` kholo. **Note:** db push / migrate ki koi
zaroorat NAHI — database hai hi nahi.

## Testing checklist (quick)

1. Normal research run: question likho → Standard depth → Start Research.
   Expect: plan → sources → insights → claims → report (sab citations ke sath).
2. Empty input → validation message.
3. 5 se kam characters → validation message.
4. Galat GROQ_API_KEY → run honestly fail hoga (fake success nahi).
5. TAVILY_API_KEY na ho → demo banner + labelled sample data.
6. PDF / Markdown / Copy export — citations preserve hain?
7. Refresh kar ke dekho — koi history nahi, kuch store nahi hua.
8. `npm run build` bina TypeScript error ke pass hona chahiye.

## curl se quick test

```bash
# Config check (konsi keys configured hain)
curl http://localhost:3000/api/config

# Research run (SSE stream - live events dekho)
curl -N -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{"question":"How will AI change education by 2030?","depth":"quick"}'
```

## Purani documentation ka note

PDF documentation purani 5-agent architecture ke bare mein hai. Is version mein
pipeline 3 agents ki hai, LLM Groq hai, aur database nahi — judges ko yeh zaroor
batayein ke yeh **token-optimised + privacy-first** version hai.
