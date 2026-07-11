import { NextResponse } from "next/server";
import { serverSupabase, getSessionUser } from "@/lib/supabase-server";
import { getLead } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const sb = await serverSupabase();
  // RLS guarantees brokers only see their own agency's leads.
  const lead = await getLead(sb, id);
  if (!lead) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(lead);
}