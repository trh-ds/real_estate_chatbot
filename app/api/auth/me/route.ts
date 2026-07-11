import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/supabase-server";

export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(user);
}