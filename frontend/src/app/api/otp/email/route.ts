/**
 * EmailJS proxy. POST Route Handlers are not cached by Next.js by default.
 * The default Route Handler runtime is Node.js; no runtime/dynamic segment
 * config is needed (or used) here.
 */

function getConfig(primary: string | undefined, legacy: string | undefined): string {
  return (primary || legacy || "").trim();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { email?: string; otp?: string };
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 },
      );
    }
    if (!/^\d{6}$/.test(otp)) {
      return Response.json(
        { success: false, message: "OTP must contain exactly six digits." },
        { status: 400 },
      );
    }

    // Legacy NEXT_PUBLIC_* names are accepted temporarily so existing .env.local
    // files continue to work. New configuration should use server-only names.
    const serviceId = getConfig(process.env.EMAILJS_SERVICE_ID, process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID);
    const templateId = getConfig(process.env.EMAILJS_TEMPLATE_ID, process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID);
    const publicKey = getConfig(process.env.EMAILJS_PUBLIC_KEY, process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY);
    const privateKey = (process.env.EMAILJS_PRIVATE_KEY || "").trim();

    if (!serviceId || !templateId || !publicKey || !privateKey) {
      return Response.json(
        {
          success: false,
          message: "EmailJS is not fully configured. Set EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY and EMAILJS_PRIVATE_KEY in frontend/.env.local, then restart Next.js. The Private Key is sent as EmailJS accessToken and must never use a NEXT_PUBLIC_ prefix.",
        },
        { status: 503 },
      );
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const providerResponse = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey,
        template_params: {
          to_email: email,
          email,
          otp_code: otp,
          passcode: otp,
          expiry_minutes: 5,
          time: expiresAt.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
          }),
          app_name: "UdyamFlow",
        },
      }),
    });

    const providerText = await providerResponse.text().catch(() => "");
    if (!providerResponse.ok) {
      return Response.json(
        {
          success: false,
          message: `EmailJS rejected the send request (HTTP ${providerResponse.status}): ${providerText || "Check your service, template, public key and template recipient field."}`,
          provider: "EMAILJS",
        },
        { status: 502 },
      );
    }

    return Response.json({ success: true, provider: "EMAILJS", message: "EmailJS accepted the OTP email request." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected EmailJS error.";
    console.error("[UdyamFlow] Email OTP proxy error:", message);
    return Response.json(
      {
        success: false,
        message: message.includes("timeout")
          ? "EmailJS request timed out. Check the provider status and try again."
          : `Email OTP service failed: ${message}`,
      },
      { status: 502 },
    );
  }
}
