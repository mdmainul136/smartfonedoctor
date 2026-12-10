import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE_NAME = "sfd_admin_session";

interface RedirectRule {
  sourceUrl: string;
  targetUrl: string;
  statusCode: number;
}

const REDIRECT_CACHE_TTL_MS = 5_000;
let cachedRules: Map<string, RedirectRule> | null = null;
let cachedAt = 0;

function normalizePath(p: string): string {
  const trimmed = (p || "").trim();
  if (!trimmed) return "/";
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "").toLowerCase() : "/";
}

async function getActiveRedirectMap(request: NextRequest): Promise<Map<string, RedirectRule>> {
  const now = Date.now();
  if (cachedRules && now - cachedAt < REDIRECT_CACHE_TTL_MS) {
    return cachedRules;
  }

  const port = process.env.PORT || "3000";
  const internalUrl = `http://127.0.0.1:${port}/api/redirects`;
  const fallbackUrl = new URL("/api/redirects", request.nextUrl.origin).toString();

  for (const url of [internalUrl, fallbackUrl]) {
    try {
      const res = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(1200),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { rules?: RedirectRule[] };
      const map = new Map<string, RedirectRule>();
      for (const r of data.rules ?? []) {
        if (!r.sourceUrl || !r.targetUrl) continue;
        map.set(normalizePath(r.sourceUrl), r);
      }
      cachedRules = map;
      cachedAt = now;
      return map;
    } catch {
      // Try fallback origin or return stale/empty map without blocking requests
    }
  }

  return cachedRules ?? new Map();
}

function getCanonicalOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";

  if (forwardedHost && !forwardedHost.includes("localhost") && !forwardedHost.includes("127.0.0.1")) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  if (process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  if (process.env.NODE_ENV === "production") {
    return "https://smartfonedoctor.com";
  }
  return new URL(request.url).origin;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawPath = new URL(request.url).pathname;

  // Normalize accidental double/multiple slashes (e.g. //locations/... -> /locations/...)
  // Prevents browser History.replaceState SecurityError on protocol-relative "//" paths.
  if (rawPath.includes("//") || pathname.includes("//")) {
    const cleanPath = (rawPath.includes("//") ? rawPath : pathname).replace(/\/{2,}/g, "/");
    const targetPath = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
    return NextResponse.redirect(new URL(`${targetPath}${search}`, getCanonicalOrigin(request)), 308);
  }

  // Return 410 Gone for legacy WordPress endpoints so search engines drop them immediately
  const lowerPath = pathname.toLowerCase();
  if (
    lowerPath === "/wp-json" ||
    lowerPath.startsWith("/wp-json/") ||
    lowerPath.startsWith("/wp-includes/") ||
    lowerPath.startsWith("/wp-content/") ||
    lowerPath.startsWith("/wp-admin") ||
    lowerPath === "/xmlrpc.php"
  ) {
    return new NextResponse("410 Gone", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const isProtectedRoute =
    pathname === "/profile" ||
    pathname.startsWith("/profile/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/list/");

  // 1. Unauthenticated users trying to access protected admin pages
  if (isProtectedRoute && !sessionToken) {
    const from = encodeURIComponent(`${pathname}${search}`);
    const redirectUrl = new URL(`/sign-in?from=${from}`, getCanonicalOrigin(request));
    return NextResponse.redirect(redirectUrl);
  }

  // 2. Check Admin SEO Redirect Table BEFORE Next.js page routing
  const skipRedirectCheck =
    isProtectedRoute ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/uploads/") ||
    pathname === "/sign-in" ||
    pathname === "/login";

  if (!skipRedirectCheck) {
    const rules = await getActiveRedirectMap(request);
    const norm = normalizePath(pathname);
    const match = rules.get(norm);
    if (match) {
      if (match.statusCode === 410) {
        return new NextResponse("410 Gone", {
          status: 410,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Robots-Tag": "noindex",
          },
        });
      }

      const rawTarget = match.targetUrl.trim();
      const isAbsolute = /^https?:\/\//i.test(rawTarget);
      const targetDest = isAbsolute
        ? new URL(rawTarget)
        : new URL(rawTarget.startsWith("/") ? rawTarget : `/${rawTarget}`, getCanonicalOrigin(request));

      if (isAbsolute || normalizePath(targetDest.pathname) !== norm) {
        const code = [301, 302, 307, 308].includes(match.statusCode)
          ? match.statusCode
          : 301;
        return NextResponse.redirect(targetDest, code);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)",
  ],
};
