# ROADMAP — Nxtvision WhatsApp AI Agent Demo

## Overview
Next.js 16 App-Router monolith. Personalized `/demo/[slug]` WhatsApp-style chat (Groq + lean JSON context-stuffing) + broker `/dashboard` calendar. File-backed store (Neon later). Hard deadline Jul 13 2026.

## Status
- [x] Scaffold + deps + shadcn primitives
- [x] data/dummy_listings.json, data/agencies.json, .env.local.example
- [x] SHARED.md contract (architecture + API + models + ownership)
- [ ] Wave 2A — Backend (lib/, app/api/**, proxy.ts)
- [ ] Wave 2B — Frontend (app pages, components/**)
- [ ] Wave 3 — lint + build + fixes

## Wave 2 (parallel)
| Subagent | Scope | Files |
|----------|-------|-------|
| backend | lib/groq, lib/auth, lib/db, lib/qualification; app/api/{chat,leads,calendar,auth,agencies}; proxy.ts | see SHARED.md "File ownership · Backend" |
| frontend | app/{page,layout,login,dashboard,demo}; components/{chat,dashboard,landing} | see SHARED.md "File ownership · Frontend" |

## Known unknowns
- Vercel serverless ephemerality for file store — acceptable for demo, swap lib/db.ts to @neondatabase/serverless post-pilot.

## Out of scope
Chroma Cloud, real WhatsApp/Meta, payments, multi-tenant hardening, live Dubai API.