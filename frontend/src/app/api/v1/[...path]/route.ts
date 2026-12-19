import { NextRequest, NextResponse } from "next/server";


type RouteContext = { params: Promise<{ path: string[] }> };

const backendBaseUrl = () =>
  (process.env.API_INTERNAL_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1")
    .replace(/\/+$/, "");

function isAllowedRequest(path: string[], method: string) {
  const [resource, id, subresource, action] = path;
  if (path.join("/") === "loan-products") return method === "GET";
  if (resource === "borrower" && id === "profile" && path.length === 2) return method === "GET" || method === "PUT";
  if (resource === "borrower" && id === "dashboard" && path.length === 2) return method === "GET";
  if (resource === "loans" && path.length === 1) return method === "GET" || method === "POST";
  if (resource === "loans" && path.length === 2 && id && /^[A-Za-z0-9_-]+$/.test(id)) return method === "GET";
  if (resource === "loans" && path.length === 3 && id && /^[A-Za-z0-9_-]+$/.test(id)) {
    if (subresource === "assess") return method === "POST";
    return method === "GET" && (subresource === "risk" || subresource === "blockchain");
  }
  if (resource === "loans" && path.length === 4 && id && /^[A-Za-z0-9_-]+$/.test(id)) {
    return method === "POST" && subresource === "blockchain" && action === "retry";
  }
  if (resource === "lender" && id === "dashboard" && path.length === 2) return method === "GET";
  if (resource === "lender" && id === "applications" && path.length === 2) return method === "GET";
  if (resource === "lender" && id === "applications" && path.length === 4 && subresource && /^[A-Za-z0-9_-]+$/.test(subresource) && action === "decision") return method === "PATCH";
  return false;
}

async function proxyApiRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  if (!path.length || !isAllowedRequest(path, request.method)) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "API route or method is not available in the current frontend contract." } },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const target = `${backendBaseUrl()}/${encodedPath}${request.nextUrl.search}`;
  const headers = new Headers({ Accept: request.headers.get("accept") ?? "application/json" });
  const contentType = request.headers.get("content-type");
  const authorization = request.headers.get("authorization");
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  if (contentType) headers.set("Content-Type", contentType);
  if (authorization) headers.set("Authorization", authorization);
  if (origin) headers.set("Origin", origin);
  if (referer) headers.set("Referer", referer);

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" || !request.body ? undefined : await request.text(),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "API_BACKEND_UNAVAILABLE", message: "The UdyamFlow API could not be reached." } },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  const responseHeaders = new Headers({
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
  });
  for (const header of ["content-type", "content-disposition", "x-request-id"]) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyApiRequest;
export const POST = proxyApiRequest;
export const PUT = proxyApiRequest;
export const PATCH = proxyApiRequest;
