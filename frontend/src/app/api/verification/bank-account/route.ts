import { callStampMitraSandbox } from "../_shared";

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      accountNumber?: unknown;
      ifsc?: unknown;
      name?: unknown;
      phone?: unknown;
    };
    const accountNumber = String(body.accountNumber ?? "").replace(/\s/g, "");
    const ifsc = String(body.ifsc ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").replace(/\D/g, "");

    if (!/^[0-9]{9,18}$/.test(accountNumber)) {
      return Response.json(
        { success: false, message: "Bank account number must contain 9–18 digits." },
        { status: 400 },
      );
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      return Response.json(
        { success: false, message: "Enter a valid 11-character IFSC code." },
        { status: 400 },
      );
    }
    if (!name || name.length > 256) {
      return Response.json(
        { success: false, message: "Enter the account holder's name for bank name matching." },
        { status: 400 },
      );
    }
    if (phone && !/^[6-9][0-9]{9}$/.test(phone)) {
      return Response.json(
        { success: false, message: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 },
      );
    }

    const payload: Record<string, string> = { accountNumber, ifsc, name };
    if (phone) payload.phone = phone;
    return callStampMitraSandbox("bank-account", payload);
  } catch {
    return Response.json(
      { success: false, message: "Invalid bank-account verification request body." },
      { status: 400 },
    );
  }
}
