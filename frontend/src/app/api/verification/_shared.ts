/**
 * StampMitra sandbox proxy shared by the PAN, GSTIN and bank-account routes.
 * The registration UI invokes these same-origin routes; the sandbox API key
 * stays server-side and is never bundled into browser JavaScript.
 */

type StampMitraError = {
  code?: string;
  message?: string;
  requestId?: string;
};

type StampMitraEnvelope = {
  error?: StampMitraError;
  [key: string]: unknown;
};

export async function callStampMitraSandbox(
  endpoint: "pan" | "gstin" | "bank-account",
  payload: Record<string, string>,
): Promise<Response> {
  const apiKey = (process.env.STAMPMITRA_API_KEY || "").trim();

  if (!apiKey) {
    return Response.json(
      {
        success: false,
        provider: "STAMPMITRA_SANDBOX",
        message:
          "StampMitra is not configured. Add STAMPMITRA_API_KEY=sk_test_... to frontend/.env.local and restart Next.js.",
      },
      { status: 503 },
    );
  }

  // This integration is intentionally sandbox-only so a mistaken live key
  // cannot trigger paid production checks from the hackathon demo.
  if (!apiKey.startsWith("sk_test_")) {
    return Response.json(
      {
        success: false,
        provider: "STAMPMITRA_SANDBOX",
        message:
          "This UdyamFlow integration only accepts StampMitra sandbox keys (sk_test_...). A production key is deliberately blocked.",
      },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(
      `https://api-b2b.stampmitra.in/v1/verify/${endpoint}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );

    const raw = await upstream.text().catch(() => "");
    let parsed: StampMitraEnvelope | null = null;
    try {
      parsed = raw ? (JSON.parse(raw) as StampMitraEnvelope) : null;
    } catch {
      // Never return an HTML/provider error page to the client as if it were JSON.
    }

    if (!upstream.ok || !parsed) {
      const requiredScope = {
        pan: "verification.pan.read",
        gstin: "verification.gstin.read",
        "bank-account": "verification.bank-account.read",
      }[endpoint];
      const upstreamMessage = parsed?.error?.message || "";
      const message =
        upstream.status === 401 && /scope/i.test(upstreamMessage)
          ? `Your StampMitra sandbox key is missing the ${requiredScope} scope. Enable this scope for the key in the StampMitra dashboard, then restart Next.js.`
          : upstreamMessage ||
        (upstream.status === 401
          ? `StampMitra rejected the sandbox key. Check that it is an active sk_test_ key with the ${requiredScope} scope.`
          : upstream.status === 403
            ? "StampMitra denied this request. Check whether your sandbox key is allowed to use this endpoint."
            : upstream.status === 402
              ? "StampMitra returned a wallet/payment error. Confirm that this is an sk_test_ sandbox key, not a live key."
              : upstream.status === 429
                ? "StampMitra sandbox rate limit reached. Wait before trying again."
                : upstream.status >= 500
                  ? "StampMitra's verification service is temporarily unavailable. Try again shortly."
                  : `StampMitra returned HTTP ${upstream.status}.`);

      const status = [400, 401, 402, 403, 429].includes(upstream.status)
        ? upstream.status
        : 502;

      return Response.json(
        {
          success: false,
          provider: "STAMPMITRA_SANDBOX",
          message,
          code: parsed?.error?.code,
          requestId: parsed?.error?.requestId,
          upstreamStatus: upstream.status,
        },
        { status },
      );
    }

    // Do not allow a response that is not explicitly marked as sandbox data
    // to satisfy the registration verification gate.
    if (parsed.sandbox !== true) {
      return Response.json(
        {
          success: false,
          provider: "STAMPMITRA_SANDBOX",
          message:
            "StampMitra did not mark this response as sandbox data. Verification was not accepted; check the key environment and try again.",
        },
        { status: 502 },
      );
    }

    return Response.json({
      success: true,
      provider: "STAMPMITRA_SANDBOX",
      sandbox: true,
      notice:
        typeof parsed.notice === "string"
          ? parsed.notice
          : "Sandbox response uses synthetic sample data; it is not a real identity or bank lookup.",
      data: parsed,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "StampMitra sandbox request timed out. Try again."
        : error instanceof Error
          ? error.message
          : "Could not reach StampMitra.";

    return Response.json(
      {
        success: false,
        provider: "STAMPMITRA_SANDBOX",
        message: `StampMitra request failed: ${message}`,
      },
      { status: 502 },
    );
  }
}
