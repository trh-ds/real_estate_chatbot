"use client";

import { useEffect, useState } from "react";

import { ChevronDown, Copy, Check } from "lucide-react";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
    // ponytail: synchronous reset before fetch; one render, acceptable for a modal open.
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
      <DialogContent className="max-w-lg">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {lead?.name ?? "Lead detail"}
              </h2>
              {lead?.phone && (
                <p className="text-sm text-muted-foreground">{lead.phone}</p>
              )}
            </div>
            {lead && (
              <div className="flex flex-col items-end gap-1">
                <HotLeadBadge urgency={lead.urgency} />
                <QualStatusBadge status={lead.status} reason={lead.disqualifyReason} />
              </div>
            )}
          </div>

          {view.phase === "loading" && (
            <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
          )}
          {view.phase === "error" && view.error && (
            <p className="mt-6 text-sm text-destructive">{view.error}</p>
          )}

          {lead && view.phase === "ready" && (
            <div className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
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
                <div className="rounded-lg bg-muted/60 p-3">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    AI summary
                  </p>
                  <p className="leading-relaxed text-foreground">
                    {lead.aiSummary}
                  </p>
                </div>
              )}

              {lead.suggestedFollowUp && (
                <div className="rounded-lg border border-border bg-white p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Suggested follow-up
                    </p>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => void copyFollowUp()}
                    >
                      {copied ? (
                        <Check className="size-3" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <p className="leading-relaxed text-foreground">
                    {lead.suggestedFollowUp}
                  </p>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setShowTranscript((s) => !s)}
                  className="flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
                >
                  <ChevronDown className="size-3" />
                  {showTranscript ? "Hide" : "Show"} transcript
                </button>
                {showTranscript && (
                  <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto rounded-lg bg-muted/40 p-2 text-xs">
                    {lead.transcript.map((t, i) => (
                      <p key={i}>
                        <span className="font-medium text-foreground">
                          {t.role === "user" ? "Lead" : "AI"}:
                        </span>{" "}
                        <span className="text-muted-foreground">{t.content}</span>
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
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="font-medium text-foreground">{children}</p>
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
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
        ✓ Qualified
      </span>
    );
  }
  if (status === "disqualified") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700"
        title={reason ?? "Disqualified"}
      >
        ✕ Bin{reason ? ` — ${reason}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
      New
    </span>
  );
}