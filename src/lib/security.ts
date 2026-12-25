import type { NextRequest } from "next/server";

/**
 * Basic CSRF protection: verifies that mutating requests originate from the same origin,
 * accounting for reverse proxies (Vercel) via X-Forwarded-Host / X-Forwarded-Proto.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const expectedHost = (
        request.headers.get("x-forwarded-host") ||
        request.headers.get("host") ||
        request.nextUrl.host
      )
        .split(",")[0]
        .trim();
      const expectedProto = (
        request.headers.get("x-forwarded-proto") ||
        request.nextUrl.protocol.replace(":", "")
      )
        .split(",")[0]
        .trim();

      return (
        originUrl.host === expectedHost &&
        originUrl.protocol === `${expectedProto}:`
      );
    } catch {
      return false;
    }
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  return true;
}
