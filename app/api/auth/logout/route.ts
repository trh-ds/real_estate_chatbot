import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export async function POST(): Promise<Response> {
  const cookie = `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=lax`;
  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    },
  );
}

export async function GET(): Promise<Response> {
  const cookie = `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=lax`;
  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    },
  );
}