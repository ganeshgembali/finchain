/**
 * Browser-side OTP orchestration for UdyamFlow.
 *
 * The browser generates and verifies the demo OTP, but provider delivery is
 * proxied through same-origin Next.js route handlers. This avoids provider
 * CORS/preflight restrictions and keeps provider configuration out of the
 * browser bundle.
 */

export type ClientOtpChannel = "EMAIL" | "SMS";
export type OtpProvider = "EMAILJS" | "TWOFACTOR" | "LOCAL_DEMO";

export type ClientOtpChallenge = {
  id: string;
  destination: string;
  code: string;
  expiresAt: number;
  attempts: number;
  provider: OtpProvider;
};

const LOCAL_OTP_FALLBACK =
  process.env.NEXT_PUBLIC_ENABLE_LOCAL_OTP_FALLBACK !== "false";

export function generateClientOtp(): string {
  // Rejection sampling avoids modulo bias while preserving leading zeroes.
  const range = 0x1_0000_0000;
  const limit = range - (range % 1_000_000);
  const values = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(values);
    value = values[0];
  } while (value >= limit);
  return String(value % 1_000_000).padStart(6, "0");
}

export function isLocalOtpFallbackEnabled(): boolean {
  return LOCAL_OTP_FALLBACK;
}

async function requestOtpProxy(
  path: "/api/otp/email" | "/api/otp/sms",
  payload: { email: string; otp: string } | { mobile: string; otp: string },
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network request failed";
    throw new Error(`Could not reach UdyamFlow OTP route (${path}). ${detail}`);
  }

  const raw = await response.text().catch(() => "");
  type OtpProxyResult = { success?: boolean; message?: string; error?: string };
  let result: OtpProxyResult | null = null;
  try {
    result = raw ? (JSON.parse(raw) as OtpProxyResult) : null;
  } catch {
    // Preserve non-JSON response text in the diagnostic below.
  }

  if (!response.ok || result?.success !== true) {
    const detail = result?.message || result?.error || raw || `HTTP ${response.status}`;
    throw new Error(detail);
  }
}

export async function sendEmailOtp(destination: string, otp: string): Promise<void> {
  await requestOtpProxy("/api/otp/email", { email: destination, otp });
}

export async function sendSmsOtp(destination: string, otp: string): Promise<void> {
  await requestOtpProxy("/api/otp/sms", { mobile: destination, otp });
}

export function verifyClientOtp(
  challenge: ClientOtpChallenge,
  enteredOtp: string,
): { ok: boolean; message?: string; attempts: number } {
  if (!/^\d{6}$/.test(enteredOtp)) {
    return {
      ok: false,
      message: "Enter all six OTP digits. Numbers only.",
      attempts: challenge.attempts,
    };
  }

  if (Date.now() > challenge.expiresAt) {
    return {
      ok: false,
      message: "OTP expired. Request a new code.",
      attempts: challenge.attempts,
    };
  }

  if (challenge.attempts >= 5) {
    return {
      ok: false,
      message: "Too many incorrect attempts. Request a new OTP.",
      attempts: challenge.attempts,
    };
  }

  if (enteredOtp !== challenge.code) {
    const attempts = challenge.attempts + 1;
    return {
      ok: false,
      message:
        attempts >= 5
          ? "Too many incorrect attempts. Request a new OTP."
          : `Incorrect OTP. ${5 - attempts} attempts remaining.`,
      attempts,
    };
  }

  return { ok: true, attempts: challenge.attempts };
}
