import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { checkRateLimit } from "@/lib/rateLimit";
import { sendVerificationEmail } from "@/lib/resend";
import { getClientIp, isJsonContentType, isSameOrigin, normalizeSafeLinkTarget } from "@/lib/security";
import { normalizeEmail, validateEmail } from "@/lib/validation";

export const runtime = "nodejs";

type ResendTestPayload = {
  email?: string;
  target?: string;
};

function buildVerifyUrl(baseUrl: string, target: string) {
  const normalizedTarget = normalizeSafeLinkTarget(target);
  if (!normalizedTarget) {
    return null;
  }
  if (normalizedTarget.startsWith("http://") || normalizedTarget.startsWith("https://")) {
    return normalizedTarget;
  }
  if (normalizedTarget.startsWith("/")) {
    return `${baseUrl}${normalizedTarget}`;
  }
  return `${baseUrl}/${normalizedTarget}`;
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }
  if (!isJsonContentType(req)) {
    return NextResponse.json(
      { ok: false, error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }
  const csrf = validateCsrf(req);
  if (!csrf.ok) {
    return NextResponse.json({ ok: false, error: csrf.error }, { status: 403 });
  }

  const session = await getAuthSession("admin");
  if (session?.role !== "admin" || !session.sub) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`resend-test:${session.sub}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 5,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: ResendTestPayload;
  try {
    body = (await req.json()) as ResendTestPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const email = normalizeEmail(body.email ?? process.env.ADMIN_EMAIL ?? "");
  const emailCheck = validateEmail(email);
  if (!emailCheck.ok) {
    return NextResponse.json({ ok: false, error: emailCheck.error }, { status: 400 });
  }

  const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";
  const defaultTarget = process.env.VERIFICATION_SUCCESS_REDIRECT ?? "/login?verified=1";
  const verifyUrl = buildVerifyUrl(baseUrl, body.target ?? defaultTarget);
  if (!verifyUrl) {
    return NextResponse.json({ ok: false, error: "Invalid target URL." }, { status: 400 });
  }

  const mailResult = await sendVerificationEmail({ to: email, verifyUrl });
  if (!mailResult.ok) {
    return NextResponse.json(
      { ok: false, error: mailResult.error },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    to: email,
    messageId: mailResult.messageId,
    verifyUrl,
  });
}
