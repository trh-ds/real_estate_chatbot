# PRD: AI Document Assistant for Real Estate
**Free Trial Wedge Product → Paid Automation Suite**

Working name: *EstateMind* (placeholder — rename freely)

---

## 1. Background & Opportunity

Real estate owners running Meta ads or active on LinkedIn are already spending money to generate leads, but lose a large chunk of them to slow follow-up and repetitive manual answering — price, payment plan, possession date, floor plan, RERA number, amenities. They have no tech team and no patience for a long sales pitch.

The wedge: give them a **working, branded AI assistant built from their own documents, in minutes, for free**. Let them test it "as their own customer" before asking for a rupee. This removes the trust barrier that kills most cold AI-automation pitches.

---

## 2. Goal of the Demo

- **Primary goal:** convert real estate owners into paying clients for the full automation suite.
- **Demo success criteria:** owner uploads a doc → gets a working, branded chatbot in under 5 minutes → tests it like a customer → sees a lead captured + sees a simple insights screen.
- This is intentionally a *thin slice* of the bigger system (lead qualification, WhatsApp bot, CRM sync, scheduling) — enough to prove the concept, not enough to be the whole product.

---

## 3. Target User (ICP)

- Independent brokers, small developers, or channel partners running paid ads on Meta or active on LinkedIn
- 1–3 person teams, no in-house tech/IT
- Currently answering buyer queries manually via WhatsApp/calls, often with delay
- Has PDFs already sitting around: brochure, price list, floor plan, payment plan

---

## 4. Funnel / User Journey

1. Outreach (LinkedIn DM, Meta ad comment, cold call) → *"I built something that answers your customer queries instantly — want to try it free, takes 5 minutes?"*
2. Send a unique trial link (no install, no signup friction)
3. Owner uploads 1–3 PDFs (brochure / price sheet / floor plan)
4. System auto-chunks + indexes (~1–2 min), generates a branded chatbot
5. Owner is told: *"Now ask it whatever a customer would ask you."*
6. Owner tests it, sees accurate grounded answers, sees a sample lead get captured mid-chat
7. Owner is shown a one-screen dashboard: questions asked, leads captured, time saved
8. Pitch: *"This is the document layer. Full system adds WhatsApp, site-visit booking, lead qualification, CRM sync — here's pricing."*

---

## 5. MVP Demo — Must-Have Features

These need to land the "wow" inside one sitting (~5–10 min call/screen-share).

| Feature | Why it impresses |
|---|---|
| One-click PDF upload (brochure, price list, floor plan, payment plan) | Zero setup friction — they expect this to be hard |
| Auto-chunk + index in under 2 minutes | Speed is the headline — "it's already live" |
| **Branded chat widget** — bot name = "[Their Company] Assistant," their logo/color, no visible "powered by" | Makes it feel like *their* product, not a generic tool — this is the single biggest trust/ownership lever |
| Grounded answers with source reference (e.g. "as per your Price List, Tower B") | Proves it's not hallucinating — critical for a skeptical, non-technical buyer |
| WhatsApp-style chat UI, mobile-first | Matches what they already use daily; a generic web-chat box feels foreign |
| Mid-conversation lead capture (after 2–3 exchanges, bot asks for name/phone to "send full payment plan PDF" or "schedule a site visit") | Shows the ROI isn't just Q&A — it's lead capture, which is what they actually care about |
| Shareable trial link, works on any device, no login wall for the prospect-as-customer test | Removes friction so the owner actually completes the test in the call |
| One-screen analytics: total chats, top questions, leads captured | This is the closing screen — the proof point that gets the upsell conversation started |
| Same-day turnaround (ideally live before the call ends) | The speed *is* the pitch — reinforces "imagine what the full system does" |

---

## 6. Phase 2 — Paid Upsell Features (tease, don't build for trial)

Show as a short "what's next" slide at the end of the demo, not built into the free version:

- WhatsApp Business API integration — same bot, live on their actual number
- Multi-property/listing matching — buyer states criteria, agent gets a shortlist with images
- Site-visit scheduling + automated reminders (cuts no-shows)
- CRM sync (Sheets/Zoho/custom) — auto-tag and route leads
- Lead scoring + nurture sequences (possession updates, festival touchpoints, resale follow-up)
- Hindi/Gujarati support alongside English — strong differentiator in Tier 2 markets
- After-hours voice/outbound calling agent
- Auto cross-posting listings to 99acres/MagicBricks/social
- Competitor pricing intelligence (scrape comps, suggest pricing)

---

## 7. Technical Architecture (MVP scope)

- **Frontend:** lightweight React/Next.js app; shareable trial link, no login wall for the chat itself (owner gets a simple dashboard login)
- **File ingestion:** PDF text extraction (PyMuPDF for digital PDFs; OCR fallback — Mistral OCR or similar — for scanned brochures)
- **Chunking + embeddings:** straightforward semantic chunking, stored in pgvector or Chroma (no need for heavier infra at this scale)
- **Retrieval + generation:** Claude API for the Q&A layer, grounded strictly on retrieved chunks; system prompt enforces "don't answer outside the provided documents"
- **Backend:** FastAPI, async
- **Multi-tenancy:** single deployment, partitioned by `client_id` — far cheaper to operate than spinning up per-client instances for free trials
- **Branding:** logo/color/bot-name stored per `client_id`, injected at runtime into the widget
- **Analytics:** simple events table (`chat_started`, `question_asked`, `lead_captured`) feeding the one-screen dashboard
- **Hosting:** Railway/Vercel for fast spin-up per trial

---

## 8. Non-Functional Requirements

- **Data isolation:** real estate docs sometimes contain commission structures or internal notes — strict per-tenant isolation, and say so explicitly in the pitch; it builds trust fast
- **Latency:** replies under 3–4 seconds — owners are testing live, patience is short
- **Cost control:** cap free trial usage (e.g. 50 messages or a 7-day window) so non-converting prospects don't run up token costs indefinitely
- **No storage commitment promised:** be upfront that trial data may be cleared if they don't convert — keeps your liability light

---

## 9. Suggested Demo Script

1. **Open (30 sec):** "I'm going to show you something live, not a slide deck."
2. **Upload (1 min):** Screen-share, drag in their brochure/price list while talking.
3. **Reveal (1 min):** Show the branded widget with their logo/name live.
4. **Hand-off (2–3 min):** "Now you ask it — pretend you're a customer texting you at 11pm." Let *them* type the questions; this is more convincing than you demoing it.
5. **Lead capture moment:** Let the bot naturally ask for contact info mid-chat — point it out: "See that? That's a lead, captured automatically, outside your working hours."
6. **Dashboard reveal (1 min):** Show questions asked + lead captured screen.
7. **Bridge to paid:** "This is the document layer. Imagine this live on your WhatsApp number, booking site visits, syncing to a sheet automatically — that's the full package."

---

## 10. Suggested Pricing Structure (directional — validate against a few real conversions before locking in)

| Tier | Scope | Setup (one-time) | Maintenance (monthly) |
|---|---|---|---|
| Stage 1 | Document Q&A assistant only (post-trial conversion) | ₹15,000–₹40,000 | ₹3,000–₹8,000 |
| Stage 2 | Full suite: WhatsApp live, lead qualification, scheduling, CRM sync | ₹50,000–₹1,50,000 | ₹10,000–₹25,000 |

Builders/developers with higher ticket sizes per unit can usually absorb the higher end; individual brokers will sit at the lower end. Treat these as a starting anchor, not a fixed price — your first 3–5 deals will tell you the real number for your positioning.

---

## 11. Build Timeline (solo dev, realistic)

- **Week 1:** Core RAG pipeline + PDF ingestion + branded widget + upload flow
- **Week 2:** Lead-capture logic + analytics dashboard + polish + branding injection
- **Ongoing:** iterate based on objections/feedback from each live demo

---

## 12. Risks / Open Questions

- **Token cost creep** if many free trials don't convert — enforce usage caps from day one
- **Data security objections** from owners — address proactively, don't wait to be asked
- **Differentiation** — generic "AI chatbot" tools already exist; your edge is speed of setup, WhatsApp-native feel, personal hands-on service, and India-specific context (Hindi/Gujarati, broker workflows) that off-the-shelf tools don't have