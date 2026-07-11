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