import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicUrl, anonKey } from "@/lib/supabase-server";

export async function proxy(request: NextRequest): Promise<Response> {
  // Build an ephemeral Supabase client off all request cookies.
  // @supabase/ssr uses chunked cookie names like sb-<ref>-auth-token.0..N,
  // so forward every cookie rather than one hardcoded name.
  const sb = createServerClient(publicUrl(), anonKey(), {
    cookies: {
      getAll() {
        return request.cookies
          .getAll()
          .map((c) => ({ name: c.name, value: c.value }));
      },
      setAll() {
        // No-op: proxy is a redirect gateway, not a cookie writer.
      },
    },
  });
  const { data } = await sb.auth.getUser();
  if (!data.user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};