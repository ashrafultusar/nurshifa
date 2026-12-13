import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  return response;
}

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const session = req.auth;
  const isAuthenticated = Boolean(session?.user);
  const isAdmin = session?.user?.role === "admin";

  // Protect Admin API routes with strict JSON 401/403 responses
  if (pathname.startsWith("/api/admin")) {
    if (!isAuthenticated) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        )
      );
    }
    if (!isAdmin) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "Forbidden: Admin privileges required" },
          { status: 403 }
        )
      );
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // Protect Admin Dashboard pages
  if (pathname.startsWith("/my-nursshifa-dashboard")) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }
    if (!isAdmin) {
      const forbiddenUrl = new URL("/login", req.nextUrl.origin);
      forbiddenUrl.searchParams.set("error", "AccessDenied");
      return applySecurityHeaders(NextResponse.redirect(forbiddenUrl));
    }
  }

  // Redirect already-authenticated admins away from auth pages
  if ((pathname === "/login" || pathname === "/register") && isAdmin) {
    return applySecurityHeaders(
      NextResponse.redirect(
        new URL("/my-nursshifa-dashboard", req.nextUrl.origin)
      )
    );
  }

  return applySecurityHeaders(NextResponse.next());
});

export const config = {
  matcher: [
    "/my-nursshifa-dashboard/:path*",
    "/api/admin/:path*",
    "/login",
    "/register",
  ],
};
