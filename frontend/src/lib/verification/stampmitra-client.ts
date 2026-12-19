export type StampMitraResult = Record<string, unknown>;

async function postVerification(
  path: "/api/verification/pan" | "/api/verification/gstin" | "/api/verification/bank-account",
  payload: Record<string, string>,
): Promise<StampMitraResult> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    throw new Error(
      `Could not reach the UdyamFlow verification route. ${error instanceof Error ? error.message : "Network error."}`,
    );
  }

  const raw = await response.text().catch(() => "");
  let result: {
    success?: boolean;
    message?: string;
    data?: StampMitraResult;
    requestId?: string;
    code?: string;
  } | null = null;
  try {
    result = raw ? JSON.parse(raw) : null;
  } catch {
    // Report a controlled error below, not a raw HTML response.
  }

  if (!response.ok || result?.success !== true || !result.data) {
    const detail = result?.message || `Verification request failed (HTTP ${response.status}).`;
    const requestId = result?.requestId ? ` Reference: ${result.requestId}` : "";
    throw new Error(`${detail}${requestId}`);
  }

  return result.data;
}

export function verifyPanWithStampMitra(pan: string, name: string) {
  return postVerification("/api/verification/pan", { pan, name });
}

export function verifyGstinWithStampMitra(gstin: string, businessName?: string) {
  return postVerification(
    "/api/verification/gstin",
    businessName ? { gstin, businessName } : { gstin },
  );
}

export function verifyBankAccountWithStampMitra(input: {
  accountNumber: string;
  ifsc: string;
  name: string;
  phone?: string;
}) {
  const payload: Record<string, string> = {
    accountNumber: input.accountNumber,
    ifsc: input.ifsc,
    name: input.name,
  };
  if (input.phone) payload.phone = input.phone;
  return postVerification("/api/verification/bank-account", payload);
}
