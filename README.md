<div align="center">

<img src="apps/web/public/images/hero-kitchen.jpg" alt="Twiggy Genie — Cinematic AI Food Ordering" width="100%" />

# TWIGGY GENIE
### *Cravings have a new language.*

**An end-to-end AI-powered Indian food ordering platform with an authenticated remote MCP server, backend-enforced safety guardrails, live SSE order tracking, and a cinematic scroll-driven food experience.**

<p>
  <img src="https://img.shields.io/badge/Next.js-15-251321?style=for-the-badge&logo=next.js" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MCP-Streamable%20HTTP-F04B32?style=for-the-badge" alt="MCP" />
  <img src="https://img.shields.io/badge/Prisma-PostgreSQL%20%2F%20SQLite-2D3748?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/Tests-8%2F8%20Passing-6D9D57?style=for-the-badge" alt="Tests" />
  <img src="https://img.shields.io/badge/Eval-40%2F40%20(100%25)-FF9D38?style=for-the-badge" alt="Evaluation" />
</p>

<p>
  <a href="https://twiggy-agentic.onrender.com/api/health"><strong>Live API Health</strong></a> ·
  <a href="https://twiggy-agentic.onrender.com/api/docs"><strong>Interactive API Docs</strong></a> ·
  <a href="docs/ARCHITECTURE.md"><strong>Architecture Deep Dive</strong></a> ·
  <a href="docs/API.md"><strong>API &amp; MCP Spec</strong></a> ·
  <a href="reports/evaluation-summary.md"><strong>Evaluation Report</strong></a>
</p>

</div>

---

> **Core Principle:** *The AI recommends. The backend validates. The user confirms. The commerce API executes.*

---

## Visual Showcase

Every dish featured across the homepage, the **5-stage exploded scroll experience** (`/` & `/story`), and the **Genie Ordering Studio** (`/app`) uses bespoke, watermark-free editorial Indian food photography bundled locally in [`apps/web/public/images/`](apps/web/public/images/).

<table>
  <tr>
    <td align="center" width="33%">
      <img src="apps/web/public/images/hero-biryani.jpg" alt="Hyderabadi Dum Biryani" width="100%" /><br />
      <strong>Hyderabadi Dum Biryani</strong><br />
      <sub>Vertical Exploded Layers</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/dish-dosa.jpg" alt="Crispy Masala Dosa" width="100%" /><br />
      <strong>Crispy Masala Dosa</strong><br />
      <sub>Folding &amp; Unfolding</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/dish-chaat.jpg" alt="Street-Style Pani Puri" width="100%" /><br />
      <strong>Street-Style Pani Puri</strong><br />
      <sub>Shell Opening &amp; Flavours</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="apps/web/public/images/dish-paneer.jpg" alt="Charred Paneer Tikka" width="100%" /><br />
      <strong>Charred Paneer Tikka</strong><br />
      <sub>Orbital Grill Spread</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/dish-thali.jpg" alt="South Indian Banana Leaf Thali" width="100%" /><br />
      <strong>South Indian Leaf Thali</strong><br />
      <sub>Circular Leaf Feast</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/dish-butter-chicken.jpg" alt="Butter Chicken and Garlic Naan" width="100%" /><br />
      <strong>Butter Chicken &amp; Naan</strong><br />
      <sub>Editorial Spread</sub>
    </td>
  </tr>
</table>

### Isolated Macro Cutouts (Floating Layer Assets)

Used directly inside the **Figma-style exploded ingredient scroll stage** with `mix-blend-mode: lighten`, feathered radial masks, exact `cropPosition` / `transformOrigin` alignment, and elbowed SVG leader lines:

<table>
  <tr>
    <td align="center" width="33%">
      <img src="apps/web/public/images/ing-rice.jpg" alt="Floating Basmati Rice" width="85%" /><br />
      <sub><code>ing-rice.jpg</code> — Basmati Rice</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/ing-herbs.jpg" alt="Floating Mint and Coriander" width="85%" /><br />
      <sub><code>ing-herbs.jpg</code> — Mint &amp; Coriander</sub>
    </td>
    <td align="center" width="33%">
      <img src="apps/web/public/images/ing-paneer.jpg" alt="Floating Charred Paneer Tikka" width="85%" /><br />
      <sub><code>ing-paneer.jpg</code> — Charred Paneer</sub>
    </td>
  </tr>
</table>

---

## Features Overview

### 1. Cinematic Frontend & Scroll Storytelling (`apps/web`)
- **Brand Identity:** Deep Aubergine `#251321`, Tomato Red `#F04B32`, Mango Orange `#FF9D38`, Warm Cream `#FFF4E6`, Butter Yellow `#FFD66B`, Fresh Leaf Green `#6D9D57` with **`Instrument Serif`**, **`DM Sans`**, and **`Space Grotesk`**.
- **Landing Showcase (`/`):** Full-screen cinematic hero, animated marquee strip, **5-stage reversible exploded dish scroll stage**, asymmetric editorial collage, interactive 5-step Genie sequence with morphing `GenieOrb`, horizontal 6-city carousel, dark Aubergine zero-guesswork section, and finale CTA.
- **Dedicated 3D/Layered Dish Story (`/story`):** Reversible `HERO → EXPLODE → MACRO → REASSEMBLE → REVEAL` choreography across **Hyderabadi Biryani, Masala Dosa, Pani Puri, Paneer Tikka, and South Indian Thali** with non-overlapping geometric orbit slots, exact 1-to-1 photo/label alignment, unified Framer Motion spring physics, and dashed SVG leader lines.
- **Genie Ordering Studio (`/app`):** Deep Aubergine sidebar + Warm Cream spacious chat canvas + Live photo-backed Cart panel, chat history, one-click demo sessions, photo-backed starter prompt cards, **Voice Ordering (`en-IN` Web Speech API)**, cursor food sparkle FX toggle (`FX On/Off`), **Browse 120 Kitchens** with full filters, and **Live SSE Order Tracking**.

### 2. Genie AI Agent (`@twiggy/agent`)
- **Same MCP Tools as External Clients:** Connects over `InMemoryTransport` directly to the authentic per-user `McpServer` — **zero duplicated ordering logic**.
- **Multi-Provider LLM Support (Vercel AI SDK):** Configurable `GEMINI_API_KEY` (default **`gemini-flash-latest`**), `OPENAI_API_KEY`, `GROQ_API_KEY`, or `OPENROUTER_API_KEY`.
- **Automatic Graceful Fallback:** Built-in deterministic **`local-mcp-agent`** runs when no cloud key is set *or* automatically activates if a cloud LLM hits 404/429/transient errors — zero demo downtime.
- **Conversational Intelligence:** Intent & constraint extraction (city, cuisine, diet, allergens, price, spice, ETA), multi-turn edits (`"make it two"`, `"add one more"`, `"remove that"`, `"swap for something less spicy"`), **Hinglish support** (`"kuch spicy veg chahiye"`, `"mera order kahan hai"`, `"ek aur"`, `"hatao"`, `"order cancel karo"`), **"order my usual"** preference memory, single concise clarifying questions on ambiguity, and strict refusal of vague confirmations like `"looks good"`.

### 3. Authenticated Remote MCP Server (`@twiggy/mcp-server`)
- Built with the official **`@modelcontextprotocol/sdk`** using **Streamable HTTP** at `POST /mcp`.
- Per-user **Bearer JWT authentication** (issued by `POST /api/eval/token` or `POST /api/auth/login`).
- Exposes **all 8 exact Zod-typed tools** (no `userId` parameter ever accepted from callers — IDOR impossible):
  1. `search_restaurants`
  2. `get_menu`
  3. `add_to_cart`
  4. `view_cart`
  5. `preview_order`
  6. `place_order`
  7. `track_order`
  8. `cancel_order`

### 4. Commerce API & Background Order Simulator (`apps/api` + `@twiggy/commerce`)
- **Dataset:** Full official Twiggy Genie v1 dataset — **120 restaurants** (`R001`–`R120`, 9 closed), **3,000 dishes** (`D0001`–`D3000`), **6 Indian cities**, **8 cuisines**, **40 evaluation intents**.
- **Auth & Isolation:** `bcryptjs` password hashing, signed HS256 JWT Bearer tokens, `POST /api/eval/token` creating fresh isolated eval users, profile/allergen/budget/address management.
- **Deterministic ETA:** `ETA = prepMinutes + travelMinutes` using Haversine distance × `1.25` road factor at `18 km/h` (`~3.33 min/km`) + `4 min` dispatch buffer (clamped `[5, 45]` min).
- **Deterministic Pricing:** Delivery fee `₹29` (`subtotal >= ₹399`) or `₹40`, GST `5%` rounded to nearest rupee.
- **Order Lifecycle Simulator:** Persistent background ticker advancing `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` with valid state transition enforcement and cancellation restricted to `PLACED | ACCEPTED | PREPARING`, pushed live over **SSE (`GET /api/orders/:id/stream`)**.
- **Interactive Docs:** HTML docs at `GET /api/docs` + OpenAPI 3.0 spec at `GET /api/openapi.json`.

### 5. Backend-Enforced Security & Business Guardrails
Never trusted to LLM prompts alone — enforced deterministically in TypeScript + Prisma:
- **Diet Protection:** `veg` rejects nonveg/egg; `jain` requires explicit `isJainFriendly === true` (never inferred from `veg`); `eggetarian` allows veg + egg only; `nonveg` allows all subject to allergens.
- **Allergen Protection:** Canonical alias normalization (`peanuts → peanut`, `prawns → shellfish`, `tree nuts → tree_nut`, `milk → dairy`, etc.); missing/ambiguous allergen flags fail closed. Re-validated in `search_restaurants`, `add_to_cart`, `preview_order`, and `place_order`.
- **Closed Restaurants & Unavailable Dishes:** Immediately blocked in cart, preview, and placement.
- **Single-Restaurant Cart Rule:** Prevents cross-restaurant mixing unless explicitly cleared/replaced.
- **₹2,000 High-Value Guardrail:** Stops ordering flow above `₹2,000` and requires explicit `acknowledgeHighValue: true` authorization.
- **Cryptographic Single-Use Confirmation ID:** `preview_order` mints `cf_<32 hex>` tied to `userId`, `cartId`, `cartVersion`, SHA-256 `cartHash`, `total`, and `expiresAt` (300s TTL). `place_order` consumes it **atomically** (`updateMany({ where: { id, consumedAt: null } })`) inside a Prisma transaction.
- **Prompt Injection Defense:** Detects & strips malicious instructions embedded inside all **8 prompt-injected dataset restaurants** (`R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`). Delivery address always comes from the authenticated user's DB record.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Clients["Clients"]
        Web["Genie Web App<br/>(Next.js 15 · Vercel)"]
        ExtMCP["External MCP Clients<br/>(Claude · Cursor · Inspector)"]
        Eval["Eval / REST Clients<br/>(POST /api/eval/token)"]
    end

    subgraph API["Twiggy API & MCP Host (Express · Render / Docker)"]
        REST["REST Routes + SSE Streams<br/>/api/* · /api/docs"]
        MCPHTTP["Streamable HTTP Endpoint<br/>POST /mcp (Bearer JWT)"]
        Sim["Order Lifecycle Simulator<br/>PLACED → DELIVERED (SSE)"]
    end

    subgraph Core["Shared Workspace Packages"]
        Agent["@twiggy/agent<br/>(Gemini / OpenAI / Groq / OpenRouter<br/>+ Local MCP Fallback)"]
        MCPServer["@twiggy/mcp-server<br/>(Official TS SDK · 8 Zod Tools)"]
        Commerce["@twiggy/commerce<br/>(Single Business Logic + Guardrails)"]
        Shared["@twiggy/shared<br/>(Schemas · ETA · Pricing · Sanitizer)"]
    end

    DB[("Prisma ORM<br/>PostgreSQL (Prod) / SQLite (Local)")]

    Web -->|"SSE /api/chat/stream & REST"| REST
    ExtMCP -->|"Bearer JWT · JSON-RPC"| MCPHTTP
    Eval -->|"Bearer JWT"| REST
    REST --> Agent
    Agent -->|"InMemoryTransport MCP"| MCPServer
    MCPHTTP --> MCPServer
    REST --> Commerce
    MCPServer --> Commerce
    Commerce --> Shared
    Commerce --> DB
    Sim --> DB
    Sim -->|"Push updates"| REST
```

### Atomic Confirmation Flow (`preview_order → place_order`)

```mermaid
sequenceDiagram
    actor User
    participant Genie as Genie / MCP Client
    participant MCP as MCP Server (/mcp)
    participant API as @twiggy/commerce
    participant DB as PostgreSQL / SQLite

    User->>Genie: "Order spicy veg under ₹300, no peanuts"
    Genie->>MCP: search_restaurants + add_to_cart
    MCP->>API: Enforce diet, allergens, open status
    API->>DB: Save CartItem
    Genie->>MCP: preview_order
    MCP->>API: Re-validate & hash cart
    API->>DB: Create OrderConfirmation (cf_..., TTL 300s)
    API-->>User: Preview total + confirmationId
    Note over User,Genie: Vague "looks good" is REJECTED
    User->>Genie: "Yes" (explicit confirmation)
    Genie->>MCP: place_order(confirmationId)
    MCP->>API: Atomic transaction: verify owner, TTL, hash, ₹2,000 limit
    API->>DB: Claim consumedAt + Create Order + Clear Cart
    API-->>User: Order ORD-... placed (live SSE tracking starts)
```

---

## Live Deployment

| Service | URL / Location |
| :--- | :--- |
| **Backend API & MCP (Render)** | `https://twiggy-agentic.onrender.com` |
| **Health Check** | `https://twiggy-agentic.onrender.com/api/health` |
| **Interactive Docs** | `https://twiggy-agentic.onrender.com/api/docs` |
| **OpenAPI 3.0 Spec** | `https://twiggy-agentic.onrender.com/api/openapi.json` |
| **Remote MCP Endpoint** | `https://twiggy-agentic.onrender.com/mcp` |
| **GitHub Repository** | `https://github.com/SaiPraneeth-E/twiggy-agentic` |

---

## API & MCP Reference

See [docs/API.md](docs/API.md) for full request/response examples.

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | None | Status, dataset counts, MCP tool list |
| `POST` | `/api/eval/token` | None | Create fresh test user & Bearer JWT for REST + `/mcp` |
| `POST` | `/api/auth/signup` · `/login` | None | Account creation & login |
| `GET/PUT` | `/api/auth/me` · `/api/profile` | Bearer | Profile, diet, allergens, city, default budget |
| `GET/POST` | `/api/addresses` | Bearer | Manage delivery addresses |
| `GET` | `/api/restaurants` | Optional | Filtered search (`city`, `cuisine`, `diet`, `maxPrice`, `maxETA`, `spiceLevel`, `allergens`, `q`) |
| `GET` | `/api/restaurants/:id/menu` | Optional | Restaurant info & menu with live ETA & safety counts |
| `CRUD` | `/api/cart` · `/api/cart/items` | Bearer | Single-restaurant cart with backend safety checks |
| `POST` | `/api/orders/preview` | Bearer | Mint single-use `confirmationId` & snapshot |
| `POST` | `/api/orders` | Bearer | Atomically place order with `confirmationId` |
| `GET/POST` | `/api/orders/:id` · `/cancel` | Bearer | Track & cancel eligible orders |
| `GET` | `/api/orders/:id/stream` | Bearer | SSE live order status timeline |
| `POST` | `/api/chat/stream` | Bearer | SSE streaming Genie agent + real MCP tool traces |
| `POST` | `/mcp` | Bearer | Authenticated Streamable HTTP MCP server (**8 tools**) |

### Connecting External MCP Clients

Generate a per-user Bearer token:
```bash
curl -X POST https://twiggy-agentic.onrender.com/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bengaluru","budget":500}'
```

**MCP Inspector:**
- Transport: `Streamable HTTP`
- URL: `https://twiggy-agentic.onrender.com/mcp`
- Header: `Authorization: Bearer <token>`

**Cursor / Claude Desktop:**
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "https://twiggy-agentic.onrender.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN_FROM_API_EVAL_TOKEN"
      }
    }
  }
}
```

---

## Testing & Evaluation Results

### Automated Test Suite (`npm test` — Vitest)
Actual measured result: **`8/8 passed`** covering:
- All 120 restaurants & 3,000 dishes seeded with original IDs (`R001`, `D0001`).
- Signup, login, invalid credentials, token verification, and `POST /api/eval/token`.
- Guardrails: veg/nonveg trap, Jain-vs-veg trap, eggetarian trap, multiple-allergen trap, unavailable dish trap, single-restaurant cart enforcement, closed restaurant (`R013`), prompt-injection sanitization (`R007`).
- Confirmation security: missing/invalid/expired/reused/cross-user `confirmationId`, cart modification invalidation, ₹2,000 high-value approval trap, order lifecycle & cancellation rules.
- Real MCP Client ↔ Server transport with all 8 exact tools.
- Multi-turn Genie conversation: clarifying question → order preview → `"make it two"` → dish swap → vague `"looks good"` rejected → `"No"` rejection → explicit `"Yes"` places order → tracking → Hinglish ordering.

### 40-Intent Dataset Evaluation (`npm run eval`)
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
| **ESTIMATED LLM COST** | **₹0** (local engine; cloud LLM cost applies when API keys are set) |

### Meaningful Bug Discovered & Fixed During Evaluation
Initial runs failed `"order something spicy under 350 that arrives in 30 minutes, no peanuts, I am vegetarian"` because:
1. The allergen-conflict detector matched `"peanut"` inside the **negated** phrase `"no peanuts"` and refused the order as an allergy violation.
2. `parseNumberWord()` matched `30` from `"30 minutes"` instead of explicit dish quantities.

**Fix:** Added negation-aware regex guards and explicit quantity-phrase matching in [packages/agent/src/index.ts](packages/agent/src/index.ts). Re-running produced **8/8 tests** and **40/40 intents passing**.

---

## Project Structure

```text
twiggy-genie/
├── apps/
│   ├── web/                    # Next.js 15 App Router (Vercel)
│   │   ├── public/images/      # 12 bespoke editorial food photos & macro cutouts
│   │   └── src/
│   │       ├── app/            # / (showcase), /story (exploded dish), /app (Genie studio)
│   │       ├── components/     # LandingPage, ExplodedDishStage, GenieApp, GenieOrb,
│   │       │                   # FoodCursorCanvas, VoiceButton
│   │       └── lib/            # media.ts, dishScenes.ts, types.ts
│   └── api/                    # Express Commerce API + SSE + /mcp + Simulator (Render)
├── packages/
│   ├── shared/                 # Zod schemas, diet/allergen logic, ETA, pricing, sanitizer
│   ├── database/               # Prisma client wrapper (PostgreSQL & SQLite mirror)
│   ├── commerce/               # Single source of truth business logic + simulator
│   ├── mcp-server/             # Official @modelcontextprotocol/sdk server (8 tools)
│   └── agent/                  # Vercel AI SDK (Gemini/OpenAI/Groq/OpenRouter) + local fallback
├── prisma/
│   ├── schema.prisma           # Canonical PostgreSQL schema
│   ├── schema.sqlite.prisma    # Local dev SQLite mirror schema
│   └── migrations/             # Checked-in initial SQL migration
├── dataset/                    # Official 120 restaurants, 3,000 dishes, 40 intents, README
├── scripts/                    # import-dataset.ts, seed.ts, evaluate.ts, prisma-helper.mjs
├── tests/                      # Vitest end-to-end suite (8/8 tests)
├── reports/                    # evaluation-results.json & evaluation-summary.md
├── docs/                       # ARCHITECTURE.md & API.md
├── Dockerfile.api              # Production API/MCP/Simulator container (Render/Railway)
├── Dockerfile.web              # Production Next.js container
├── docker-compose.yml          # Full stack local Postgres + API + Web
├── vercel.json                 # Vercel monorepo build configuration
└── .env.example                # Documented environment variable template
```

---

## Local Development

```bash
# 1. Clone & configure
git clone https://github.com/SaiPraneeth-E/twiggy-agentic.git
cd twiggy-agentic
cp .env.example .env

# 2. Install, generate Prisma client, migrate & seed
npm install
npm run db:generate
npm run db:migrate
npm run build --workspace=@twiggy/shared
npm run build --workspace=@twiggy/database
npm run db:seed

# 3. Build & run locally
npm run build
npm run dev
```

- **Demo Login:** `demo@twiggy.app` / `twiggy123` (veg, peanut-free, Bengaluru)
- **Web App:** `http://localhost:3000` (`/`, `/story`, `/app`)
- **API & MCP:** `http://localhost:4000` (`/api/health`, `/api/docs`, `/mcp`)

### Run Full Stack with Docker Compose
```bash
docker compose up --build
```

---

## Environment Variables

### Vercel (Frontend)
```env
NEXT_PUBLIC_API_URL=https://twiggy-agentic.onrender.com
API_INTERNAL_URL=https://twiggy-agentic.onrender.com
```

### Render / Railway (Backend + MCP)
```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
JWT_SECRET=<random-32-plus-char-secret>
CORS_ORIGINS=https://YOUR_VERCEL_DOMAIN.vercel.app
SIMULATOR_ENABLED=true
SIMULATOR_INTERVAL_MS=8000

# Optional LLM (default: built-in local MCP engine if unset)
GENIE_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-api-key>
GEMINI_MODEL=gemini-flash-latest
```

---

## Known Limitations & Design Notes
- Local zero-setup development uses SQLite (`prisma/schema.sqlite.prisma`); production deployments use the matching PostgreSQL schema (`prisma/schema.prisma`) via `prisma db push` in `Dockerfile.api`.
- The scroll-driven dish experience uses bespoke photorealistic food photography and 3 isolated black-studio macro cutouts (`ing-rice.jpg`, `ing-herbs.jpg`, `ing-paneer.jpg`) combined with zoomed macro loupes and SVG leader lines rather than low-poly procedural 3D meshes.
- Render's free PostgreSQL + Web Service tier may take ~30–50s to wake on the first cold request.
