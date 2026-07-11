import { NextRequest, NextResponse } from "next/server";
import agencies from "@/data/agencies.json";
import listingsData from "@/data/dummy_listings.json";
import { runChat, type Listing } from "@/lib/groq";
import { classifyUrgency } from "@/lib/qualification";
import { upsertLead, appendTranscript, createEvent, initStore, getLead } from "@/lib/db";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  listingIds: string[];
}

const allListings = listingsData as Listing[];
const agencyList = agencies as AgencyConfig[];

// ponytail: in-process rate limiter; resets on cold start — fine for a public demo
const sessionCounts = new Map<string, number>();
const SESSION_LIMIT = 20;

function lastUserText(messages: { role: string; content: string }[], fallback: string): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content;
  }
  return fallback;
}

function parseListingIds(reply: string): string[] {
  const matches = reply.match(/LST-0\d{2}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

export async function POST(req: NextRequest): Promise<Response> {
  await initStore();
  let body: {
    agencySlug?: string;
    sessionId?: string;
    leadId?: string | null;
    messages?: { role: "user" | "assistant"; content: string }[];
    message?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const agencySlug = body.agencySlug;
  if (!agencySlug) {
    return NextResponse.json({ error: "Missing agencySlug" }, { status: 400 });
  }
  const agency = agencyList.find((a) => a.slug === agencySlug);
  if (!agency) {
    return NextResponse.json({ error: "Unknown agency" }, { status: 400 });
  }

  const sessionId = body.sessionId ?? "";
  const prev = sessionCounts.get(sessionId) ?? 0;
  if (prev >= SESSION_LIMIT) {
    return NextResponse.json({ error: "Session limit reached" }, { status: 429 });
  }
  sessionCounts.set(sessionId, prev + 1);

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (body.message && messages[messages.length - 1]?.content !== body.message) {
    messages.push({ role: "user", content: body.message });
  }

  const listings = allListings.filter((l) => agency.listingIds.includes(l.id));
  const { reply, toolArgs } = await runChat({
    agencyName: agency.agencyName,
    listings,
    messages,
  });

  let leadId = body.leadId ?? null;
  let leadUrgency: "hot" | "warm" | "cold" = "cold";
  const userText = lastUserText(messages, body.message ?? "");

  if (toolArgs) {
    const urgency = (toolArgs.urgency as "hot" | "warm" | "cold" | undefined) ?? classifyUrgency(userText);
    const patch = {
      agencySlug,
      name: (toolArgs.name as string | null | undefined) ?? undefined,
      phone: (toolArgs.phone as string | null | undefined) ?? undefined,
      budgetMin: typeof toolArgs.budgetMin === "number" ? toolArgs.budgetMin : undefined,
      budgetMax: typeof toolArgs.budgetMax === "number" ? toolArgs.budgetMax : undefined,
      area: (toolArgs.area as string | null | undefined) ?? undefined,
      buyOrRent: (toolArgs.buyOrRent as "buy" | "rent" | undefined) ?? undefined,
      timeline: (toolArgs.timeline as string | null | undefined) ?? undefined,
      financingStatus: (toolArgs.financingStatus as string | null | undefined) ?? undefined,
      urgency,
      wantsViewing: typeof toolArgs.wantsViewing === "boolean" ? toolArgs.wantsViewing : undefined,
      preferredViewingTime: (toolArgs.preferredViewingTime as string | null | undefined) ?? undefined,
    };
    const lead = await upsertLead(leadId, patch);
    leadId = lead.id;
    leadUrgency = lead.urgency;
    if (typeof leadId === "string") {
      await appendTranscript(leadId, "user", userText);
      await appendTranscript(leadId, "assistant", reply);
    }
    if (lead.wantsViewing && lead.urgency === "hot") {
      const fallback = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
      const startStr = lead.preferredViewingTime ?? fallback;
      const parsed = new Date(startStr);
      const startIso = Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
      const endIso = new Date(new Date(startIso).getTime() + 60 * 60 * 1000).toISOString();
      const first = (lead.name ?? "New lead").split(" ")[0];
      const area = lead.area;
      const matching = area
        ? allListings.find((l) => l.community.toLowerCase().includes(area.toLowerCase()))
        : undefined;
      const beds = matching?.bedrooms ?? 0;
      const areaTag = lead.area ? lead.area : "Dubai";
      const title = `Viewing — ${first} (${areaTag} ${beds}BR) · ${agency.agencyName}`;
      await createEvent({
        leadId: lead.id,
        agencySlug,
        title,
        start: startIso,
        end: endIso,
      });
    }
  } else {
    if (leadId) {
      await appendTranscript(leadId, "user", userText);
      await appendTranscript(leadId, "assistant", reply);
      const lead = await getLead(leadId);
      if (lead) leadUrgency = lead.urgency;
    }
  }

  const listingIds = parseListingIds(reply);

  return NextResponse.json({
    reply,
    leadId,
    leadUrgency,
    toolCalled: !!toolArgs,
    listingIds,
  });
}