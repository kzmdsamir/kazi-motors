import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Server Supabase client (reads the auth session from cookies).
 * Returns null when the env vars are absent. Used by server components
 * (admin/dashboard guards) and the middleware.
 */
export async function createClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — cookies are read-only there;
          // the middleware refreshes the session instead.
        }
      },
    },
  });
}

/** The caller's profile role (from public.profiles), or null. */
export async function getCurrentRole(
  supabase: SupabaseClient,
): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("role,suspended")
    .eq("id", user.id)
    .single();
  return data?.suspended ? null : (data?.role as string | null) ?? null;
}

export const ADMIN_ROLES = ["Administrator", "Super Administrator"] as const;

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "Administrator" || role === "Super Administrator";
}
