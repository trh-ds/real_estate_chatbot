import { NextResponse } from "next/server";
import { signSession, cookieOptions, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request): Promise<Response> {
  const expectedUser = process.env.DASHBOARD_USERNAME;
  const expectedPass = process.env.DASHBOARD_PASSWORD;
  if (!expectedUser || !expectedPass) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const username = body.username ?? "";
  const password = body.password ?? "";
  if (username !== expectedUser || password !== expectedPass) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  const token = await signSession({ user: username });
  if (!token) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }
  const opts = cookieOptions();
  const cookie = `${SESSION_COOKIE}=${token}; HttpOnly; Path=${opts.path}; Max-Age=${opts.maxAge}; SameSite=${opts.sameSite}${opts.secure ? "; Secure" : ""}`;
  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    },
  );
}