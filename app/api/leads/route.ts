import { NextRequest, NextResponse } from "next/server";
import { serverSupabase, getSessionUser } from "@/lib/supabase-server";
import { listLeads } from "@/lib/db";

export async function GET(req: NextRequest): Promise<Response> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sb = await serverSupabase();
  // Brokers are auto-scoped to their agency by RLS; admins pass an explicit
  // ?agency= to filter, or omit it to see everything.
  const agency = user.role === "broker" ? user.agencySlug ?? undefined : req.nextUrl.searchParams.get("agency") ?? undefined;
  const statusParam = req.nextUrl.searchParams.get("status");
  const status =
    statusParam === "qualified" || statusParam === "new" || statusParam === "disqualified" || statusParam === "all"
      ? (statusParam as "qualified" | "new" | "disqualified" | "all")
      : "all";
  // Dashboard hides disqualified leads by default; "all" still includes them.
  const effectiveStatus = status === "all" ? "all" : status;
  const leads = await listLeads(sb, { agency, status: effectiveStatus });
  return NextResponse.json(leads);
}

export async function POST(): Promise<Response> {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}