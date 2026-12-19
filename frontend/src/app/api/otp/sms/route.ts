/**
 * UdyamFlow SMS OTP proxy.
 *
 * Uses the current 2Factor JSON endpoint first. Some existing 2Factor accounts
 * (especially accounts configured through the classic OTP template dashboard)
 * still use the classic manual-OTP URL. If the JSON endpoint returns 404, we
 * retry using that documented legacy endpoint.
 *
 * This is a POST Route Handler. Next.js does not cache POST Route Handlers by
 * default. Do not add `runtime` or `dynamic` segment config exports here.
 */

type ProviderJson = {
  status?: string;
  message?: string;
  session_id?: string;
  error?: string;
  Status?: string;
  Details?: string;
};

async function readResponse(response: Response): Promise<{ raw: string; json: ProviderJson | null }> {
  const raw = await response.text().catch(() => "");
  try {
    return { raw, json: raw ? (JSON.parse(raw) as ProviderJson) : null };
  } catch {
    return { raw, json: null };
  }
}

function isAccepted(response: Response, data: ProviderJson | null): boolean {
  const modernStatus = (data?.status || "").toLowerCase();
  const legacyStatus = (data?.Status || "").toLowerCase();
  return response.ok && (modernStatus === "sent" || legacyStatus === "success");
}

function providerMessage(response: Response, raw: string, data: ProviderJson | null): string {
  const detail = data?.message || data?.error || data?.Details;
  if (detail) return String(detail);
  if (response.status === 404 || /<html|<!doctype/i.test(raw)) {
    return "The 2Factor endpoint returned an HTML 404 page. Both supported OTP endpoint formats were attempted. Check that this API key belongs to a 2Factor SMS/OTP account and that the account has OTP API access enabled.";
  }
  return raw.slice(0, 500) || `HTTP ${response.status}`;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { mobile?: string; otp?: string };
    const mobile = String(body.mobile || "").replace(/\D/g, "");
    const otp = String(body.otp || "").trim();

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return Response.json(
        { success: false, message: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 },
      );
    }
    if (!/^\d{6}$/.test(otp)) {
      return Response.json(
        { success: false, message: "OTP must contain exactly six digits." },
        { status: 400 },
      );
    }

    const apiKey = (process.env.TWOFACTOR_API_KEY || "").trim();
    const templateName = (process.env.TWOFACTOR_TEMPLATE_NAME || "LOGIN_OTP").trim();

    if (!apiKey) {
      return Response.json(
        {
          success: false,
          message: "2Factor is not configured. Add TWOFACTOR_API_KEY to frontend/.env.local and restart Next.js.",
        },
        { status: 503 },
      );
    }

    // Current JSON API documented by 2Factor.
    const modernResponse = await fetch("https://2factor.in/API/V1/OTP/SEND", {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        to: `+91${mobile}`,
        template_name: templateName,
        var1: otp,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    const modern = await readResponse(modernResponse);
    if (isAccepted(modernResponse, modern.json)) {
      return Response.json({
        success: true,
        provider: "TWOFACTOR",
        endpointVersion: "json-v1",
        message: "2Factor accepted the SMS OTP request.",
        sessionId: modern.json?.session_id || modern.json?.Details || null,
      });
    }

    // The JSON endpoint has returned 404 for some existing accounts. Fall back
    // only for 404/HTML-not-found responses, not for invalid-key or quota errors.
    const modernLooksLikeMissingRoute =
      modernResponse.status === 404 ||
      (!modern.json && /404|not found|page not found/i.test(modern.raw));

    if (!modernLooksLikeMissingRoute) {
      return Response.json(
        {
          success: false,
          provider: "TWOFACTOR",
          message: `2Factor rejected the SMS request: ${providerMessage(modernResponse, modern.raw, modern.json)}`,
          httpStatus: modernResponse.status,
        },
        { status: 502 },
      );
    }

    // Classic manual-OTP API documented for custom sender/template accounts:
    // /API/V1/{api_key}/SMS/{10_digit_phone}/{otp}/{template_name}
    const legacyUrl =
      `https://2factor.in/API/V1/${encodeURIComponent(apiKey)}` +
      `/SMS/${encodeURIComponent(mobile)}/${encodeURIComponent(otp)}/${encodeURIComponent(templateName)}`;

    const legacyResponse = await fetch(legacyUrl, {
      method: "GET",
      headers: { Accept: "application/json, text/plain, */*" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const legacy = await readResponse(legacyResponse);

    if (isAccepted(legacyResponse, legacy.json)) {
      return Response.json({
        success: true,
        provider: "TWOFACTOR",
        endpointVersion: "classic-manual-otp",
        message: "2Factor accepted the SMS OTP request using the classic template API.",
        sessionId: legacy.json?.Details || legacy.json?.session_id || null,
      });
    }

    return Response.json(
      {
        success: false,
        provider: "TWOFACTOR",
        message: `2Factor rejected the SMS request. JSON API: ${providerMessage(modernResponse, modern.raw, modern.json)} Classic API: ${providerMessage(legacyResponse, legacy.raw, legacy.json)}`,
        httpStatus: legacyResponse.status,
      },
      { status: 502 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected 2Factor error.";
    console.error("[UdyamFlow] SMS OTP proxy error:", message);
    return Response.json(
      {
        success: false,
        message: message.includes("timeout")
          ? "2Factor request timed out. Check the provider dashboard and try again."
          : `SMS OTP service failed: ${message}`,
      },
      { status: 502 },
    );
  }
}
