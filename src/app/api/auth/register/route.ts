import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { createVerificationToken, hashPassword } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { checkRateLimit } from "@/lib/rateLimit";
import { sendVerificationEmail } from "@/lib/resend";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { normalizeEmail, validateEmail, validatePassword } from "@/lib/validation";

export const runtime = "nodejs";

type RegisterPayload = {
  email?: string;
  password?: string;
};

type VerificationMailResult = Awaited<ReturnType<typeof sendVerificationEmail>>;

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

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`register:${ip}`, { windowMs: 15 * 60 * 1000, max: 10 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: RegisterPayload;
  try {
    body = (await req.json()) as RegisterPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const email = body.email ? normalizeEmail(body.email) : "";
  const password = body.password?.trim() ?? "";

  const emailRate = await checkRateLimit(`register-email:${email}`, { windowMs: 15 * 60 * 1000, max: 6 });
  if (!emailRate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(emailRate.retryAfter) } },
    );
  }

  const emailCheck = validateEmail(email);
  const passwordCheck = validatePassword(password);

  if (!emailCheck.ok || !passwordCheck.ok) {
    return NextResponse.json(
      { ok: false, error: emailCheck.error ?? passwordCheck.error ?? "Invalid input." },
      { status: 400 },
    );
  }

  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount) {
    return NextResponse.json(
      { ok: false, error: "Email already exists." },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const { token, hash } = createVerificationToken();

  await query(
    `
    INSERT INTO users (email, password_hash, role, verified, verification_token_hash, verification_sent_at)
    VALUES ($1, $2, 'user', false, $3, NOW())
  `,
    [email, passwordHash, hash],
  );

  const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";
  const verifyUrl = `${baseUrl}/api/auth/verify?token=${token}`;
  let mailResult: VerificationMailResult;
  try {
    mailResult = await sendVerificationEmail({ to: email, verifyUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error.";
    await query(
      "DELETE FROM users WHERE email = $1 AND verified = false AND verification_token_hash = $2",
      [email, hash],
    );
    console.error(`[auth] Verification email crashed for ${email}. ${message}`);
    return NextResponse.json(
      { ok: false, error: "Unable to send verification email. Please try again." },
      { status: 503 },
    );
  }

  if (!mailResult.ok) {
    await query(
      "DELETE FROM users WHERE email = $1 AND verified = false AND verification_token_hash = $2",
      [email, hash],
    );
    console.error(`[auth] Failed to send verification email to ${email}. ${mailResult.error}`);
    return NextResponse.json(
      { ok: false, error: "Unable to send verification email. Please try again." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true });
}
