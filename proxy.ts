import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function proxy(request: NextRequest): Promise<Response> {
  const cookie = request.cookies.get(SESSION_COOKIE);
  const value = cookie?.value;
  const session = value ? await verifySession(value) : null;
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};