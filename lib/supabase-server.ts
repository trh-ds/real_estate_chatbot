import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SEVEN_DAYS = 7 * 24 * 60 * 60;

function envOrThrow(label: string): string {
  const v = process.env[label];
  if (!v) throw new Error(`Missing env var ${label}`);
  return v;
}

export function publicUrl(): string {
  return envOrThrow("NEXT_PUBLIC_SUPABASE_URL");
}
export function anonKey(): string {
  return envOrThrow("NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

function cookieOpts() {
  return {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SEVEN_DAYS,
  };
}

// Browser-shaped client bound to the user's auth cookies (RLS-enforced).
export async function serverSupabase(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(publicUrl(), anonKey(), {
    cookies: {
      getAll() {
        return store.getAll().map((c) => ({ name: c.name, value: c.value }));
      },
      setAll(list) {
        list.forEach((c) => store.set(c.name, c.value, { ...cookieOpts(), ...(c.options ?? {}) }));
      },
    },
  });
}

// service_role client — bypasses RLS. SERVER-SIDE ONLY, never import in client code.
// ponytail: service_role gives keys-to-the-kingdom; acceptable because we only
// use it inside /api/chat (unauthenticated public endpoint writing qualified leads).
let _serviceClient: SupabaseClient | null = null;
export function serviceSupabase(): SupabaseClient {
  if (_serviceClient) return _serviceClient;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  _serviceClient = createClient(publicUrl(), key, { auth: { persistSession: false } });
  return _serviceClient;
}

export interface SessionUser {
  id: string;
  email: string;
  role: "admin" | "broker";
  agencySlug: string | null;
}

// Returns the logged-in user with their RBAC profile, or null.
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const sb = await serverSupabase();
    const { data, error } = await sb.auth.getUser();
    const user = data?.user;
    if (error || !user) return null;
    const { data: prof } = await sb
      .from("profiles")
      .select("role, agency_slug, email")
      .eq("user_id", user.id)
      .single();
    if (!prof) return null;
    return {
      id: user.id,
      email: prof.email ?? user.email ?? "",
      role: prof.role as "admin" | "broker",
      agencySlug: prof.agency_slug ?? null,
    };
  } catch {
    return null;
  }
}