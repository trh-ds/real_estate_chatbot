import Groq from "groq-sdk";

export interface Listing {
  id: string;
  community: string;
  building_name: string;
  developer: string;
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
  description: string;
  agent_note: string | null;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ToolArgs = Record<string, unknown> | null;

const FAQ_SNIPPETS = [
  "FAQ: Areas we cover include Dubai Marina, Downtown Dubai, Dubai Hills Estate, Business Bay, JLT, and JVC.",
  "FAQ: To buy, we connect you with a mortgage advisor; to rent, you'll need one month deposit + 5% security deposit. A human agent will walk you through it.",
  "FAQ: Exact prices, commission, and payment plans are confirmed by a human agent — the AI never negotiates.",
];

export const CAPTURE_TOOL = {
  type: "function" as const,
  function: {
    name: "capture_lead_info",
    description: "Save or update qualification info learned about this lead so far.",
    parameters: {
      type: "object" as const,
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
        preferredViewingTime: { type: "string" },
      },
    },
  },
};

export function hasGroq(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

function getClient(): Groq | null {
  if (!hasGroq()) return null;
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

export function listingsToContext(listings: Listing[]): string {
  const lines = listings.map((l) => {
    const parts = [
      `${l.id}: ${l.bedrooms}BR ${l.property_type} in ${l.building_name}, ${l.community}`,
      `${l.listing_type === "rent" ? "Rent" : "Sale"} AED ${l.price_aed.toLocaleString()}${l.price_period ? ` /${l.price_period}` : ""}`,
      `${l.size_sqft} sqft, ${l.bathrooms} bath, ${l.status}`,
    ];
    if (l.amenities.length) parts.push(`Amenities: ${l.amenities.join(", ")}`);
    if (l.agent_note) parts.push(`Note: ${l.agent_note}`);
    return parts.join(" | ");
  });
  return [...lines, ...FAQ_SNIPPETS].join("\n");
}

export function buildSystemPrompt(agencyName: string, listings: Listing[]): string {
  return `You are an AI leasing/sales assistant for ${agencyName} in Dubai, UAE.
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
${listingsToContext(listings)}`;
}

export async function runChat(args: {
  agencyName: string;
  listings: Listing[];
  messages: ChatMessage[];
}): Promise<{ reply: string; toolArgs: ToolArgs }> {
  if (!hasGroq()) {
    return {
      reply: "Demo mode: add a Groq API key to enable live replies.",
      toolArgs: null,
    };
  }
  try {
    const client = getClient()!;
    const system = buildSystemPrompt(args.agencyName, args.listings);
    const completion = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      max_tokens: 400,
      tool_choice: "auto",
      tools: [CAPTURE_TOOL],
      messages: [
        { role: "system", content: system },
        ...args.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    });
    const choice = completion.choices[0];
    const message = choice?.message;
    let toolArgs: ToolArgs = null;
    const toolCalls = message?.tool_calls;
    if (toolCalls && toolCalls.length > 0) {
      for (const tc of toolCalls) {
        if (tc.function.name === "capture_lead_info") {
          try {
            toolArgs = JSON.parse(tc.function.arguments) as Record<string, unknown>;
          } catch {
            toolArgs = null;
          }
          break;
        }
      }
    }
    const content = message?.content;
    let reply: string;
    if (content && content.trim().length > 0) {
      reply = content.trim();
    } else if (toolArgs) {
      reply = "Noted — I'll have a human agent follow up. Anything else I can help with?";
    } else {
      reply = "Sorry, I didn't catch that. Could you rephrase?";
    }
    return { reply, toolArgs };
  } catch {
    return {
      reply: "Sorry, I'm having trouble responding right now. A human agent will follow up shortly.",
      toolArgs: null,
    };
  }
}