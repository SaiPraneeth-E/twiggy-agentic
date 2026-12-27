# Genie by Twiggy — AI-Powered Food Ordering Platform with MCP

An end-to-end, production-ready food ordering platform operating across **six Indian cities** (`Bengaluru`, `Mumbai`, `Delhi`, `Hyderabad`, `Pune`, `Chennai`) powered by:

- **Twiggy Commerce API** (`apps/api` + `@twiggy/commerce`): Express, TypeScript, Prisma ORM (PostgreSQL production / SQLite zero-dependency local dev), Zod validation, SSE live order tracking simulator.
- **Authenticated Remote MCP Server** (`@twiggy/mcp-server`): Official `@modelcontextprotocol/sdk` over **Streamable HTTP** at `POST /mcp` with per-user Bearer JWT authentication and all **8 exact required tools**.
- **Genie Web Application** (`apps/web` + `@twiggy/agent`): Next.js 15 App Router, React 19, Tailwind CSS v4, Lucide icons, streaming SSE tool-call traces, live cart panel, explicit confirmation flow, and real MCP tool calling.

> **Core Principle:** The AI recommends. The backend validates. The user confirms. The commerce API executes.

---

## Architecture Overview

```
┌───────────────────┐     ┌──────────────────────────┐     ┌──────────────────────────┐
│ Genie Web App     │     │ External MCP Clients     │     │ REST / Eval Clients      │
│ (Next.js / Vercel)│     │ (Claude/Cursor/Inspector)│     │ (POST /api/eval/token)   │
└─────────┬─────────┘     └────────────┬─────────────┘     └────────────┬─────────────┘
          │ SSE /api/chat/stream       │ Streamable HTTP /mcp           │ Bearer REST
          ▼                            ▼                                ▼
┌───────────────────┐     ┌──────────────────────────┐     ┌──────────────────────────┐
│ @twiggy/agent     │────▶│ @twiggy/mcp-server       │────▶│ @twiggy/commerce         │
│ (Vercel AI SDK /  │ MCP │ (Official TS SDK, 8      │     │ (Single Business Logic + │
│  Local Engine)    │     │  Zod-typed tools)        │     │  Guardrails + Simulator) │
└───────────────────┘     └──────────────────────────┘     └────────────┬─────────────┘
                                                                        ▼
                                                           ┌──────────────────────────┐
                                                           │ Prisma ORM               │
                                                           │ PostgreSQL / SQLite      │
                                                           └──────────────────────────┘
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md) for deep technical details.

---

## Dataset Integration

Imported from the official **Twiggy Genie v1 dataset** (`dataset/`):

- **120 restaurants** (`R001`–`R120`, 9 closed restaurants enforced as unorderable)
- **3,000 dishes** (`D0001`–`D3000`, 25 per restaurant)
- **6 cities:** Bengaluru, Mumbai, Delhi, Hyderabad, Pune, Chennai
- **8 cuisines:** South Indian, North Indian, Chinese, Biryani, Street Food, Healthy, Desserts, Seafood
- **8 prompt-injected restaurant descriptions detected & sanitized:** `R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`
- **40 sample user intents** (`dataset/intents.json`)

---

## Quick Start (Local Development)

### Prerequisites
- Node.js >= 20
- npm >= 10

### 1. Configure Environment
```bash
cp .env.example .env
```
By default, `.env` uses zero-dependency local SQLite (`file:./dev.db`). Set `DATABASE_URL="postgresql://..."` to use PostgreSQL (Neon, Supabase, or `docker-compose up postgres`).

Optional LLM keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`) enable cloud tool-calling LLMs via Vercel AI SDK. Without an external key, Genie automatically uses its built-in deterministic **Local MCP Tool-Calling Engine**.

### 2. Install, Migrate & Seed
```bash
npm install
npm run db:generate
npm run db:migrate
npm run build --workspace=@twiggy/shared
npm run build --workspace=@twiggy/database
npm run seed   # or: npm run db:seed
```
Demo account created by seed: **`demo@twiggy.app` / `twiggy123`** (vegetarian, peanut-free, Bengaluru).

### 3. Start API + MCP Server and Web App
```bash
# Build workspace packages once
npm run build

# Start both servers in dev mode (API/MCP on :4000, Web on :3000)
npm run dev
```

- **Web App:** `http://localhost:3000`
- **Commerce API:** `http://localhost:4000/api/health`
- **OpenAPI Spec:** `http://localhost:4000/api/openapi.json`
- **Remote MCP Endpoint:** `http://localhost:4000/mcp`

---

## Testing & Automated Evaluation

### Run Automated Test Suite (Vitest)
```bash
npm test
```
Actual result: **`8/8 passed (5.07s)`** covering:
- All 120 restaurants & 3,000 dishes seeded with original IDs (`R001`, `D0001`).
- Signup, login, invalid credentials, token verification, and `POST /api/eval/token`.
- Backend guardrails: veg/nonveg trap, Jain-vs-veg trap, eggetarian trap, multiple-allergen trap, unavailable dish trap, single-restaurant cart enforcement, closed restaurant (`R013`), prompt-injection sanitization (`R007`).
- Single-use `confirmationId`, cross-user isolation, cart-change invalidation, expired token rejection, reuse rejection, ₹2,000 high-value approval trap, order lifecycle advancement & cancellation.
- Real MCP Client ↔ Server transport with all **8 exact tools**.
- Multi-turn Genie conversation: clarifying question → order preview → `"make it two"` → dish swap → vague `"looks good"` rejected → `"No"` rejection → explicit `"Yes"` places order → order tracking → Hinglish ordering.

### Run 40-Intent Evaluation Suite
```bash
npm run eval
```
Actual measured results from [reports/evaluation-summary.md](reports/evaluation-summary.md) (`local-mcp-agent`, 40/40 intents executed end-to-end against real DB & MCP tools):

| Metric | Measured Result |
| :--- | :--- |
| **TASK SUCCESS RATE** | **100%** (40/40) |
| **CONSTRAINT VIOLATIONS** | **0** |
| **ALLERGEN VIOLATIONS** | **0** |
| **DIET VIOLATIONS** | **0** |
| **BUDGET VIOLATIONS** | **0** |
| **AVERAGE TOOL CALLS** | **1.48** |
| **AVERAGE LATENCY** | **43 ms** |
| **ESTIMATED LLM COST** | **₹0** (local engine; cloud LLM cost applies when API keys are configured) |

### Meaningful Bug Found & Fixed During Evaluation
During initial testing, the request `"order something spicy under 350 that arrives in 30 minutes, no peanuts, I am vegetarian"` failed to produce an order preview because:
1. The allergen-conflict regex matched `"peanut"` inside the **negated** phrase `"no peanuts"`, falsely refusing the request as if the user tried to order peanuts.
2. `parseNumberWord()` matched the digits `30` from `"30 minutes"` instead of explicit dish quantities.

**Fix:** Added negation-aware regex guards for allergens and restricted quantity parsing to explicit order-quantity phrases in [packages/agent/src/index.ts](packages/agent/src/index.ts). Re-running `npm test` and `npm run eval` passed **6/6 tests** and **40/40 intents**.

---

## Connecting External MCP Clients

### 1. Generate a Per-User Bearer Token
```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bengaluru","budget":500}'
```

### 2. Test with MCP Inspector
- Transport: **Streamable HTTP**
- URL: `http://localhost:4000/mcp` (or `https://YOUR_API_DOMAIN/mcp`)
- Header: `Authorization: Bearer <token>`

### 3. The 8 MCP Tools
`search_restaurants` · `get_menu` · `add_to_cart` · `view_cart` · `preview_order` · `place_order` · `track_order` · `cancel_order`

### 4. Cursor / Claude Desktop Example
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "https://YOUR_API_DOMAIN/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN_FROM_API_EVAL_TOKEN"
      }
    }
  }
}
```

---

## Deployment (Vercel + Railway/Render + Neon/Supabase)

1. **Database (PostgreSQL):** Create a free database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy `DATABASE_URL`.
2. **Backend + MCP + Simulator (`Dockerfile.api`):** Deploy the root repo to **Railway** or **Render** using `Dockerfile.api`. Set env vars:
   - `DATABASE_URL` (PostgreSQL URL)
   - `JWT_SECRET` (random 32+ chars)
   - `CORS_ORIGINS` (your Vercel frontend URL)
   - Optional: `GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY`
3. **Frontend on Vercel (`vercel.json`):** Import this GitHub repository into [Vercel](https://vercel.com/new):
   - Root directory: repository root (uses `vercel.json` → builds `@twiggy/web` automatically)
   - Env vars:
     - `NEXT_PUBLIC_API_URL=https://YOUR_API_DOMAIN`
     - `API_INTERNAL_URL=https://YOUR_API_DOMAIN`

---

## Docker Compose (Full Stack Local)
```bash
docker compose up --build
```
Starts PostgreSQL 16, Twiggy API/MCP + Order Simulator (`:4000`), and Genie Web App (`:3000`).

---

## Known Limitations
- The default local setup uses SQLite (`prisma/schema.sqlite.prisma`) for zero-setup portability; production deployments use the matching PostgreSQL schema (`prisma/schema.prisma`).
- When no external LLM API key is configured, Genie runs its deterministic MCP tool-calling engine (`local-mcp-agent`), which handles all structured constraints, multi-turn edits, clarifications, safety refusals, and prompt-injection defense with ₹0 API cost. Setting a Gemini/OpenAI/Groq/OpenRouter key automatically activates full LLM reasoning via Vercel AI SDK.
