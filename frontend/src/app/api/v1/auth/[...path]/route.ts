import { NextRequest, NextResponse } from "next/server";


type RouteContext = { params: Promise<{ path: string[] }> };

const backendBaseUrl = () =>
  (process.env.API_INTERNAL_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1")
    .replace(/\/+$/, "");

async function proxyAuthRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const allowedPaths = new Set(["login", "register", "refresh", "logout", "me"]);
  if (path.length !== 1 || !allowedPaths.has(path[0])) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Authentication route not found." } },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const expectedMethod = path[0] === "me" ? "GET" : "POST";
  if (request.method !== expectedMethod) {
    return NextResponse.json(
      { success: false, error: { code: "METHOD_NOT_ALLOWED", message: `${path[0]} requires ${expectedMethod}.` } },
      { status: 405, headers: { "Cache-Control": "no-store", Allow: expectedMethod } },
    );
  }

  const target = `${backendBaseUrl()}/auth/${path[0]}${request.nextUrl.search}`;
  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  const cookie = request.headers.get("cookie");
  const authorization = request.headers.get("authorization");
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  if (contentType) headers.set("Content-Type", contentType);
  if (cookie) headers.set("Cookie", cookie);
  if (authorization) headers.set("Authorization", authorization);
  // Preserve the user's browser origin so backend trusted-origin checks work.
  if (origin) headers.set("Origin", origin);
  if (referer) headers.set("Referer", referer);

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" || !request.body ? undefined : await request.text(),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_BACKEND_UNAVAILABLE", message: "The authentication service could not be reached." } },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  const responseHeaders = new Headers();
  const responseContentType = upstream.headers.get("content-type");
  if (responseContentType) responseHeaders.set("Content-Type", responseContentType);
  responseHeaders.set("Cache-Control", "no-store, max-age=0");
  responseHeaders.set("Pragma", "no-cache");

  // Preserve HttpOnly refresh-cookie attributes returned by the backend. The
  // browser stores the cookie on the frontend origin and resends it to this
  // same-origin proxy; the proxy forwards it to the backend on refresh/logout.
  const getSetCookie = (upstream.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const setCookies = getSetCookie ? getSetCookie.call(upstream.headers) : [upstream.headers.get("set-cookie")].filter((v): v is string => Boolean(v));
  for (const setCookie of setCookies) {
    // A backend may have scoped the cookie to its API host. This browser-facing
    // proxy must issue it as a host-only cookie for the frontend origin.
    const frontendScopedCookie = setCookie.replace(/;\s*Domain=[^;]+/i, "");
    responseHeaders.append("Set-Cookie", frontendScopedCookie);
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyAuthRequest;
export const POST = proxyAuthRequest;
