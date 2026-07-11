"use client";

import { Send } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ChatBubble, { type ChatRole } from "@/components/chat/ChatBubble";
import ListingCard from "@/components/chat/ListingCard";
import TypingIndicator from "@/components/chat/TypingIndicator";

interface AgencyConfig {
  slug: string;
  agencyName: string;
  greetingHook?: string;
  listingIds: string[];
}

interface Listing {
  id: string;
  community: string;
  building_name: string;
  bedrooms: number;
  bathrooms: number;
  size_sqft: number;
  listing_type: "sale" | "rent";
  price_aed: number;
  price_period: "yearly" | "monthly" | null;
  status: "ready" | "off-plan";
}

type Urgency = "cold" | "warm" | "hot";

interface Message {
  role: ChatRole;
  content: string;
  time: string;
  listingIds?: string[];
}

interface ChatResponse {
  reply: string;
  leadId: string | null;
  leadUrgency?: Urgency;
  toolCalled?: boolean;
  listingIds?: string[];
}

const SID_KEY = "nxtvision_sid";
const MSG_LIMIT = 20;

function nowTime() {
  return new Date().toLocaleTimeString("en-AE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getOrCreateSid() {
  if (typeof window === "undefined") return "";
  let sid = sessionStorage.getItem(SID_KEY);
  if (!sid) {
    sid =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SID_KEY, sid);
  }
  return sid;
}

export default function ChatWidget({
  agency,
  listings,
}: {
  agency: AgencyConfig;
  listings: Listing[];
}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        agency.greetingHook ??
        `Hi! I'm the ${agency.agencyName} AI agent. How can I help you find a place in Dubai today?`,
      time: nowTime(),
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>("");
  const [userCount, setUserCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sidRef = useRef<string>("");

  useEffect(() => {
    sidRef.current = getOrCreateSid();
    setSessionId(sidRef.current);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const listingMap = useMemo(() => {
    const m = new Map<string, Listing>();
    listings.forEach((l) => m.set(l.id, l));
    return m;
  }, [listings]);

  const disabled = userCount >= MSG_LIMIT;

  const send = useCallback(async () => {
    if (disabled || typing) return;
    const text = input.trim();
    if (!text || !sessionId) return;

    const userMsg: Message = { role: "user", content: text, time: nowTime() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setUserCount((c) => c + 1);
    setTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencySlug: agency.slug,
          sessionId,
          leadId,
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          message: text,
        }),
      });

      let data: ChatResponse = {
        reply: "",
        leadId: null,
        leadUrgency: undefined,
        listingIds: [],
      };
      if (res.ok) {
        data = (await res.json()) as ChatResponse;
      } else if (res.status === 429) {
        setError("Session limit reached");
        data = {
          reply:
            "Demo session limit reached. A human follow-up is coming — thanks for trying!",
          leadId: null,
          listingIds: [],
        };
        setUserCount(MSG_LIMIT);
      } else {
        data = {
          reply: "Sorry, I couldn't reach the server just now. Please try again.",
          leadId: null,
          listingIds: [],
        };
      }

      if (data.leadId) setLeadId(data.leadId);
      const aiMsg: Message = {
        role: "assistant",
        content: data.reply,
        time: nowTime(),
        listingIds: data.listingIds ?? [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Network hiccup — I couldn't send your message. Please try again in a moment.",
          time: nowTime(),
        },
      ]);
    } finally {
      setTyping(false);
    }
  }, [agency.slug, disabled, input, leadId, messages, sessionId, typing]);

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-[18px] border border-[#e0e0e0] bg-white product-shadow">
      <header className="flex items-center gap-3 bg-[#1d1d1f] px-4 py-3 text-white">
        <div className="flex size-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold">
          {agency.agencyName.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{agency.agencyName}</p>
          <p className="flex items-center gap-1.5 text-xs text-white/80">
            <span className="size-1.5 animate-pulse rounded-full bg-[#25D366]" />
            AI Agent · Online
          </p>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="h-[440px] space-y-2.5 overflow-y-auto bg-[#f5f5f7] px-2 py-3"
      >
        {messages.map((m, i) => (
          <div key={i} className="space-y-2.5">
            <ChatBubble role={m.role} content={m.content} time={m.time} />
            {m.listingIds && m.listingIds.length > 0 && (
              <div className="ml-1 max-w-[85%] space-y-2">
                {m.listingIds
                  .map((id) => listingMap.get(id))
                  .filter((l): l is Listing => Boolean(l))
                  .map((l) => (
                    <ListingCard key={l.id} listing={l} />
                  ))}
              </div>
            )}
          </div>
        ))}
        {typing && <TypingIndicator />}
        {error && (
          <p className="text-center text-xs text-amber-700">{error}</p>
        )}
      </div>

      <div className="border-t border-[#e0e0e0] bg-white px-3 py-3">
        {disabled ? (
          <div className="flex items-center justify-center rounded-full bg-[#f5f5f7] px-3 py-2.5 text-sm text-[#6e6e73]">
            Demo session limit reached. A human follow-up is coming.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              aria-label="Message"
              className="h-11 flex-1 rounded-full border border-[#e0e0e0] bg-white px-4 text-[17px] text-[#1d1d1f] outline-none transition focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/20"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0066cc] text-white transition hover:bg-[#0071e3] active:scale-95 disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}