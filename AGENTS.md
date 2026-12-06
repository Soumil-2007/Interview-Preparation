# Project Context: Multi-Provider Interview AI Engine

## Architecture Rules (Strict)
1. **Strategy/Adapter Pattern:** Controllers (`Backend/src/controllers/`) and business services (`interview.service.js`) MUST NEVER import `@google/genai` or `@anthropic-ai/sdk` directly. All LLM calls go through `LLMFactory.getProvider(provider).generateStructured(...)`.
2. **Single Source of Truth:** All structured output shapes live in `Backend/src/schemas/` as Zod schemas (`interviewReport.schema.js`, `resumeHtml.schema.js`). Do not duplicate schemas inside adapters.
3. **Fail-Fast Config:** All environment variables are validated synchronously at startup in `Backend/src/config/env.js`. Never read `process.env` directly inside adapters if a validated config export exists.
4. **Cost Guardrails:** Always enforce `max_tokens` (`AI_MAX_OUTPUT_TOKENS`) and input character truncation (`MAX_RESUME_CHARS`, `MAX_JD_CHARS`) before dispatching requests.

## Tech Stack & Commands
- **Backend:** Node.js, Express, Mongoose, Zod, Multer, Puppeteer (`cd Backend && npx nodemon server.js`, runs on `:3000`)
- **Frontend:** React, Vite, Axios, SCSS (`cd Frontend && npm run dev`, runs on `:5173`)