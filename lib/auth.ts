import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "nxtvision_session";

const SEVEN_DAYS_S = 7 * 24 * 60 * 60;

function getKey(): Uint8Array | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  user: string;
  exp?: number;
}

export async function signSession(payload: SessionPayload): Promise<string | null> {
  const key = getKey();
  if (!key) return null;
  return new SignJWT({ user: payload.user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SEVEN_DAYS_S}s`)
    .sign(key);
}

export async function verifySession(value: string): Promise<SessionPayload | null> {
  try {
    const key = getKey();
    if (!key) return null;
    const { payload } = await jwtVerify(value, key, { algorithms: ["HS256"] });
    if (typeof payload.user !== "string") return null;
    return { user: payload.user, exp: payload.exp };
  } catch {
    return null;
  }
}

export function cookieOptions(): { httpOnly: boolean; secure: boolean; sameSite: "lax"; path: string; maxAge: number } {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SEVEN_DAYS_S,
  };
}