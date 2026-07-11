// ponytail: file-backed store; swap to Neon @neondatabase/serverless post-pilot
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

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
}

interface Store {
  leads: Lead[];
  events: CalendarEvent[];
}

const STORE_PATH = path.join(process.cwd(), "data", ".store.json");

let mutex: Promise<unknown> = Promise.resolve();
function runExclusive<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutex.then(fn, fn);
  mutex = next.then(() => undefined, () => undefined);
  return next;
}

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Store;
    return { leads: parsed.leads ?? [], events: parsed.events ?? [] };
  } catch {
    return { leads: [], events: [] };
  }
}

async function writeStore(store: Store): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export async function initStore(): Promise<void> {
  await runExclusive(async () => {
    try {
      await fs.access(STORE_PATH);
    } catch {
      await writeStore({ leads: [], events: [] });
    }
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function upsertLead(id: string | null, patch: Partial<Lead>): Promise<Lead> {
  return runExclusive(async () => {
    const store = await readStore();
    let lead: Lead | undefined;
    if (id) lead = store.leads.find((l) => l.id === id);
    if (!lead) {
      lead = {
        id: crypto.randomUUID(),
        agencySlug: patch.agencySlug ?? "",
        name: null,
        phone: null,
        budgetMin: null,
        budgetMax: null,
        area: null,
        buyOrRent: null,
        timeline: null,
        financingStatus: null,
        urgency: "cold",
        wantsViewing: false,
        preferredViewingTime: null,
        aiSummary: null,
        suggestedFollowUp: null,
        transcript: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      store.leads.push(lead);
    }
    Object.assign(lead, patch, { updatedAt: nowIso() });
    await writeStore(store);
    return lead as Lead;
  });
}

export async function getLead(id: string): Promise<Lead | null> {
  const store = await readStore();
  return store.leads.find((l) => l.id === id) ?? null;
}

export type LeadList = Omit<Lead, "transcript">;

export async function listLeads(agency?: string): Promise<LeadList[]> {
  const store = await readStore();
  const leads = agency ? store.leads.filter((l) => l.agencySlug === agency) : store.leads;
  return leads.map(({ transcript: _transcript, ...rest }) => {
    void _transcript;
    return rest;
  });
}

export async function appendTranscript(
  id: string,
  role: "user" | "assistant",
  content: string,
): Promise<Lead | null> {
  return runExclusive(async () => {
    const store = await readStore();
    const lead = store.leads.find((l) => l.id === id);
    if (!lead) return null;
    lead.transcript.push({ role, content });
    lead.updatedAt = nowIso();
    await writeStore(store);
    return lead;
  });
}

export async function listEvents(agency?: string): Promise<CalendarEvent[]> {
  const store = await readStore();
  return agency ? store.events.filter((e) => e.agencySlug === agency) : store.events;
}

export async function createEvent(ev: Omit<CalendarEvent, "id" | "status"> & Partial<Pick<CalendarEvent, "status">>): Promise<CalendarEvent> {
  return runExclusive(async () => {
    const store = await readStore();
    const event: CalendarEvent = {
      id: crypto.randomUUID(),
      leadId: ev.leadId,
      agencySlug: ev.agencySlug,
      title: ev.title,
      start: ev.start,
      end: ev.end,
      status: ev.status ?? "proposed",
    };
    store.events.push(event);
    await writeStore(store);
    return event;
  });
}