import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicUrl, anonKey } from "@/lib/supabase-server";

const SEVEN_DAYS = 7 * 24 * 60 * 60;

function cookieOpts() {
  return {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SEVEN_DAYS,
  };
}

export async function POST(req: NextRequest): Promise<Response> {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const email = body.email?.trim();
  const password = body.password;
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password required" }, { status: 400 });
  }

  const store = await cookies();
  const res = NextResponse.json({ ok: true });
  const sb = createServerClient(publicUrl(), anonKey(), {
    cookies: {
      getAll() {
        return store.getAll().map((c) => ({ name: c.name, value: c.value }));
      },
      setAll(list) {
        list.forEach((c) => {
          res.cookies.set(c.name, c.value, { ...cookieOpts(), ...(c.options ?? {}) });
        });
      },
    },
  });

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  // Fetch role + agency_slug from profiles so the client can route broker vs admin.
  const { data: userData } = await sb.auth.getUser();
  const userId = userData.user?.id;
  let role: "admin" | "broker" = "broker";
  let agencySlug: string | null = null;
  if (userId) {
    const { data: prof } = await sb
      .from("profiles")
      .select("role, agency_slug")
      .eq("user_id", userId)
      .single();
    if (prof) {
      role = prof.role as "admin" | "broker";
      agencySlug = prof.agency_slug ?? null;
    }
  }

  return NextResponse.json(
    { ok: true, role, agencySlug, email },
    { status: 200, headers: res.headers },
  );
}