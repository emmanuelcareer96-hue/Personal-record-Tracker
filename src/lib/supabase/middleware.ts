import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Database } from "@/types/database";

interface CookieToSet {
  name: string;
  value: string;
  options?: Record<string, unknown>;
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. Instantly bypass static assets and manifests (0ms latency)
  const isStatic =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/icon") ||
    pathname.startsWith("/apple-icon") ||
    pathname.startsWith("/manifest") ||
    pathname.startsWith("/robots.txt") ||
    pathname.startsWith("/sitemap.xml") ||
    pathname.startsWith("/llms.txt");

  if (isStatic) {
    return NextResponse.next();
  }

  // 2. Public marketing routes don't require remote auth checks
  const isPublicMarketingRoute =
    pathname === "/" ||
    pathname.startsWith("/pricing") ||
    pathname.startsWith("/terms") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/features") ||
    pathname === "/goals/locked" ||
    pathname.startsWith("/goals/share");

  const isAuthRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password");

  const isApiRoute = pathname.startsWith("/api");

  // Check if any Supabase session cookie is present
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some((c) =>
    c.name.includes("-auth-token") || c.name.startsWith("sb-")
  );

  // If user has NO session cookie and is trying to access protected routes,
  // redirect immediately to /login without doing a remote roundtrip!
  if (!hasAuthCookie && !isAuthRoute && !isApiRoute && !isPublicMarketingRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // If user has NO session cookie and is on a public marketing route, pass through instantly!
  if (!hasAuthCookie && isPublicMarketingRoute) {
    return NextResponse.next();
  }

  // If user has NO session cookie and is on an auth route, pass through instantly!
  if (!hasAuthCookie && isAuthRoute) {
    return NextResponse.next();
  }

  // 3. For users WITH auth cookies or API routes, initialize Supabase SSR client
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qsssaoeuojdxioghjmyx.supabase.co";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_SxZP0-RDuAWfz_0kFcy3WQ_wW1QERY9";

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options as any)
        );
      },
    },
  });

  let user: any = null;
  if (hasAuthCookie) {
    try {
      const authRes = await supabase.auth.getUser();
      user = authRes.data?.user || null;
    } catch {
      // Non-blocking on network failure
    }
  }

  // If verified user is on /login or /register, redirect to /today
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/today";
    return NextResponse.redirect(url);
  }

  // If unauthenticated with invalid/expired cookie on protected route, redirect to /login
  if (!user && !isAuthRoute && !isApiRoute && !isPublicMarketingRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
