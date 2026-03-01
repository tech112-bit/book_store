const RESEND_API_URL = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = Number(process.env.RESEND_TIMEOUT_MS ?? "10000");

type SendVerificationEmailInput = {
  to: string;
  verifyUrl: string;
};

type SendVerificationEmailResult =
  | { ok: true; messageId: string | null }
  | { ok: false; error: string };

function buildFromAddress() {
  const fromEmail = (process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev").trim();
  const fromName = (process.env.RESEND_FROM_NAME ?? "Bookstore").trim();
  if (!fromName) {
    return fromEmail;
  }
  return `${fromName} <${fromEmail}>`;
}

function errorToMessage(error: unknown) {
  if (error instanceof Error) {
    const code = (error as Error & { code?: string }).code;
    return code ? `${code}: ${error.message}` : error.message;
  }
  return "Unknown error.";
}

function asFailure(
  to: string,
  verifyUrl: string,
  error: string,
): SendVerificationEmailResult {
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[auth] Email send fallback for ${to}. ${error}`);
    console.log(`[auth] Verify email for ${to}: ${verifyUrl}`);
    return { ok: true, messageId: null };
  }
  return { ok: false, error };
}

export async function sendVerificationEmail({
  to,
  verifyUrl,
}: SendVerificationEmailInput): Promise<SendVerificationEmailResult> {
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) {
    return asFailure(to, verifyUrl, "RESEND_API_KEY is not set.");
  }

  const controller = new AbortController();
  const safeTimeoutMs =
    Number.isFinite(RESEND_TIMEOUT_MS) && RESEND_TIMEOUT_MS > 0 ? RESEND_TIMEOUT_MS : 10000;
  const timeoutId = setTimeout(() => controller.abort(), safeTimeoutMs);

  let response: Response;
  try {
    response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: buildFromAddress(),
        to: [to],
        subject: "Verify your Bookstore account",
        text: `Welcome to Bookstore. Verify your email by opening this link: ${verifyUrl}`,
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.5;">
            <h2>Verify your email</h2>
            <p>Welcome to Bookstore. Click below to verify your email address.</p>
            <p><a href="${verifyUrl}">Verify Email</a></p>
            <p>If the button does not work, paste this URL in your browser:</p>
            <p>${verifyUrl}</p>
          </div>
        `,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    return asFailure(
      to,
      verifyUrl,
      `Resend API request failed before response. ${errorToMessage(error)}`,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.ok) {
    let messageId: string | null = null;
    try {
      const payload = (await response.json()) as { id?: string };
      messageId = typeof payload.id === "string" ? payload.id : null;
    } catch {
      messageId = null;
    }
    return { ok: true, messageId };
  }

  let detail = "";
  try {
    detail = await response.text();
  } catch {
    detail = "";
  }

  const sanitizedDetail = detail.trim().slice(0, 500);
  return asFailure(
    to,
    verifyUrl,
    `Resend API request failed (${response.status}). ${sanitizedDetail}`,
  );
}
