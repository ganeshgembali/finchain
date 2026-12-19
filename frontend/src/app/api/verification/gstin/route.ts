import { callStampMitraSandbox } from "../_shared";

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function hasValidGstinChecksum(gstin: string): boolean {
  let sum = 0;
  let factor = 2;
  for (let index = 13; index >= 0; index -= 1) {
    const code = ALPHABET.indexOf(gstin[index]);
    if (code < 0) return false;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
    factor = factor === 2 ? 1 : 2;
  }
  return gstin[14] === ALPHABET[(36 - (sum % 36)) % 36];
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      gstin?: unknown;
      businessName?: unknown;
    };
    const gstin = String(body.gstin ?? "").trim().toUpperCase();
    const businessName = String(body.businessName ?? "").trim();

    // StampMitra documents this reserved sandbox GSTIN as the deterministic
    // not-found scenario even though its check digit is intentionally invalid.
    const sandboxNotFoundCase = gstin === "09SNDBX9999F1Z5";
    if (!GSTIN_PATTERN.test(gstin) || (!sandboxNotFoundCase && !hasValidGstinChecksum(gstin))) {
      return Response.json(
        { success: false, message: "Enter a structurally valid GSTIN with a correct check digit." },
        { status: 400 },
      );
    }
    if (businessName.length > 256) {
      return Response.json(
        { success: false, message: "Business name must be 256 characters or fewer." },
        { status: 400 },
      );
    }

    return callStampMitraSandbox(
      "gstin",
      businessName ? { gstin, businessName } : { gstin },
    );
  } catch {
    return Response.json(
      { success: false, message: "Invalid GSTIN verification request body." },
      { status: 400 },
    );
  }
}
