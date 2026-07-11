import { NextResponse } from "next/server";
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

export async function POST(): Promise<Response> {
  const store = await cookies();
  const res = NextResponse.json({ ok: true });
  const sb = createServerClient(publicUrl(), anonKey(), {
    cookies: {
      getAll() {
        return store.getAll().map((c) => ({ name: c.name, value: c.value }));
      },
      setAll(list) {
        list.forEach((c) => {
          if (!c.value) {
            res.cookies.delete({ name: c.name, path: "/" });
          } else {
            res.cookies.set(c.name, c.value, { ...cookieOpts(), ...(c.options ?? {}) });
          }
        });
      },
    },
  });
  await sb.auth.signOut();
  return res;
}

export async function GET(): Promise<Response> {
  return POST();
}