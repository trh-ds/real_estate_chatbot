"use client";

import { useEffect, useState } from "react";

import HotLeadBadge from "@/components/dashboard/HotLeadBadge";

interface Lead {
  id: string;
  agencySlug: string;
  name: string | null;
  phone: string | null;
  urgency: "cold" | "warm" | "hot";
  createdAt: string;
}

function isThisWeek(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  return d >= start;
}

export default function StatsBar({ defaultAgency }: { defaultAgency?: string }) {
  const [stats, setStats] = useState({
    conversations: 0,
    leads: 0,
    hotThisWeek: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = defaultAgency
          ? `/api/leads?agency=${encodeURIComponent(defaultAgency)}`
          : "/api/leads";
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as Lead[];
        if (cancelled) return;
        setStats({
          conversations: data.length,
          leads: data.length,
          hotThisWeek: data.filter(
            (l) => l.urgency === "hot" && isThisWeek(l.createdAt)
          ).length,
        });
      } catch {
        // ignore — dashboard still renders
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [defaultAgency]);

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Card label="Conversations" value={stats.conversations} loading={loading} />
      <Card label="Leads captured" value={stats.leads} loading={loading} />
      <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Hot leads this week
        </p>
        <div className="mt-2 flex items-center gap-2">
          {loading ? (
            <span className="text-sm text-muted-foreground">…</span>
          ) : stats.hotThisWeek > 0 ? (
            <HotLeadBadge urgency="hot" />
          ) : (
            <span className="text-sm text-muted-foreground">None yet</span>
          )}
        </div>
      </div>
    </section>
  );
}

function Card({
  label,
  value,
  loading,
}: {
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-foreground">
        {loading ? "…" : value}
      </p>
    </div>
  );
}