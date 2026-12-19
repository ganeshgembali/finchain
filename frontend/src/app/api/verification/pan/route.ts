import { callStampMitraSandbox } from "../_shared";

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { pan?: unknown; name?: unknown };
    const pan = String(body.pan ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();

    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      return Response.json(
        { success: false, message: "Enter a PAN in the format ABCDE1234F." },
        { status: 400 },
      );
    }
    if (!name || name.length > 256) {
      return Response.json(
        { success: false, message: "Enter the applicant's legal name for PAN name matching." },
        { status: 400 },
      );
    }

    return callStampMitraSandbox("pan", { pan, name });
  } catch {
    return Response.json(
      { success: false, message: "Invalid PAN verification request body." },
      { status: 400 },
    );
  }
}
