"use client";

import { useEffect, useState } from "react";

import { ChevronDown, Copy, Check } from "lucide-react";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import HotLeadBadge from "@/components/dashboard/HotLeadBadge";

type Urgency = "cold" | "warm" | "hot";

interface TranscriptEntry {
  role: "user" | "assistant";
  content: string;
}

interface Lead {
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
  urgency: Urgency;
  wantsViewing: boolean;
  preferredViewingTime: string | null;
  aiSummary: string | null;
  suggestedFollowUp: string | null;
  transcript: TranscriptEntry[];
  status: "new" | "qualified" | "disqualified";
  disqualifyReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function ClientDetailModal({
  leadId,
  open,
  onClose,
}: {
  leadId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [view, setView] = useState<{
    phase: "idle" | "loading" | "ready" | "error";
    lead: Lead | null;
    error: string | null;
  }>({ phase: "idle", lead: null, error: null });
  const [showTranscript, setShowTranscript] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !leadId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView({ phase: "loading", lead: null, error: null });
    (async () => {
      try {
        const res = await fetch(`/api/leads/${leadId}`, {
          credentials: "include",
        });
        if (cancelled) return;
        if (res.status === 401) {
          setView({ phase: "error", lead: null, error: "Please sign in again." });
          return;
        }
        if (res.status === 404) {
          setView({ phase: "error", lead: null, error: "Lead not found." });
          return;
        }
        if (!res.ok) {
          setView({ phase: "error", lead: null, error: "Could not load lead." });
          return;
        }
        const data = (await res.json()) as Lead;
        setView({ phase: "ready", lead: data, error: null });
      } catch {
        if (!cancelled)
          setView({ phase: "error", lead: null, error: "Network error." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, leadId]);

  const { lead } = view;

  async function copyFollowUp() {
    if (!lead?.suggestedFollowUp) return;
    try {
      await navigator.clipboard.writeText(lead.suggestedFollowUp);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard may be blocked; ignore
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-[18px] border-[#e0e0e0] p-0">
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-display-md text-[#1d1d1f]">
                {lead?.name ?? "Lead detail"}
              </h2>
              {lead?.phone && (
                <p className="mt-1 text-body-apple text-[#6e6e73]">{lead.phone}</p>
              )}
            </div>
            {lead && (
              <div className="flex flex-col items-end gap-1.5">
                <HotLeadBadge urgency={lead.urgency} />
                <QualStatusBadge status={lead.status} reason={lead.disqualifyReason} />
              </div>
            )}
          </div>

          {view.phase === "loading" && (
            <p className="mt-8 text-body-apple text-[#6e6e73]">Loading…</p>
          )}
          {view.phase === "error" && view.error && (
            <p className="mt-8 text-body-apple text-red-600">{view.error}</p>
          )}

          {lead && view.phase === "ready" && (
            <div className="mt-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-[18px] border border-[#e0e0e0] bg-[#fafafc] p-4">
                <Field label="Budget">
                  {formatBudget(lead.budgetMin, lead.budgetMax)}
                </Field>
                <Field label="Area">{lead.area ?? "—"}</Field>
                <Field label="Buy / Rent">{lead.buyOrRent ?? "—"}</Field>
                <Field label="Timeline">{lead.timeline ?? "—"}</Field>
                <Field label="Financing">{lead.financingStatus ?? "—"}</Field>
                <Field label="Viewing">
                  {lead.wantsViewing
                    ? lead.preferredViewingTime ?? "Yes — flexible"
                    : "Not yet"}
                </Field>
              </div>

              {lead.aiSummary && (
                <div className="rounded-[18px] bg-[#f5f5f7] p-4">
                  <p className="mb-2 text-caption-apple font-semibold uppercase tracking-wide text-[#6e6e73]">
                    AI summary
                  </p>
                  <p className="text-body-apple leading-relaxed text-[#1d1d1f]">
                    {lead.aiSummary}
                  </p>
                </div>
              )}

              {lead.suggestedFollowUp && (
                <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-caption-apple font-semibold uppercase tracking-wide text-[#6e6e73]">
                      Suggested follow-up
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyFollowUp()}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-caption-apple font-medium text-[#0066cc] transition hover:bg-[#0066cc]/5 active:scale-95"
                    >
                      {copied ? (
                        <Check className="size-3" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-body-apple leading-relaxed text-[#1d1d1f]">
                    {lead.suggestedFollowUp}
                  </p>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setShowTranscript((s) => !s)}
                  className="inline-flex items-center gap-1 text-caption-apple font-semibold text-[#0066cc] transition hover:underline"
                >
                  <ChevronDown className="size-3" />
                  {showTranscript ? "Hide" : "Show"} transcript
                </button>
                {showTranscript && (
                  <div className="mt-3 max-h-48 space-y-2 overflow-y-auto rounded-[18px] bg-[#f5f5f7] p-4 text-caption-apple">
                    {lead.transcript.map((t, i) => (
                      <p key={i}>
                        <span className="font-semibold text-[#1d1d1f]">
                          {t.role === "user" ? "Lead" : "AI"}:
                        </span>{" "}
                        <span className="text-[#6e6e73]">{t.content}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-caption-apple uppercase tracking-wide text-[#6e6e73]">
        {label}
      </p>
      <p className="mt-0.5 text-body-apple font-semibold text-[#1d1d1f]">{children}</p>
    </div>
  );
}

function formatBudget(min: number | null, max: number | null): string {
  if (min == null && max == null) return "—";
  if (min != null && max != null)
    return `AED ${min.toLocaleString("en-AE")} – ${max.toLocaleString("en-AE")}`;
  const v = (min ?? max) as number;
  return `AED ${v.toLocaleString("en-AE")}${max == null ? "+" : ""}`;
}

function QualStatusBadge({
  status,
  reason,
}: {
  status: "new" | "qualified" | "disqualified";
  reason: string | null;
}) {
  if (status === "qualified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        ✓ Qualified
      </span>
    );
  }
  if (status === "disqualified") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"
        title={reason ?? "Disqualified"}
      >
        ✕ Bin{reason ? ` — ${reason}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-xs font-semibold text-[#1d1d1f]">
      New
    </span>
  );
}