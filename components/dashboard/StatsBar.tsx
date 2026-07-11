"use client";

import { useEffect, useState } from "react";

import HotLeadBadge from "@/components/dashboard/HotLeadBadge";

interface Lead {
  id: string;
  agencySlug: string;
  name: string | null;
  phone: string | null;
  urgency: "cold" | "warm" | "hot";
  status: "new" | "qualified" | "disqualified";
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
    qualified: 0,
    disqualified: 0,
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
          qualified: data.filter((l) => l.status === "qualified").length,
          disqualified: data.filter((l) => l.status === "disqualified").length,
          hotThisWeek: data.filter(
            (l) => l.status === "qualified" && l.urgency === "hot" && isThisWeek(l.createdAt),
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
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card label="Conversations" value={stats.conversations} loading={loading} />
      <Card label="Qualified" value={stats.qualified} loading={loading} />
      <Card label="Hot this week" value={stats.hotThisWeek} loading={loading} icon={<HotLeadBadge urgency="hot" />} />
      <Card label="Disqualified" value={stats.disqualified} loading={loading} />
    </section>
  );
}

function Card({
  label,
  value,
  loading,
  icon,
}: {
  label: string;
  value: number;
  loading: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex items-center gap-2">
        {icon ? (
          <span className="text-lg font-semibold text-foreground">
            {loading ? "…" : value}
          </span>
        ) : (
          <span className="text-2xl font-semibold text-foreground">
            {loading ? "…" : value}
          </span>
        )}
        {icon}
      </div>
    </div>
  );
}