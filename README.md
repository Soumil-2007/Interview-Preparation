# Multi-Provider Gen AI Interview & ATS Resume Engine

A full-stack AI career preparation platform built with **React**, **Express**, and **MongoDB** that analyzes candidate resumes against target job descriptions to generate tailored interview strategies and ATS-friendly PDF resumes—supporting runtime switching between **Google Gemini** and **Anthropic Claude**.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?style=flat-square&logo=google&logoColor=white)
![Anthropic Claude](https://img.shields.io/badge/Anthropic-Claude-D97757?style=flat-square)
![Zod](https://img.shields.io/badge/Schema-Zod-3E67B1?style=flat-square)

---

## System Architecture

```text
┌───────────────────────────┐      ┌─────────────────────────────────────┐
│      React / Vite UI      │─────▶│  Express Controller + Rate Limiter  │
│ (Provider Toggle & Upload)│      │   (Multer PDF Parse + Auth Guard)   │
└───────────────────────────┘      └──────────────────┬──────────────────┘
                                                      │
                                                      ▼
                                   ┌─────────────────────────────────────┐
                                   │             LLMFactory              │
                                   │  (Request Override > Env Default)   │
                                   └──────────┬───────────────┬──────────┘
                                              │               │
                             ┌────────────────▼─┐           ┌─▼────────────────┐
                             │  GeminiAdapter   │           │  ClaudeAdapter   │
                             │  (@google/genai) │           │ (@anthropic-ai)  │
                             └────────────────┬─┘           └─┬────────────────┘
                                              │               │
                                              ▼               ▼
                                   ┌─────────────────────────────────────┐
                                   │   Post-Flight Zod Schema Validator  │
                                   │   (Backend/src/schemas/*.schema.js) │
                                   └──────────────────┬──────────────────┘
                                                      │
                                        ┌─────────────┴─────────────┐
                                        ▼                           ▼
                             ┌─────────────────────┐     ┌─────────────────────┐
                             │    MongoDB Atlas    │     │   Puppeteer Engine  │
                             │ (Report + Metadata) │     │  (HTML -> A4 PDF)   │
                             └─────────────────────┘     └─────────────────────┘
```

The adapters isolate vendor SDKs from controllers and application services. Both structured-generation workflows use the canonical schemas in `Backend/src/schemas/`; adapter output is validated before it is saved or rendered. This avoids brittle regular-expression JSON extraction and makes provider responses conform to the application's expected shape.

---

## Visual Walkthrough

Add captures to `docs/benchmarks/` as they become available:

![Dashboard & Provider Switcher](./docs/benchmarks/demo-flow.jpeg)

| Gemini strategy report | Claude strategy report |
| :---: | :---: |
| ![Gemini Strategy Report](./docs/benchmarks/gemini-report.jpeg) | ![Claude Strategy Report](./docs/benchmarks/claude-report.jpeg) |

| ATS resume PDF preview |
| :---: |
| ![ATS Resume PDF Output](./docs/benchmarks/ats-resume-preview.jpeg) |

---

## Quick Start

### Prerequisites
* **Node.js and npm** (v18+ recommended)
* **A MongoDB connection string** (MongoDB Atlas or local MongoDB instance)
* **An API key** for at least one configured provider (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`)

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/interview-ai.git
cd interview-ai
```

### 2. Install dependencies
Install packages for both the backend and frontend in separate commands:

```bash
# Install backend dependencies (includes Puppeteer Chromium)
cd Backend
npm install

# Install frontend dependencies
cd ../Frontend
npm install
```

### 3. Configure the backend environment
From the repository root, copy `.env.example` to `Backend/.env`.

**PowerShell:**
```powershell
Copy-Item .env.example Backend/.env
```

**macOS/Linux:**
```bash
cp .env.example Backend/.env
```

Open `Backend/.env` and set `MONGO_URI`, a strong `JWT_SECRET`, and the API key for the selected `LLM_PROVIDER`. The active provider must have a configured key. `GEMINI_MODEL` and `CLAUDE_MODEL` select the provider models; `AI_MAX_OUTPUT_TOKENS`, `AI_REQUEST_TIMEOUT_MS`, `MAX_RESUME_CHARS`, and `MAX_JD_CHARS` configure generation limits.

### 4. Start the application
Start the backend and frontend in separate terminals:

**Terminal 1 — Backend (`http://localhost:3000`):**
```bash
cd Backend
npx nodemon server.js
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd Frontend
npm run dev
```

Open the Vite URL shown in the frontend terminal (`http://localhost:5173`). Register or sign in, select an enabled provider, add a job description and resume, and generate a report. The API health endpoint at `/api/health/providers` reports configured providers and the server default.

---

## Engineering Decisions and Trade-offs

* **Provider adapters:** Controllers and business services call the provider factory rather than importing vendor SDKs.
* **Structured output:** Zod schemas are the canonical application contract. Provider-constrained output is followed by runtime validation.
* **Input and output bounds:** Resume and job-description text is truncated before generation; output token limits and request timeouts are applied to provider calls.
* **AI usage protection:** AI generation routes are rate-limited per authenticated user. The included in-memory limiter is process-local; deployments with multiple backend instances should configure a shared rate-limit store.
* **Authentication:** The application uses a cookie-based JWT and token blacklist. Configure secure cookie attributes (including `HttpOnly`, `Secure`, and an appropriate `SameSite` policy) before production deployment.
* **PDF workflow:** Resume PDFs are parsed from memory-buffered uploads and rendered with Puppeteer. The backend currently limits uploaded PDFs to 3 MB.
* **Resume generation and caching:** Resume HTML is generated for PDF rendering. Persisting generated HTML to avoid repeat provider charges is a follow-up optimization; repeated downloads may trigger another generation.
* **Cost metadata:** Token-based cost is an estimate based on the configured model's price table, not a billing statement. Keep model pricing current and treat unknown models as unavailable estimates.

---

## Gemini vs. Claude Benchmark Template

Fill this table from five equivalent runs per provider. Record the model IDs, pricing assumptions, and date alongside the results; do not compare runs with different input documents.

> **Benchmark Run Metadata:** Date: `YYYY-MM-DD` | Gemini Model: `gemini-2.5-flash` | Claude Model: `claude-sonnet-4-5` | Test Input: `Same 1-page PDF resume + Full-Stack Engineer JD`

| Metric (average over 5 runs) | Google Gemini (`gemini-2.5-flash`) | Anthropic Claude (`claude-sonnet-4-5`) | Winner / engineering notes |
| :--- | :---: | :---: | :--- |
| **End-to-end latency** | `TBD` | `TBD` | Compare full structured-response completion |
| **Schema compliance rate** | `TBD` | `TBD` | Count responses passing post-flight Zod validation |
| **Input / output tokens** | `TBD / TBD` | `TBD / TBD` | Report provider usage metadata |
| **Estimated cost per report** | `TBD` | `TBD` | Use the model pricing applicable on the test date |
| **Skill-gap and question depth** | `TBD / 5` | `TBD / 5` | Qualitative review using the same rubric |
| **ATS resume HTML quality** | `TBD / 5` | `TBD / 5` | Compare rendered output using the same resume and job description |