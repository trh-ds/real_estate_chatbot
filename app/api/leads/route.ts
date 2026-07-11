import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { listLeads, initStore } from "@/lib/db";

export async function GET(req: NextRequest): Promise<Response> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get("nxtvision_session");
  const session = cookie?.value ? await verifySession(cookie.value) : null;
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await initStore();
  const agency = req.nextUrl.searchParams.get("agency") ?? undefined;
  const leads = await listLeads(agency);
  return NextResponse.json(leads);
}

export async function POST(): Promise<Response> {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}

export async function PUT(): Promise<Response> {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}