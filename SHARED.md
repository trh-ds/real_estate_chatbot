# SHARED — Build Contract (single source of truth)

This doc fixes every cross-cutting decision so the **backend** and **frontend** subagents can build in parallel without talking to each other. Read it fully before writing any code.

## Project

Nxtvision WhatsApp AI Agent demo. Next.js 16 (App Router) + TypeScript monolith. A personalized per-broker demo link (`/demo/[slug]`) with a WhatsApp-look-alike chat widget + a broker-only `/dashboard` calendar. Backend is App-Router route handlers + a Neon Postgres DB. Keep it minimal — this is a demo against a hard deadline, not production. **No Chroma Cloud / vector store** — listings are JSON-filtered and stuffed into the Groq system prompt (lean route).

## Next.js 16 facts you MUST honor (read carefully)

- This is **Next.js 16.2.x**, React 19.2, Tailwind v4 (no `tailwind.config.js`; theme via CSS `@theme` in `app/globals.css`).
- Middleware is renamed to **`proxy.ts`** (project root, same level as `app/`). Export a function named **`proxy`** (named export) or default export. Runtime is **nodejs** (the `edge` runtime is NOT supported in proxy). Do NOT set `runtime = 'edge'` anywhere in proxy. `jose` works fine here.
- **Async request APIs:** `params`, `searchParams`, `cookies()`, `headers()` are all **Promises / async**. Always `await` them. In route handlers: `export async function GET(req, { params }: { params: Promise<{ id: string }> }) { const { id } = await params }`.
- `next lint` is removed. Lint script is already `"lint": "eslint"` — run via `npm run lint`.
- The project uses **Turbopack** by default for dev + build. Don't add webpack config.
- Server Components by default; client components need `'use client'` at top. AI chat + calendar + forms are client; pages/layouts are server by default.
- Use the Web `Request`/`Response` API in route handlers (`Response.json(...)`, `new Response(...)`). `NextRequest`/`NextResponse` from `next/server`.
- Auth: hand-rolled. Signed session cookie via `jose` (HS256). `proxy.ts` guards `/dashboard/:path*`.

## Installed dependencies (already in package.json — DO NOT install more)

`next@16.2.10 react@19.2 react-dom@19.2 groq-sdk jose lucide-react react-big-calendar date-fns @types/react-big-calendar @types/node @types/react @types/react-dom eslint eslint-config-next tailwindcss@^4 @tailwindcss/postcss typescript`. shadcn `ui` primitives already exist at `components/ui/{button,badge,input,dialog}.tsx` + `lib/utils.ts` (exports `cn`). Import shadcn primitives from `@/components/ui/...`. Import `cn` from `@/lib/utils`.

Do NOT add new npm packages without extreme reason. Everything you need is installed.

## Env vars (server-only; never expose to client)

```
GROQ_API_KEY=              # server only
DATABASE_URL=              # Neon postgres connection string, server only
DASHBOARD_USERNAME=admin   # static login username
DASHBOARD_PASSWORD=        # static login password
SESSION_SECRET=            # 32+ char random; HS256 key for jose cookies
```
Use `process.env.X` only inside route handlers / server components / lib imported by them. Never in `'use client'` files. There are no `NEXT_PUBLIC_` vars.

## Data files (already present)

- `data/dummy_listings.json` — 50 listings, 10 Dubai communities, 5 each. Schema below.
- `data/agencies.json` — per-broker personalization configs (6 sample agencies). Schema below.
- Root `data.json` is the original copy of `dummy_listings.json` — ignore it, always read `data/dummy_listings.json`.

## Data models

```ts
// data/dummy_listings.json — Listing
interface Listing {
  id: string;               // "LST-001".."LST-050"
  community: string;
  building_name: string;
  developer: string;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  size_sqft: number;
  listing_type: "sale" | "rent";
  price_aed: number;
  price_period: "yearly" | "monthly" | null;
  status: "ready" | "off-plan";
  handover_date: string | null;
  service_charge_aed_per_sqft: number;
  amenities: string[];
  description: string;
  agent_note: string | null;
}

// data/agencies.json — AgencyConfig
interface AgencyConfig {
  slug: string;
  agencyName: string;
  contactName?: string;
  greetingHook?: string;
  listingIds: string[];     // subset of Listing.id
}
```

### Postgres tables (Neon) — backend creates these on first run via a `lib/db.ts` init

```ts
interface Lead {
  id: string;               // uuid pk
  agencySlug: string;       // indexed
  name: string | null;
  phone: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  area: string | null;
  buyOrRent: "buy" | "rent" | null;
  timeline: string | null;
  financingStatus: string | null;
  urgency: "cold" | "warm" | "hot";   // default "cold"
  wantsViewing: boolean;              // default false
  preferredViewingTime: string | null;
  aiSummary: string | null;          // AI-written one-paragraph summary (P1)
  suggestedFollowUp: string | null;  // AI-drafted WhatsApp follow-up (P2)
  transcript: { role: "user" | "assistant"; content: string }[]; // appended each turn
  createdAt: string;                 // ISO timestamp
  updatedAt: string;
}

interface CalendarEvent {
  id: string;               // uuid pk
  leadId: string;           // fk -> leads.id
  title: string;            // "Viewing — {firstName} ({area} {beds}BR) · {agencyName}"
  start: string;            // ISO (preferredViewingTime or now+2 days default)
  end: string;              // ISO (start + 1 hour)
  status: "proposed" | "confirmed";  // default "proposed"
}
```

Use the **`pg` driver is NOT installed** — for Neon, use the **Neon serverless driver `@neondatabase/serverless`**? NO — it is also not installed. **Decision: do NOT add a Postgres driver dependency.** Instead, `lib/db.ts` stores leads + events in a **JSON file on disk** (`data/.store.json`) using `node:fs`. This is a demo on Vercel serverless where disk is ephemeral per instance, but it ships the demo **today** with zero new deps and zero DB provisioning; the interface mirrors Postgres so swapping to `@neondatabase/serverless` later is a one-file change. `lib/db.ts` MUST export an async API ( getById, list, upsert, listEvents, createEvent ) that both backend routes and the frontend-fetching-API use. Mark with a `// ponytail: file-backed store; swap to Neon @neondatabase/serverless post-pilot` comment at top. Guard concurrent writes with a simple in-process mutex (queue). Serverless cold-start resets are acceptable for a demo.

**`leadId` linkage:** `/api/chat` creates a Lead on the first `capture_lead_info` tool call for a session and threads the same `leadId` back through subsequent turns via the request body `leadId` (client holds it after first creation). Calendar events are created server-side when `wantsViewing && urgency === "hot"`.

## API contracts (exact)

All under `/api`. All route handlers default to `runtime = 'nodejs'`. All JSON in/out. All errors return `{ error: string }` or `{ error: { message: string } }`.

### POST /api/chat
- Auth: none (public demo). Rate-limit: cap a session at **20 messages** and ~25k total prompt tokens — track client-side `sessionId`; server rejects with 429 `{ error: "Session limit reached" }` when count exceeds 20.
- Request body:
```json
{
  "agencySlug": "marina-elite-realty",
  "sessionId": "anon-uuid",
  "leadId": "uuid-or-null",
  "messages": [ { "role": "user" | "assistant", "content": "..." } ],
  "message": "latest user text"
}
```
(`messages` is the running transcript the client keeps; `message` is the latest user turn. Either may be relied on — prefer `messages` as source of truth, append `message` if present and not already last.)
- Behavior: build context = agencies.json match by slug → its listingIds → filter dummy_listings.json → format as CONTEXT string. Add FAQ snippets (hardcoded in `lib/groq.ts`: areas we cover, buy vs rent process, that prices/commission are handled by a human). One Groq call `openai/gpt-oss-120b` with the system prompt (below) + tool `capture_lead_info`. If tool call returned: upsert Lead (create if no `leadId`, else update), append this user/assistant turn to `transcript`, and if `wantsViewing && urgency==="hot"` create a CalendarEvent. Then do NOT loop — return the assistant reply.
- Response 200:
```json
{
  "reply": "assistant text",
  "leadId": "uuid",
  "leadUrgency": "hot" | "warm" | "cold",
  "toolCalled": true,
  "listingIds": ["LST-003"]   // ids the assistant referenced (mine from reply text by matching "LST-0xx" — see frontend note)
}
```
Ponytail: `listingIds` — backend may parse the assistant reply for `LST-0xx` substrings; if the model doesn't emit IDs, return `[]` and frontend just renders text. Keep it simple.
- Errors: 400 missing slug, 429 rate limit, 502 Groq failure → `{ error: "..." }`.

### GET /api/leads?agency=slug
- Auth: **session cookie required** (proxy-guarded route lives under /dashboard, but this API is *not* under /dashboard — so the route handler MUST verify the session cookie itself via `lib/auth.ts#verifySession`). 401 if invalid.
- Query `agency` optional; returns all leads or filtered.
- Response 200: `Lead[]` (omit transcript in list view for size — return all scalar fields + `createdAt`).

### GET /api/leads/[id]
- Auth: session cookie (verify in handler). 401 if invalid. 404 if not found.
- Response 200: full `Lead` **including transcript**.

### POST /api/leads
- Not required for the demo (leads are created via `/api/chat`). Stub: 405.

### GET /api/calendar?agency=slug
- Auth: session cookie (verify in handler). 401 if invalid.
- Query `agency` optional.
- Response 200: `CalendarEvent[]`.

### POST /api/auth/login
- Auth: none.
- Request: `{ "username": string, "password": string }` (JSON).
- Behavior: compare to `process.env.DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD`. If missing env, fail. On match, sign a JWT cookie `nxtvision_session` (HS256, `process.env.SESSION_SECRET`, 7-day exp) holding `{ user: username, exp }`. Return 200 `{ ok: true }` with `Set-Cookie` (httpOnly, secure in prod, sameSite=lax, path=/). On miss 401 `{ error: "Invalid credentials" }`.

### POST /api/auth/logout
- Behavior: clear the `nxtvision_session` cookie. Return 200 `{ ok: true }`.

### GET /api/agencies/[slug]  (frontend helper, NO auth)
- Path param `slug`. Returns the `AgencyConfig` for that slug, or 404. Used by the demo page to render personalized hero/greeting client-side.
- Response 200: `AgencyConfig`.

## System prompt + tool (lib/groq.ts) — backend builds this

System prompt template (substitute `{agencyName}` and a CONTEXT block built from the agency's listings):

```
You are an AI leasing/sales assistant for {agencyName} in Dubai, UAE.
Help buyers and renters with their questions, in English or Arabic —
match whichever language they write in.

Rules:
- Only discuss listings and info given in CONTEXT below. Never invent a
  price, availability, or commission figure that isn't in CONTEXT.
- Never negotiate price or terms — say a human agent will follow up.
- If you don't know something, say so and offer a human handoff.
- Keep replies short and conversational — 2-4 sentences, like a real
  WhatsApp message, not an essay.
- Whenever you learn the user's name, phone, budget, area preference,
  buy/rent, timeline, or financing status, call capture_lead_info with
  whatever new fields you've learned — don't wait to have all of them.
- If they show clear urgency (want to view soon, ready to move, ask to
  book), call capture_lead_info with urgency: "hot".

CONTEXT:
{matching listings + FAQ snippets}
```

Tool schema (passed to Groq as `tools`):
```ts
{
  type: "function",
  function: {
    name: "capture_lead_info",
    description: "Save or update qualification info learned about this lead so far.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        phone: { type: "string" },
        budgetMin: { type: "number" },
        budgetMax: { type: "number" },
        area: { type: "string" },
        buyOrRent: { type: "string", enum: ["buy", "rent"] },
        timeline: { type: "string" },
        financingStatus: { type: "string" },
        urgency: { type: "string", enum: ["cold", "warm", "hot"] },
        wantsViewing: { type: "boolean" },
        preferredViewingTime: { type: "string" }
      }
    }
  }
}
```

Use `groq-sdk` (OpenAI-compatible). Model id: `openai/gpt-oss-120b`. If env has no `GROQ_API_KEY`, the chat route should degrade gracefully: return a canned reply like "Demo mode: add a Groq API key to enable live replies." (so the app stays runnable for the frontend team without keys). Never throw on missing key in a way that crashes the page.

Qualification logic (`lib/qualification.ts`): a function `classifyUrgency(text)` returning "hot" | "warm" | "cold" used as a fallback when the model omits urgency. Keep it tiny (keyword match). Hot over-warm over-cold.

## File ownership — who builds what (DO NOT cross these lines)

### Backend subagent owns (and ONLY these):
- `lib/groq.ts` — Groq client (`new Groq()`), system prompt builder `buildSystemPrompt(agency)`, tool schema export, `runChat(...)` returning `{ reply, toolArgs }`.
- `lib/qualification.ts` — `classifyUrgency(text)`.
- `lib/auth.ts` — `signSession(payload)`, `verifySession(cookieValue)`, `SESSION_COOKIE = "nxtvision_session"`, cookie options. Uses `jose`.
- `lib/db.ts` — file-backed store described above. Exports `initStore()` (idempotent, ensureFile), `upsertLead(partial)`, `getLead(id)`, `listLeads(agency?)` (no transcript), `appendTranscript(id, role, content)`, `listEvents(agency?)`, `createEvent(ev)`.
- `app/api/chat/route.ts`
- `app/api/leads/route.ts` (GET only; POST stubs 405)
- `app/api/leads/[id]/route.ts` (GET)
- `app/api/calendar/route.ts` (GET)
- `app/api/auth/login/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/agencies/[slug]/route.ts`
- `proxy.ts` (root) — guard `/dashboard/:path*`; read `nxtvision_session` cookie via `request.cookies.get(...)`, verify with `lib/auth.ts#verifySession`; on failure `NextResponse.redirect(new URL('/login', request.url))`. matcher: `['/dashboard/:path*']`. NB: proxy is nodejs runtime — importing jose is fine.
- `.env.local` — create a real `.env.local` with placeholder `DASHBOARD_PASSWORD=changeme`, `SESSION_SECRET=` a random 32-char string, leave `GROQ_API_KEY`/`DATABASE_URL` empty. (Needed so dev runs without key errors for the frontend dev.)

Do NOT touch `app/` pages, `components/`, `app/globals.css`, `app/layout.tsx`, shadcn `components/ui/*`.

### Frontend subagent owns (and ONLY these):
- `app/layout.tsx` — root layout (keep existing shadcn/Tailwind font setup from scaffold; add nothing breaking).
- `app/page.tsx` — generic landing (no slug) with Hero + ReplySpeedComparator + a hidden-slug note + disclaimer banner.
- `app/demo/[slug]/page.tsx` — personalized demo page (server component shells, fetches `/api/agencies/[slug]`?NO — it can `import agencies from '@/data/agencies.json'` directly server-side; render Hero + chat). Pass `agency` to the client `ChatWidget`.
- `app/login/page.tsx` — login form (client component) → POST /api/auth/login → on success `router.push('/dashboard')`.
- `app/dashboard/layout.tsx` — minimal (renders children; auth enforced by proxy).
- `app/dashboard/page.tsx` — server component that renders `<StatsBar/>` + `<CalendarView/>` + `<ClientDetailModal/>` is client-trigged from calendar; fetch leads/events via fetch to `/api/leads` + `/api/calendar` (server-side fetch with cookie forwarding OR client-side fetch — your call; client-side is simpler, do that).
- `app/globals.css` — keep shadcn additions; add WhatsApp-green accent + any keyframes for typing dots if not in Tailwind.
- `components/chat/ChatWidget.tsx` (client) — the WhatsApp-look-alike. Green header (agency name + "AI Agent · Online" + green dot), messages list, typing indicator, input bar. Calls `POST /api/chat`. Holds `messages`, `leadId`, `sessionId` (persist `sessionId` in sessionStorage, `leadId` in state). Shows inline `ListingCard` when a `listingIds` item is referenced. Rate-limit display after 20 msgs.
- `components/chat/ChatBubble.tsx`
- `components/chat/ListingCard.tsx` — small property card (price, beds, community, placeholder gradient image).
- `components/chat/TypingIndicator.tsx` — three bouncing dots (CSS animation).
- `components/chat/DemoDisclaimerBanner.tsx` — "Demo data for illustration purposes" — genuinely visible.
- `components/landing/Hero.tsx`
- `components/landing/ReplySpeedComparator.tsx` — "Typical broker reply: ~4 hours. This AI: ~4 seconds."
- `components/dashboard/CalendarView.tsx` (client) — `react-big-calendar` with `date-fns` localizer. Events color-coded by urgency (hot=red/flame, warm=amber, cold=grey). Click event → open `ClientDetailModal`.
- `components/dashboard/ClientDetailModal.tsx` (client) — uses shadcn `Dialog`; fetches `GET /api/leads/[id]` (with credentials: 'include'); shows name, phone, budget, area, buy/rent, timeline, financing, urgency, collapsible transcript, `aiSummary` (P1), `suggestedFollowUp` (P2, copy button).
- `components/dashboard/HotLeadBadge.tsx`
- `components/dashboard/StatsBar.tsx` — conversations, leads, hot leads this week (client fetch `/api/leads`). P2 but cheap → include.
- A small "Powered by Nxtvision" watermark component used on the public pages — put it in `components/landing/` or inline; your call.

Do NOT touch `app/api/**`, `lib/**` (except reading `@/lib/utils` `cn` — that already exists), `proxy.ts`, `data/**`.

## Conventions

- Use `lucide-react` icons. Use shadcn primitives (`Button`, `Badge`, `Input`, `Dialog`) where they fit; plain Tailwind otherwise.
- Tailwind v4: arbitrary values and standard utility classes work. No config file needed.
- TypeScript strict is on. No `any` unless unavoidable; prefer `unknown` + narrow.
- No comments unless a `ponytail:` deliberate-simplification note or the user asked. Keep code clean.
- Import alias `@/*` → project root. So `@/lib/groq`, `@/data/agencies.json`, `@/components/...`.
- Reading JSON data: `import listings from '@/data/dummy_listings.json'` works in both server and client components (Vercel/Next handles JSON imports). Technically client importing 50-row JSON is fine.

## What "done" means

- `npm run lint` passes (or only trivial warnings — no errors).
- `npm run build` succeeds (this is the gate; Turbopack build). The app must build with empty `GROQ_API_KEY` (chat degrades to canned reply — see above).
- Dashboard + login unreachable without cookie; reachable with it. Demo pages render with personalized agency.
- Disclaimer is visible on public pages.

## Priority reminder

P0 (must): landing/demo page + chat widget + `/api/chat` + `capture_lead_info`→store + static auth + `/dashboard` calendar + click→modal + visible disclaimer.
P1 (do if time): per-agency personalization, inline listing cards, reply-speed comparator, urgency color-coding, AI-written lead summary in modal.
P2 (skip if rushed): suggested follow-up draft, stats bar, .ics export, EN/AR toggle, transcript share, real Chroma Cloud.
Build order: get a building skeleton with all routes returning stubs first if helpful, then fill in. Ship the lazy version; question extensions in your final message.