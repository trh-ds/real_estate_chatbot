"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Phone, Clock, XCircle, Eye } from "lucide-react";

import HotLeadBadge from "@/components/dashboard/HotLeadBadge";
import ClientDetailModal from "@/components/dashboard/ClientDetailModal";
import { browserSupabase } from "@/lib/supabase-client";
import type { LeadList } from "@/lib/db";

type Filter = "qualified" | "new" | "bin" | "all";

type LeadRow = LeadList;
interface IncomingLead extends LeadList {
  status: "new" | "qualified" | "disqualified";
}

function aed(n: number | null | undefined): string {
  if (n == null) return "—";
  return `AED ${n.toLocaleString()}`;
}

function budgetRange(min: number | null, max: number | null): string {
  if (min == null && max == null) return "—";
  if (min != null && max != null) return `${aed(min)} – ${aed(max)}`;
  return aed(min ?? max);
}

const URGENCY_RANK: Record<string, number> = { hot: 0, warm: 1, cold: 2 };

export default function LeadsTable({
  defaultAgency,
}: {
  defaultAgency?: string;
}) {
  const [allLeads, setAllLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const sb = browserSupabase();

    async function load() {
      try {
        const url = defaultAgency
          ? `/api/leads?agency=${encodeURIComponent(defaultAgency)}`
          : "/api/leads";
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as IncomingLead[];
        if (!cancelled) setAllLeads(data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();

    const mapRow = (r: Record<string, unknown>): IncomingLead => ({
      id: r.id as string,
      agencySlug: r.agency_slug as string,
      name: (r.name as string) ?? null,
      phone: (r.phone as string) ?? null,
      budgetMin: (r.budget_min as number) ?? null,
      budgetMax: (r.budget_max as number) ?? null,
      area: (r.area as string) ?? null,
      buyOrRent: (r.buy_or_rent as "buy" | "rent") ?? null,
      timeline: (r.timeline as string) ?? null,
      financingStatus: (r.financing_status as string) ?? null,
      urgency: r.urgency as "cold" | "warm" | "hot",
      wantsViewing: r.wants_viewing as boolean,
      preferredViewingTime: (r.preferred_viewing_time as string) ?? null,
      aiSummary: (r.ai_summary as string) ?? null,
      suggestedFollowUp: (r.suggested_follow_up as string) ?? null,
      status: r.status as "new" | "qualified" | "disqualified",
      disqualifyReason: (r.disqualify_reason as string) ?? null,
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    });

    const channel = sb
      .channel("leads-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "leads" },
        (payload) => {
          if (cancelled) return;
          const lead = mapRow(payload.new as Record<string, unknown>);
          if (defaultAgency && lead.agencySlug !== defaultAgency) return;
          setAllLeads((prev) =>
            prev.some((l) => l.id === lead.id) ? prev : [lead, ...prev],
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "leads" },
        (payload) => {
          if (cancelled) return;
          const lead = mapRow(payload.new as Record<string, unknown>);
          if (defaultAgency && lead.agencySlug !== defaultAgency) return;
          setAllLeads((prev) =>
            prev.map((l) => (l.id === lead.id ? { ...l, ...lead } : l)),
          );
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      sb.removeChannel(channel);
    };
  }, [defaultAgency]);

  const counts = useMemo(
    () => ({
      qualified: allLeads.filter((l) => l.status === "qualified").length,
      newCount: allLeads.filter((l) => l.status === "new").length,
      bin: allLeads.filter((l) => l.status === "disqualified").length,
      all: allLeads.length,
    }),
    [allLeads],
  );

  const visible = useMemo(() => {
    const f =
      filter === "all"
        ? allLeads.filter((l) => l.status !== "disqualified")
        : filter === "bin"
          ? allLeads.filter((l) => l.status === "disqualified")
          : allLeads.filter((l) => l.status === filter);
    return [...f].sort((a, b) => {
      const u = (URGENCY_RANK[a.urgency] ?? 9) - (URGENCY_RANK[b.urgency] ?? 9);
      if (u !== 0) return u;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [allLeads, filter]);

  function openLead(id: string) {
    setSelectedLeadId(id);
    setModalOpen(true);
  }

  const rowBorderColor = (urgency: string) => {
    if (urgency === "hot") return "border-l-4 border-l-red-500";
    if (urgency === "warm") return "border-l-4 border-l-amber-500";
    return "border-l-4 border-l-transparent";
  };

  const chip = (key: Filter, label: string, count: number) => (
    <button
      type="button"
      onClick={() => setFilter(key)}
      className={`rounded-full border px-4 py-1.5 text-caption-apple font-medium transition ${
        filter === key
          ? "border-[#0066cc] bg-[#0066cc] text-white"
          : "border-[#e0e0e0] bg-white text-[#6e6e73] hover:border-[#0066cc]/40"
      }`}
    >
      {label} <span className="ml-1 opacity-70">({count})</span>
    </button>
  );

  return (
    <section className="rounded-[18px] border border-[#e0e0e0] bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-body-strong text-[#1d1d1f]">Lead inbox</h3>
        <div className="flex flex-wrap items-center gap-2">
          {chip("all", "Active", counts.all - counts.bin)}
          {chip("qualified", "Qualified", counts.qualified)}
          {chip("new", "New", counts.newCount)}
          {chip("bin", "Bin", counts.bin)}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-[#e0e0e0] text-left text-caption-apple uppercase tracking-wide text-[#6e6e73]">
            <tr>
              <th className="py-3 pr-3 font-medium">Name</th>
              <th className="py-3 pr-3 font-medium">Agency</th>
              <th className="py-3 pr-3 font-medium">Area</th>
              <th className="py-3 pr-3 font-medium">Buy/Rent</th>
              <th className="py-3 pr-3 font-medium">Budget</th>
              <th className="py-3 pr-3 font-medium">Urgency</th>
              <th className="py-3 pr-3 font-medium">Status</th>
              <th className="py-3 pr-3 font-medium">Captured</th>
              <th className="py-3 pl-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={9} className="py-10 text-center text-body-apple text-[#6e6e73]">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && visible.length === 0 && (
              <tr>
                <td colSpan={9} className="py-10 text-center text-body-apple text-[#6e6e73]">
                  No leads in this view yet.
                </td>
              </tr>
            )}
            {visible.map((l) => {
              const isBin = l.status === "disqualified";
              return (
                <tr
                  key={l.id}
                  onClick={() => openLead(l.id)}
                  className={`cursor-pointer border-b border-[#f0f0f0] transition hover:bg-[#f5f5f7]/60 ${rowBorderColor(
                    l.urgency,
                  )} ${isBin ? "opacity-60" : ""}`}
                >
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[#1d1d1f]">
                      {l.name ?? "Unnamed"}{" "}
                      {l.phone && <Phone className="ml-1 inline size-3 text-[#6e6e73]" />}
                    </div>
                  </td>
                  <td className="py-3 pr-3 text-body-apple text-[#6e6e73]">{l.agencySlug}</td>
                  <td className="py-3 pr-3 text-[#1d1d1f]">{l.area ?? "—"}</td>
                  <td className="py-3 pr-3 text-[#1d1d1f]">{l.buyOrRent ?? "—"}</td>
                  <td className="py-3 pr-3 text-[#1d1d1f]">{budgetRange(l.budgetMin, l.budgetMax)}</td>
                  <td className="py-3 pr-3">
                    <HotLeadBadge urgency={l.urgency} />
                  </td>
                  <td className="py-3 pr-3">
                    <StatusChip status={l.status} reason={l.disqualifyReason} />
                  </td>
                  <td className="py-3 pr-3 text-body-apple text-[#6e6e73]">
                    <span className="whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleDateString()}{" "}
                      <Clock className="ml-1 inline size-3" />
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <Eye className="size-4 text-[#6e6e73]" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ClientDetailModal
        leadId={selectedLeadId}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </section>
  );
}

function StatusChip({
  status,
  reason,
}: {
  status: "new" | "qualified" | "disqualified";
  reason: string | null;
}) {
  if (status === "qualified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="size-3" /> Qualified
      </span>
    );
  }
  if (status === "disqualified") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"
        title={reason ?? "Disqualified"}
      >
        <XCircle className="size-3" /> Bin
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-xs font-semibold text-[#1d1d1f]">
      New
    </span>
  );
}