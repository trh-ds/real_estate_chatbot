# AGENT.md

Instructions for any coding agent (Claude Code, Cursor, etc.) working on this repo.
Source of truth for product scope: `real_estate_ai_assistant_PRD.md` — read it first if present in the repo.

---

## Project Summary

A multi-tenant, branded RAG chatbot for real estate owners. Owner uploads their own documents (brochure, price list, floor plan, payment plan) → system chunks + embeds them → owner gets a white-labeled chat widget trained only on their docs → widget captures leads mid-conversation → owner sees a simple analytics dashboard. Free trial product used to sell a larger automation suite (out of scope for this build — see "Out of Scope" below).

---

## Tech Stack (use exactly this unless there's a strong reason to deviate — flag it before switching)

- **Backend:** FastAPI, Python, async everywhere for I/O-bound calls
- **DB + vector store:** Postgres with `pgvector` extension — one database for relational data (clients, leads, conversations) and embeddings, avoids running two separate stores
- **LLM:** Claude API (Anthropic) for answer generation
- **PDF extraction:** PyMuPDF for digital PDFs; OCR fallback for scanned brochures
- **Frontend:** Next.js / React — separate widget app (embeddable, public) and dashboard app (owner-facing, authed)
- **Hosting:** Railway or Vercel
- **Auth:** simple JWT-based login for the owner dashboard; the public trial chat widget itself needs no login, only a `client_id`/slug in the URL

---

## Suggested Repo Structure

```
backend/
  app/
    main.py
    api/
      upload.py
      chat.py
      analytics.py
      auth.py
    core/
      config.py
      db.py
    services/
      chunking.py
      embeddings.py
      retrieval.py
      llm.py
      lead_capture.py
    models/
      client.py
      document.py
      chunk.py
      conversation.py
      lead.py
      event.py
  requirements.txt
frontend/
  widget/      # public embeddable chat
  dashboard/   # owner-facing analytics + branding setup
```

---

## Core Data Model

- `clients` — id, name, logo_url, brand_color, bot_name, created_at, trial_expires_at, message_cap
- `documents` — id, client_id, filename, status (processing/ready/failed)
- `chunks` — id, document_id, content, embedding (vector), page_ref
- `conversations` — id, client_id, session_id, started_at
- `messages` — id, conversation_id, role (user/assistant), content, created_at
- `leads` — id, client_id, conversation_id, name, phone, captured_at
- `events` — id, client_id, type (chat_started / question_asked / lead_captured), metadata, created_at

Every query that touches client data **must** filter by `client_id`. No exceptions, no shared queries across tenants.

---

## Build Order (matches PRD Week 1 / Week 2 scope)

1. PDF upload → text extraction → chunking → embedding → store in `chunks`
2. Chat endpoint: embed user query → retrieve top-k chunks for that `client_id` → call Claude with a grounding-only system prompt → return answer + source reference
3. Branded widget: fetch `clients` row by slug, render chat UI with their logo/color/bot name, no visible "powered by" text
4. Lead capture: after N exchanges (or on detected buyer intent), bot asks for name/phone naturally, writes to `leads`, fires an `event`
5. Analytics dashboard: aggregate `events`/`leads`/`conversations` per client, simple counts + top questions list
6. Trial guardrails: enforce `message_cap` and `trial_expires_at` server-side in the chat endpoint, not just in the UI

---

## Non-Negotiable Constraints

- **Grounding only:** the system prompt must instruct the model to answer strictly from retrieved chunks and explicitly say "I don't have that information" when nothing relevant is retrieved. Never let it free-associate an answer.
- **Tenant isolation:** every DB query scoped to `client_id`. Write a test that confirms client A's chat can never retrieve client B's chunks.
- **Latency target:** chat responses under 3–4 seconds end to end.
- **Cost control:** trial usage caps enforced server-side (message count + expiry date), not just disabled in the frontend.
- **White-label:** trial widget shows the client's branding only — no visible Anthropic/Claude/tool branding in the UI.

---

## Coding Conventions

- Python: type hints everywhere, Pydantic models for all request/response schemas
- Async/await for all I/O (DB calls, LLM calls, file processing)
- Secrets in `.env`, never committed — `ANTHROPIC_API_KEY`, `DATABASE_URL`
- Use Alembic (or similar) migrations for schema changes, don't hand-edit the DB
- Small, working commits over big batched ones — easier to roll back a bad change mid-vibe-coding session

---

## Out of Scope for This Build (Phase 2 — do not implement yet)

WhatsApp integration, multi-listing/buyer matching, site-visit scheduling, CRM sync, lead nurture sequences, multi-language support, voice/outbound calling, listing cross-posting, pricing intelligence. These are sold as the paid upsell after the trial — see PRD section 6. If asked to "add WhatsApp" or similar mid-build, flag that it's Phase 2 scope before proceeding.

---

## Validation Checklist Before Calling a Feature Done

- [ ] Ask a question with no relevant document content → bot declines instead of hallucinating
- [ ] Two different `client_id`s never see each other's chunks/leads/conversations
- [ ] Chat response time stays under ~4 seconds on a typical 10–20 page brochure
- [ ] Widget renders with correct branding (logo, color, bot name) per client
- [ ] Lead capture fires and is queryable in the dashboard after a test conversation
- [ ] Message cap / trial expiry actually blocks further chat once exceeded