import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Route protection (Supabase Auth).
 *
 * /admin — signed-in users whose profiles.role is Administrator or
 * Super Administrator only.
 * /dashboard/* — signed-in, non-suspended profiles; the portal server
 * and SQL additionally require an active invited membership for tenant data.
 *
 * Unauthenticated visits redirect to /login?next=<path>. A signed-in
 * user without the admin role is sent to /login?error=not-admin.
 * If Supabase is not configured at all, /admin and /dashboard still
 * redirect to /login (fail closed — never serve the console anonymously).
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  if (!isAdminRoute && !isDashboardRoute) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.redirect(loginUrl);

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(loginUrl);

  {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role,suspended")
      .eq("id", user.id)
      .single();
    const role = (profile?.role as string | null) ?? null;
    if (!profile || profile.suspended || (isAdminRoute && role !== "Administrator" && role !== "Super Administrator")) {
      loginUrl.searchParams.set("error", "not-admin");
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*"],
};
