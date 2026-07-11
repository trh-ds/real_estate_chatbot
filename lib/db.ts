// ponytail: db.ts is now a thin facade over Supabase Postgres.
// Snake_case columns in Postgres, camelCase interfaces here.
import type { SupabaseClient } from "@supabase/supabase-js";

export interface Lead {
  id: string;
  agencySlug: string;
  name: string | null;
  phone: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  area: string | null;
  buyOrRent: "buy" | "rent" | null;
  timeline: string | null;
  financingStatus: string | null;
  urgency: "cold" | "warm" | "hot";
  wantsViewing: boolean;
  preferredViewingTime: string | null;
  aiSummary: string | null;
  suggestedFollowUp: string | null;
  transcript: { role: "user" | "assistant"; content: string }[];
  status: "new" | "qualified" | "disqualified";
  disqualifyReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  leadId: string;
  agencySlug: string;
  title: string;
  start: string;
  end: string;
  status: "proposed" | "confirmed";
  urgency?: "cold" | "warm" | "hot"; // joined for calendar coloring
}

export type LeadList = Omit<Lead, "transcript">;

type LeadRow = {
  id: string;
  agency_slug: string;
  name: string | null;
  phone: string | null;
  budget_min: number | null;
  budget_max: number | null;
  area: string | null;
  buy_or_rent: "buy" | "rent" | null;
  timeline: string | null;
  financing_status: string | null;
  urgency: "cold" | "warm" | "hot";
  wants_viewing: boolean;
  preferred_viewing_time: string | null;
  ai_summary: string | null;
  suggested_follow_up: string | null;
  transcript: { role: "user" | "assistant"; content: string }[];
  status: "new" | "qualified" | "disqualified";
  disqualify_reason: string | null;
  created_at: string;
  updated_at: string;
};

type EventRow = {
  id: string;
  lead_id: string;
  agency_slug: string;
  title: string;
  starts_at: string;
  ends_at: string;
  status: "proposed" | "confirmed";
};

function rowToLead(r: LeadRow): Lead {
  return {
    id: r.id,
    agencySlug: r.agency_slug,
    name: r.name,
    phone: r.phone,
    budgetMin: r.budget_min,
    budgetMax: r.budget_max,
    area: r.area,
    buyOrRent: r.buy_or_rent,
    timeline: r.timeline,
    financingStatus: r.financing_status,
    urgency: r.urgency,
    wantsViewing: r.wants_viewing,
    preferredViewingTime: r.preferred_viewing_time,
    aiSummary: r.ai_summary,
    suggestedFollowUp: r.suggested_follow_up,
    transcript: Array.isArray(r.transcript) ? r.transcript : [],
    status: r.status,
    disqualifyReason: r.disqualify_reason,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function rowToEvent(r: EventRow, urgency?: "cold" | "warm" | "hot"): CalendarEvent {
  return {
    id: r.id,
    leadId: r.lead_id,
    agencySlug: r.agency_slug,
    title: r.title,
    start: r.starts_at,
    end: r.ends_at,
    status: r.status,
    urgency,
  };
}

// No-op kept for backwards-compat — Supabase needs no init.
export async function initStore(): Promise<void> {}

type LeadPatch = Partial<Omit<Lead, "id" | "createdAt" | "updatedAt">> & {
  agencySlug?: string;
};

function leadToRow(p: LeadPatch): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (p.agencySlug !== undefined) r.agency_slug = p.agencySlug;
  if (p.name !== undefined) r.name = p.name;
  if (p.phone !== undefined) r.phone = p.phone;
  if (p.budgetMin !== undefined) r.budget_min = p.budgetMin;
  if (p.budgetMax !== undefined) r.budget_max = p.budgetMax;
  if (p.area !== undefined) r.area = p.area;
  if (p.buyOrRent !== undefined) r.buy_or_rent = p.buyOrRent;
  if (p.timeline !== undefined) r.timeline = p.timeline;
  if (p.financingStatus !== undefined) r.financing_status = p.financingStatus;
  if (p.urgency !== undefined) r.urgency = p.urgency;
  if (p.wantsViewing !== undefined) r.wants_viewing = p.wantsViewing;
  if (p.preferredViewingTime !== undefined) r.preferred_viewing_time = p.preferredViewingTime;
  if (p.aiSummary !== undefined) r.ai_summary = p.aiSummary;
  if (p.suggestedFollowUp !== undefined) r.suggested_follow_up = p.suggestedFollowUp;
  if (p.transcript !== undefined) r.transcript = p.transcript;
  if (p.status !== undefined) r.status = p.status;
  if (p.disqualifyReason !== undefined) r.disqualify_reason = p.disqualifyReason;
  return r;
}

// Upsert a lead. `client` is the Supabase client (service or RLS-bound).
// If id is null a new row is inserted; otherwise the row is updated and returned.
export async function upsertLead(
  client: SupabaseClient,
  id: string | null,
  patch: LeadPatch,
): Promise<Lead | null> {
  const row = leadToRow(patch);
  if (id) {
    const { data, error } = await client
      .from("leads")
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (error) return null;
    return rowToLead(data as LeadRow);
  }
  // Insert — make sure required fields have sane defaults.
  const insertRow = {
    agency_slug: patch.agencySlug ?? "",
    urgency: (patch.urgency as string) ?? "cold",
    wants_viewing: patch.wantsViewing ?? false,
    status: (patch.status as string) ?? "new",
    transcript: patch.transcript ?? [],
    ...row,
  };
  const { data, error } = await client
    .from("leads")
    .insert(insertRow)
    .select("*")
    .single();
  if (error) return null;
  return rowToLead(data as LeadRow);
}

export async function getLead(
  client: SupabaseClient,
  id: string,
): Promise<Lead | null> {
  const { data, error } = await client
    .from("leads")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !data) return null;
  return rowToLead(data as LeadRow);
}

export async function listLeads(
  client: SupabaseClient,
  opts: { agency?: string; status?: "new" | "qualified" | "disqualified" | "all" } = {},
): Promise<LeadList[]> {
  let q = client
    .from("leads")
    .select("id,agency_slug,name,phone,budget_min,budget_max,area,buy_or_rent,timeline,financing_status,urgency,wants_viewing,preferred_viewing_time,ai_summary,suggested_follow_up,status,disqualify_reason,created_at,updated_at")
    .order("created_at", { ascending: false });
  if (opts.agency) q = q.eq("agency_slug", opts.agency);
  if (opts.status && opts.status !== "all") q = q.eq("status", opts.status);
  const { data, error } = await q;
  if (error || !data) return [];
  return (data as LeadRow[]).map((r) => {
    const l = rowToLead(r);
    const { transcript: _t, ...rest } = l;
    void _t;
    return rest;
  });
}

export async function appendTranscript(
  client: SupabaseClient,
  id: string,
  role: "user" | "assistant",
  content: string,
): Promise<Lead | null> {
  const lead = await getLead(client, id);
  if (!lead) return null;
  const next = [...lead.transcript, { role, content }];
  const { data, error } = await client
    .from("leads")
    .update({ transcript: next, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return null;
  return rowToLead(data as LeadRow);
}

export async function listEvents(
  client: SupabaseClient,
  agency?: string,
): Promise<CalendarEvent[]> {
  let q = client.from("calendar_events").select("*,lead:leads(urgency)");
  if (agency) q = q.eq("agency_slug", agency);
  const { data, error } = await q;
  if (error || !data) return [];
  return (data as (EventRow & { lead: { urgency: "cold" | "warm" | "hot" } | null })[]).map((r) =>
    rowToEvent(r, r.lead?.urgency),
  );
}

export async function createEvent(
  client: SupabaseClient,
  ev: Omit<CalendarEvent, "id" | "status" | "urgency"> & Partial<Pick<CalendarEvent, "status">>,
): Promise<CalendarEvent | null> {
  const { data, error } = await client
    .from("calendar_events")
    .insert({
      lead_id: ev.leadId,
      agency_slug: ev.agencySlug,
      title: ev.title,
      starts_at: ev.start,
      ends_at: ev.end,
      status: ev.status ?? "proposed",
    })
    .select("*")
    .single();
  if (error) return null;
  return rowToEvent(data as EventRow);
}