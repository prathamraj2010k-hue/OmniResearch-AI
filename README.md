# OmniResearch AI
### From Questions to Verified Knowledge

An AI-powered multi-agent research platform that transforms complex questions into structured, source-supported research reports.

## 1. Overview

OmniResearch AI is an intelligent research platform designed to simplify online research through coordinated AI agents.

Users submit a research question, select a research depth, and receive a structured report containing key findings, source references, analysis, and conclusions.

The platform combines web research, AI-powered analysis, and automated report generation into one workflow.

## 2. Problem Statement

Researching complex topics requires users to:
- Search across multiple websites.
- Collect relevant information from different sources.
- Analyze and organize research findings.
- Compare evidence and understand key claims.
- Prepare structured reports.

This process can be time-consuming and difficult to organize.

## 3. Our Solution

OmniResearch AI brings these research activities together through a coordinated multi-agent architecture.

The system uses three specialized AI agents:

1. **Researcher Agent** – Collects relevant information from web sources.
2. **Analyzer Agent** – Analyzes research findings and evaluates supporting evidence.
3. **Report Agent** – Generates a structured research report.

An Orchestrator coordinates the workflow and manages communication between the agents.

## 4. Key Features

- **Multi-Agent Research:** Three specialized AI agents work together.
- **Live Research Updates:** Follow the research process through real-time progress events.
- **Multiple Research Depths:** Quick, Standard, and Deep research modes.
- **AI-Powered Analysis:** Organizes findings and assesses claims.
- **Source References:** Includes references to collected web sources.
- **Structured Reports:** Generates organized reports with summaries, findings, and conclusions.
- **Markdown Export:** Export research reports in Markdown format.
- **PDF Export:** Download reports as PDF documents.
- **Modern Interface:** A dark, professional research workspace.
- **Input Validation:** Validates and sanitizes submitted research inputs.

## 5. Multi-Agent Architecture

### Researcher Agent
Responsible for gathering relevant information from the web.

Responsibilities:
- Processes research queries.
- Searches for relevant web sources.
- Collects source information.
- Removes duplicate source URLs.
- Organizes research results.

### Analyzer Agent
Responsible for understanding and analyzing collected research.

Responsibilities:
- Examines collected information.
- Identifies important findings.
- Evaluates claims against available source content.
- Organizes supporting evidence.
- Prepares analysis for report generation.

### Report Agent
Responsible for transforming analyzed information into a structured report.

Responsibilities:
- Generates an executive summary.
- Organizes key findings.
- Presents claim assessments.
- Includes source references.
- Produces a final research report.

### Orchestrator
The Orchestrator coordinates the three agents, manages execution order, and communicates progress to the application.

## 6. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application framework |
| React | User interface |
| TypeScript | Application development |
| Tailwind CSS | Styling |
| Groq API | AI-powered analysis and report generation |
| Tavily API | Web research and source collection |
| Zod | Input validation |
| Framer Motion | UI animations |
| Lucide React | Interface icons |
| jsPDF | PDF report generation |

## 7. Project Structure

```text
omniresearch-ai/
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── config/
│   │   │   └── research/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── agents/
│   │   ├── researcher.ts
│   │   ├── analyzer.ts
│   │   ├── reporter.ts
│   │   └── orchestrator.ts
│   │
│   ├── components/
│   │   └── omni/
│   │
│   ├── hooks/
│   │
│   ├── lib/
│   │   ├── groq.ts
│   │   ├── tavily.ts
│   │   ├── sanitize.ts
│   │   ├── export-md.ts
│   │   ├── pdf-export.ts
│   │   └── utils.ts
│   │
│   └── types/
│       └── research.ts
│
├── .env.example
├── package.json
├── README.md
└── next.config.ts
```

## 8. Getting Started

### Prerequisites

- Node.js
- npm
- Groq API key
- Tavily API key

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate into the project:

```bash
cd omniresearch-ai
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env.local` file in the project root.

Add the following environment variables:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
TAVILY_API_KEY=your_tavily_api_key
```

### Run the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## 9. How It Works

```mermaid
flowchart TD
    A[User Research Question] --> B[Orchestrator]
    B --> C[Researcher Agent]
    C --> D[Web Sources]
    D --> E[Analyzer Agent]
    E --> F[Report Agent]
    F --> G[Final Research Report]
    G --> H[Markdown / PDF Export]
```

### Research Workflow

1. The user enters a research question.
2. The application validates the input.
3. The Orchestrator coordinates the research process.
4. The Researcher Agent collects web information.
5. The Analyzer Agent examines the collected findings.
6. The Report Agent generates the final report.
7. The application displays the completed report.
8. The user can export the report as Markdown or PDF.

## 10. API Endpoints

### GET `/api/config`

Returns application configuration information, including AI and research provider availability.

### POST `/api/research`

Starts a research session and streams progress updates using Server-Sent Events (SSE).

Example request:

```json
{
  "question": "How will AI change education in 2030?",
  "depth": "standard",
  "context": ""
}
```

Supported research depths:
- `quick`
- `standard`
- `deep`

## 11. Security and Input Handling

OmniResearch AI incorporates:
- Input validation using Zod.
- Input sanitization.
- Per-client IP-based rate limiting.
- Duplicate research submission prevention.
- Structured API request handling.
- Environment-based API key configuration.

API credentials are configured through environment variables rather than being embedded in application source code.

## 12. Report Generation

Every completed research workflow produces a structured report containing relevant sections such as:

- Executive Summary
- Research Overview
- Key Findings
- Claim Assessment
- Evidence and Source References
- Analysis
- Conclusion

Reports can be exported in Markdown and PDF formats.

## 13. Running Project Checks

Run ESLint:

```bash
npm run lint
```

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Build the application:

```bash
npm run build
```

## 14. Project Vision

Our vision is to make research more organized, accessible, and intelligent through collaborative AI agents.

OmniResearch AI aims to transform the way people explore questions, understand information, and create research reports.

## 15. Project Information

**Project Name:** OmniResearch AI

**Tagline:** From Questions to Verified Knowledge

**Category:** AI Agents & Research Automation

**Core Architecture:** Multi-Agent AI System

**AI Provider:** Groq

**Web Research Provider:** Tavily

---

*Built for Agent Stack 48 — AI Agents & Tools Hackathon.*

**OmniResearch AI — Turning Questions into Knowledge.**