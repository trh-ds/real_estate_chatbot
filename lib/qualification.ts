export type Urgency = "hot" | "warm" | "cold";

const HOT = [
  "today",
  "tonight",
  "asap",
  "as soon as possible",
  "right now",
  "immediately",
  "this week",
  "tomorrow",
  "ready to move",
  "ready to buy",
  "book",
  "book a viewing",
  "urgent",
  "schedule",
  "now",
];

const WARM = [
  "next week",
  "this month",
  "soon",
  "interested",
  "considering",
  "planning",
  "within a month",
  "couple of weeks",
  "few weeks",
];

export function classifyUrgency(text: string): Urgency {
  const t = text.toLowerCase();
  for (const k of HOT) if (t.includes(k)) return "hot";
  for (const k of WARM) if (t.includes(k)) return "warm";
  return "cold";
}

// ---------- Qualification gate ----------
// Deterministic floor + model flag overlay. Decides a lead's status.
// Returns the new status plus, when disqualified, a human-readable reason.
// Trust-boundary hard floor: budget thresholds reflect UAE market reality.
export type LeadStatus = "new" | "qualified" | "disqualified";

export interface QualifyInput {
  buyOrRent?: "buy" | "rent" | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  name?: string | null;
  phone?: string | null;
  area?: string | null;
  urgency?: Urgency;
  // model flags (optional, extra signal for non-budget cases):
  qualified?: boolean;
  disqualifyReason?: string | null;
}

export interface QualifyResult {
  status: LeadStatus;
  disqualifyReason: string | null;
}

// UAE market floors for a sane demo. Below these = disqualified.
const BUY_FLOOR_AED = 100_000;    // cheapest ready studios start ~350k
const RENT_YEARLY_FLOOR_AED = 30_000;

function rentFloor(budgetMax?: number | null): boolean {
  if (!budgetMax) return false;
  return budgetMax < RENT_YEARLY_FLOOR_AED;
}
function buyFloor(budgetMax?: number | null): boolean {
  if (!budgetMax) return false;
  return budgetMax < BUY_FLOOR_AED;
}

export function qualifyLead(input: QualifyInput): QualifyResult {
  // 1) Hard budget floor beats everything.
  if (input.buyOrRent === "buy" && buyFloor(input.budgetMax)) {
    return {
      status: "disqualified",
      disqualifyReason: "Budget below UAE market for purchase",
    };
  }
  if (input.buyOrRent === "rent" && rentFloor(input.budgetMax)) {
    return {
      status: "disqualified",
      disqualifyReason: "Budget below UAE market for rent",
    };
  }
  // 2) Model explicitly said "not a serious buyer" — bad-faith cases
  //    ("just looking", "for fun", joke currency) that have no budget signal.
  if (input.qualified === false) {
    return {
      status: "disqualified",
      disqualifyReason: input.disqualifyReason?.trim() || "Not a serious buyer",
    };
  }
  // 3) Qualified = enough info to act on, plus intent.
  const hasContact = Boolean(input.name && input.phone);
  const hasBudget = input.budgetMin != null || input.budgetMax != null;
  const hasIntent = input.area != null || input.buyOrRent != null;
  const hot = input.urgency === "hot";
  if ((hot && input.phone) || (hasContact && hasBudget && hasIntent)) {
    return { status: "qualified", disqualifyReason: null };
  }
  // 4) Otherwise still warming up.
  return { status: "new", disqualifyReason: null };
}