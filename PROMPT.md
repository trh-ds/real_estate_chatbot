# Nxtvision WhatsApp AI Agent — Demo App
## Build Prompt for GLM5.2 (via OpenCode)

> Context snapshot: July 11, 2026. This whole file is the build prompt — paste it to GLM5.2 as-is. It covers the idea, tech stack, architecture, folder structure, every feature (exact auth/calendar/popup behavior included), a minimal-coding build order, and the customer-facing copy. Where something is marked **(your call)**, use judgment inside the stated constraints — default to whatever ships fastest. This is a 2 hr/day build against a hard **Jul 13, 2026** deadline, not a production system.

---

## 1. The Idea

Tirth runs **Nxtvision Business Solutions**, an AI automation agency. This app is the centerpiece of a 31-day outreach sprint to land Nxtvision's first non-India client: **AI-powered WhatsApp lead-response agents for Dubai real estate brokers.**

**The pitch, in one line:** in Dubai real estate, a buyer typically messages 4–5 agents about the same listing at once. Whoever replies first usually gets the viewing — regardless of who has the better unit. Brokers are losing deals purely to reply speed, and this app proves an AI agent closes that gap.

**What this app actually is:** not the production system — a **personalized, sendable demo**. Each prospect gets their own link (`nxtvision-demo.vercel.app/demo/[agency-slug]`) preloaded with a few of their own real listings, so opening it feels like "this is already running for me," not a generic sales deck. Two "wow" moments by design:

1. **The chat itself** — an AI that already knows their listings and replies instantly, in English or Arabic.
2. **The dashboard** — proof that hot leads don't just get answered, they land on a calendar, pre-qualified, ready to close. This is the ROI made visible.

It closes with a low-friction ask: a **free 7-day pilot** on their real WhatsApp (via a BSP — Wati / AiSensy / Interakt / Gallabox — once they sign; not part of this build, see §12).

This reuses the same Groq + retrieval RAG shape already proven in **Maya** and the **ABC Coaching WhatsApp bot** — same pattern, new domain (Dubai real estate), new front door (a WhatsApp-look-alike web widget, since a cold-outreach demo can't route through real WhatsApp — that needs the client's own Meta Business verification + UAE trade license).

---

## 2. Tech Stack

⚠️ A few things shifted since this stack was first sketched out — worth knowing before you start, as of July 2026:

| Layer | Choice | Note |
|---|---|---|
| Framework | **Next.js 16** (App Router) + TypeScript | Current stable is 16.2.x. Next 16 renamed `middleware.ts` → `proxy.ts` — same job, new filename, now runs on the Node.js runtime instead of Edge-only. Use `proxy.ts` (§4). |
| Styling | **Tailwind CSS** + `shadcn/ui` primitives (dialog, button, badge, input) | Fast to generate correctly, consistent look. |
| Icons | `lucide-react` | Lightweight, pairs with shadcn. |
| Chat generation | **Groq**, model `openai/gpt-oss-120b` | Groq deprecated `llama-3.3-70b-versatile` on June 17, 2026 — don't use it, it'll fail. `gpt-oss-120b` is Groq's own recommended replacement and supports tool-calling, which this app needs (§6.3). Swap to the smaller `openai/gpt-oss-20b` if replies feel slow in the live demo. OpenAI-compatible SDK (`groq-sdk`, or plain `fetch` against `https://api.groq.com/openai/v1`). |
| RAG / retrieval | **ChromaDB via Chroma Cloud** (serverless-hosted) | Same engine as Maya/ABC Coaching, but self-hosted Chroma needs a persistent server, which doesn't fit Vercel's serverless functions. Chroma Cloud fixes that — spin up a DB in ~30 seconds, $5 free credit, and the JS/TS client is now first-class, not Python-only. **See the "keep it minimal" note right below — you may not need this at all for the demo phase.** |
| Structured data (leads, calendar) | **Postgres via Neon**, provisioned through the Vercel Marketplace | Vercel's own Postgres/KV products were sunset — Marketplace + Neon is the current path: `vercel install neon` provisions it and injects `DATABASE_URL` automatically. Neon's official Vercel template even ships pre-configured for OpenCode. |
| Auth | Hand-rolled: env-var credential check + signed session cookie (`jose`, or plain Node `crypto` for zero extra deps) | One hardcoded username/password — NextAuth/Clerk would be overkill for this. |
| Calendar UI | `react-big-calendar` + `date-fns` localizer | Mature, handles month/week/day views and click handlers out of the box. FullCalendar is a fine swap **(your call)**. |
| Hosting | **Vercel** | Matches Nxtvision's existing infra pattern (same as the Luminav Films stack). |

**Keep it minimal — you probably don't need Chroma Cloud yet.** Each personalized demo only ever surfaces ~5–15 of one broker's listings. Filter `dummy_listings.json` by `agencySlug`/community in plain code and stuff the matches straight into the Groq system prompt as context. No ingestion script, no vector infra, ships faster. Upgrade to real Chroma Cloud RAG post-pilot, once there's a paying client with a large real inventory — or sooner if a technical prospect asks "how does the retrieval actually work." Build order in §9 assumes the lean path by default.

**Setup commands:**
```bash
npx create-next-app@latest nxtvision-demo --typescript --tailwind --app
cd nxtvision-demo
npm install groq-sdk jose lucide-react react-big-calendar date-fns
npx shadcn@latest init
vercel install neon
# Only if going full Chroma Cloud RAG instead of the lean route:
# sign up at trychroma.com, create a DB, grab API key + tenant + database
npm install chromadb
```

---

## 3. System Architecture

**Public demo flow:**
1. Prospect opens their personalized link → landing page + WhatsApp-style chat widget loads, greeting references their agency.
2. They send a message → `POST /api/chat`.
3. The route builds context: that agency's relevant listings (JSON filter, or Chroma Cloud query) + FAQ snippets + whatever qualification fields are already known this session.
4. One Groq call (`openai/gpt-oss-120b`) with a system prompt carrying the guardrails (§8) and that context. The model replies conversationally **and** can call a `capture_lead_info` tool whenever it learns something new — see §6.3 for the exact schema.
5. If a tool call comes back, `/api/chat` writes/updates a `Lead` row in Neon. If the lead is `hot` and wants a viewing, it also creates a `CalendarEvent`.
6. Separately: the broker goes to `/login`, submits the static credentials, `/api/auth/login` validates against env vars and sets a signed cookie. `proxy.ts` checks that cookie on every `/dashboard/*` request.
7. `/dashboard` renders `react-big-calendar` from `GET /api/calendar`. Clicking an event opens `ClientDetailModal`, which fetches `GET /api/leads/[id]` for the full record.

```mermaid
flowchart TD
    A["Prospect opens /demo/agency-slug"] --> B["Landing page + WhatsApp-style chat widget"]
    B -->|"sends message"| C["POST /api/chat"]
    C --> D["Build context"]
    D --> E["Listings + FAQ: lean JSON filter, or Chroma Cloud query"]
    D --> F["Session qualification state so far"]
    E --> G["Groq: openai/gpt-oss-120b"]
    F --> G
    G -->|"natural reply"| B
    G -->|"tool call: capture_lead_info"| H["Write/update Lead"]
    H --> I["Neon Postgres"]
    H -->|"if hot + wants viewing"| J["Create CalendarEvent"]
    J --> I

    K["Broker visits /login"] --> L["POST /api/auth/login checks env creds"]
    L -->|"sets signed session cookie"| M["proxy.ts guards every /dashboard/* request"]
    M --> N["/dashboard renders CalendarView"]
    N -->|"GET /api/calendar"| I
    N -->|"click an event"| O["ClientDetailModal"]
    O -->|"GET /api/leads/id"| I
```

---

## 4. Folder Structure

```
nxtvision-demo/
├── app/
│   ├── page.tsx                     # fallback/generic landing (no agency slug)
│   ├── layout.tsx
│   ├── globals.css
│   ├── demo/
│   │   └── [slug]/
│   │       └── page.tsx             # personalized per-broker demo page
│   ├── login/
│   │   └── page.tsx
│   ├── dashboard/
│   │   ├── layout.tsx               # renders children — auth is enforced in proxy.ts
│   │   └── page.tsx                 # calendar view
│   └── api/
│       ├── chat/route.ts            # POST — context building + Groq call + tool handling
│       ├── leads/
│       │   ├── route.ts             # GET (list, optional ?agency= filter) / POST
│       │   └── [id]/route.ts        # GET one lead — powers the modal
│       ├── calendar/route.ts        # GET events for the dashboard
│       └── auth/
│           ├── login/route.ts
│           └── logout/route.ts
├── components/
│   ├── chat/
│   │   ├── ChatWidget.tsx
│   │   ├── ChatBubble.tsx
│   │   ├── ListingCard.tsx          # inline property card rendered in chat
│   │   ├── TypingIndicator.tsx
│   │   └── DemoDisclaimerBanner.tsx
│   ├── dashboard/
│   │   ├── CalendarView.tsx
│   │   ├── ClientDetailModal.tsx
│   │   ├── HotLeadBadge.tsx
│   │   └── StatsBar.tsx
│   ├── landing/
│   │   ├── Hero.tsx
│   │   └── ReplySpeedComparator.tsx
│   └── ui/                          # shadcn primitives
├── lib/
│   ├── groq.ts                      # client + system prompt builder + tool schema
│   ├── vectorstore.ts               # Chroma Cloud client + retrieval (skip if going lean)
│   ├── db.ts                        # Neon/postgres client
│   ├── auth.ts                      # sign/verify session cookie
│   └── qualification.ts             # hot/warm/cold logic
├── data/
│   ├── dummy_listings.json          # already built — 50 listings, 10 Dubai communities
│   └── agencies.json                # per-prospect personalization config
├── scripts/
│   └── ingest.ts                    # embeds dummy_listings.json into Chroma (only if not lean)
├── proxy.ts                         # Next.js 16 name for what used to be middleware.ts — guards /dashboard/*
├── .env.local.example
└── README.md
```

---

## 5. Data Models

```typescript
// Already built — matches data/dummy_listings.json (50 rows, 10 Dubai communities)
interface Listing {
  id: string;
  community: string;
  building_name: string;       // fake — invented, not a real Dubai tower
  developer: string;           // fake — invented, not a real developer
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
  description: string;         // natural language — ready to stuff into a prompt or embed
  agent_note: string;
}

// Per-prospect personalization — hand-maintained, not a full CMS (~150 prospects, manual outreach)
interface AgencyConfig {
  slug: string;                 // e.g. "marina-elite-realty"
  agencyName: string;
  contactName?: string;
  greetingHook?: string;        // e.g. "Hi! Ask me about your Marina Heights listing."
  listingIds: string[];         // subset of Listing.id relevant to this broker
}

interface Lead {
  id: string;
  agencySlug: string;
  name?: string;
  phone?: string;
  budgetMin?: number;
  budgetMax?: number;
  area?: string;
  buyOrRent?: "buy" | "rent";
  timeline?: string;
  financingStatus?: string;
  urgency: "cold" | "warm" | "hot";
  aiSummary?: string;            // wow feature — one AI-written paragraph, §7
  suggestedFollowUp?: string;    // wow feature — draft WhatsApp follow-up, §7
  transcript: { role: "user" | "assistant"; content: string }[];
  createdAt: string;
}

interface CalendarEvent {
  id: string;
  leadId: string;
  title: string;                 // e.g. "Viewing — Ahmed (Marina 2BR) · Marina Elite Realty"
  start: string;
  end: string;
  status: "proposed" | "confirmed";
}
```

---

## 6. Core Features

### 6.1 Landing / personalized demo page (`/demo/[slug]`)
Hero referencing the agency by name + the `ReplySpeedComparator` widget (§7) + the chat widget below the fold. Falls back to a generic version at `/` if no slug matches. Put the disclaimer banner (§8) somewhere genuinely visible — not buried in a footer.

### 6.2 WhatsApp-style chat widget
Match WhatsApp's familiar visual language — green header, white/light bubbles with tails, timestamps, double-check read receipts, bottom input bar — so it reads as instantly recognizable. **Skip WhatsApp's actual logo/wordmark** though: this goes out cold to prospects, and a generic chat-bubble icon avoids any trademark friction while looking just as credible. Header shows the agency name + "AI Agent · Online" with a green status dot. Add a typing indicator (three bouncing dots) before each reply — sells the "real conversation" feel.

### 6.3 RAG + qualification (`POST /api/chat`)
One Groq call per turn. System prompt built from a template like:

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
{matching listings + FAQ snippets for this agency}
```

Tool schema:
```typescript
{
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
```
When `wantsViewing` is true and `urgency` is `"hot"`, `/api/chat` creates the `CalendarEvent` server-side — the model never claims a booking happened on its own; the tool result is the source of truth.

**Ingestion script shape** (only needed if using full Chroma Cloud, not the lean route):
```typescript
// scripts/ingest.ts — illustrative shape, not the full script
import listings from "../data/dummy_listings.json";
import { getCollection } from "../lib/vectorstore";

const collection = await getCollection();
await collection.add({
  ids: listings.map(l => l.id),
  documents: listings.map(l =>
    `${l.bedrooms}BR ${l.property_type} in ${l.building_name}, ${l.community}. ${l.description} ${l.agent_note}`
  ),
  metadatas: listings.map(l => ({
    community: l.community, listing_type: l.listing_type,
    price_aed: l.price_aed, bedrooms: l.bedrooms, status: l.status,
  })),
});
```

### 6.4 Static auth
- `/login` — simple form, username + password.
- `POST /api/auth/login` — compares submitted values to `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` env vars. On match, signs a short-lived session cookie (httpOnly, secure, ~7-day expiry) with `SESSION_SECRET`.
- `proxy.ts` — checks that cookie's presence + signature on any `/dashboard/*` request, redirects to `/login` if missing or invalid.
- `POST /api/auth/logout` — clears the cookie.

### 6.5 Calendar dashboard (`/dashboard`)
`react-big-calendar` fed by `GET /api/calendar`. Support an optional `?agency=slug` query param to filter to one broker's leads (useful when Tirth is live on a call with a specific prospect); default view shows everything. Each event title shows the lead's first name + area + bedroom count, color-coded by urgency (§7).

### 6.6 Client detail popup
Clicking a calendar event opens `ClientDetailModal`, fetching the full `Lead` by id: name, phone, budget range, area, buy/rent, timeline, financing status, urgency, and the full chat transcript (collapsible). This is the "wow, it actually captured everything" moment — make it feel complete, not sparse.

---

## 7. Wow-Factor Features

**Build these if time allows — high impact, contained effort:**
- **Reply-speed comparator** on the landing page — a simple visual: "Typical broker reply: ~4 hours. This AI: ~4 seconds." Reinforces the entire pitch before they've even opened the chat.
- **Inline listing cards in chat** — when the bot recommends a property, render a small card (price, beds, community, placeholder image) instead of a wall of text. Big visual upgrade for contained effort.
- **Urgency color-coding on the calendar** — hot leads in red/flame, warm in amber, cold in grey. Cheap to add, immediately readable.
- **AI-written lead summary** — one paragraph in the modal, e.g. *"Ahmed wants a 2BR in Marina, budget up to 1.8M AED, moving by September, prefers calls over text."* Reuses the existing Groq call, high perceived value.
- **"Powered by Nxtvision" watermark** — small, tasteful, on the public demo. If a broker forwards the link to a colleague, it still markets the agency.

**Nice-to-have polish — cut without guilt if short on time:**
- AI-drafted follow-up WhatsApp message shown alongside the lead detail, ready to copy.
- A small stats bar on the dashboard (conversations, leads, hot leads this week) — numbers sell.
- `.ics` export on a calendar event so the broker can add it to their own Google/Outlook calendar.
- EN/AR toggle with RTL layout support — strong differentiator for the UAE market specifically.
- "Share transcript" button so a broker can forward a conversation to a colleague.

---

## 8. Guardrails & Non-Negotiables

- Never invent a price, availability, or commission figure — ground every specific claim in CONTEXT.
- Never negotiate price or terms — always route to a human.
- Log every conversation (the `transcript` field on `Lead` — write incrementally, not just at the end).
- Rate-limit public demo sessions to ~15–20 messages with a hard token/cost ceiling per session — this is a public, unauthenticated endpoint.
- Keep `GROQ_API_KEY` and any Chroma credentials server-side only (API routes / server components) — never in client-side code.
- Visible "demo data for illustration purposes" disclaimer somewhere in the public UI — the listings are synthetic (real pricing bands, invented building/developer names).

---

## 9. Minimal-Coding Build Order

**P0 — nothing ships without these:**
- Landing/demo page + chat widget
- `/api/chat` — lean context-stuffing is fine to start (skip Chroma Cloud entirely)
- `capture_lead_info` tool → writes to Neon
- Static auth (`/login` + `proxy.ts`)
- `/dashboard` calendar reading from Neon
- Click event → detail modal
- Demo-data disclaimer visible on the public page

**P1 — do these if the Jul 10–13 window allows, high ROI for the pitch itself:**
- Per-agency personalization (`agencies.json` + slug routing)
- Inline listing cards in chat
- Reply-speed comparator
- Urgency color-coding on the calendar
- AI-written lead summary in the modal

**P2 — polish, skip without guilt if short on time:**
- Suggested follow-up draft, stats bar, `.ics` export, EN/AR toggle, transcript share
- Upgrading from lean context-stuffing to full Chroma Cloud RAG

---

## 10. Environment Variables

```
GROQ_API_KEY=
DATABASE_URL=              # auto-injected by `vercel install neon`
DASHBOARD_USERNAME=
DASHBOARD_PASSWORD=
SESSION_SECRET=            # random 32+ char string

# only if using full Chroma Cloud RAG, not the lean route
CHROMA_API_KEY=
CHROMA_TENANT=
CHROMA_DATABASE=
```

---

## 11. Customer-Facing Description

Starting point for the landing page copy itself — not just internal notes:

**Hero:**
> Someone in Dubai is messaging four other agents about a listing just like yours — right now. The first one to reply gets the viewing, even if your unit is the better deal. This is what your WhatsApp could sound like instead: instant, every time, in English or Arabic, day or night. Try it below — it already knows your listings.

**Why it matters:**
- Replies in seconds, not hours — stop losing leads to whoever answers first.
- Asks the right questions automatically — budget, area, timeline, buy or rent — so you only spend time on leads that are ready.
- Every serious lead lands on your calendar already qualified, full details one tap away.

**Pilot CTA:**
> This demo runs on placeholder listings so you can see exactly how it behaves. Plug in your real inventory and it's live in days — try it free for 7 days on your own WhatsApp, no commitment.

---

## 12. Out of Scope (explicitly not building now)

- Real WhatsApp / Meta Cloud API integration — happens post-signature via a BSP (Wati, AiSensy, Interakt, or Gallabox), Nxtvision's logic plugs in over webhook/API. Not part of this demo build.
- Payments/billing.
- Real user accounts or roles beyond the one static login.
- Production multi-tenant security hardening — this is a single-deploy demo tool serving all prospects via slug routing, not the eventual per-client SaaS product.
- Live pull from Dubai Pulse / RapidAPI's UAE Real Estate API — synthetic `dummy_listings.json` only, for now.

---

*If anything above is ambiguous, default to whatever ships a working version fastest — this is a 2 hr/day build against a hard deadline, not a production system.*