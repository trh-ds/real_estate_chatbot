import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { listEvents, listLeads, initStore, type CalendarEvent } from "@/lib/db";

type EventWithUrgency = CalendarEvent & { urgency: "cold" | "warm" | "hot" };

export async function GET(req: NextRequest): Promise<Response> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get("nxtvision_session");
  const session = cookie?.value ? await verifySession(cookie.value) : null;
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await initStore();
  const agency = req.nextUrl.searchParams.get("agency") ?? undefined;
  const [events, leads] = await Promise.all([listEvents(agency), listLeads(agency)]);
  const urgencyByLead = new Map(leads.map((l) => [l.id, l.urgency]));
  const enriched: EventWithUrgency[] = events.map((e) => ({
    ...e,
    urgency: urgencyByLead.get(e.leadId) ?? "cold",
  }));
  return NextResponse.json(enriched);
}