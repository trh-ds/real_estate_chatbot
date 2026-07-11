import { NextRequest, NextResponse } from "next/server";
import { serverSupabase, getSessionUser } from "@/lib/supabase-server";
import { listEvents } from "@/lib/db";

export async function GET(req: NextRequest): Promise<Response> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sb = await serverSupabase();
  const agency = user.role === "broker" ? user.agencySlug ?? undefined : req.nextUrl.searchParams.get("agency") ?? undefined;
  const events = await listEvents(sb, agency);
  return NextResponse.json(events);
}