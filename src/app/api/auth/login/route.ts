import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { clearAuthCookie, setAuthCookie, signAuthToken, verifyPassword } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { normalizeEmail, validateEmail, validatePassword } from "@/lib/validation";

export const runtime = "nodejs";

type LoginPayload = {
  email?: string;
  password?: string;
};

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
  const rate = await checkRateLimit(`login:${ip}`, { windowMs: 15 * 60 * 1000, max: 12 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: LoginPayload;
  try {
    body = (await req.json()) as LoginPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const email = body.email ? normalizeEmail(body.email) : "";
  const password = body.password?.trim() ?? "";

  const emailRate = await checkRateLimit(`login-email:${email}`, { windowMs: 15 * 60 * 1000, max: 10 });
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

  const result = await query<{
    id: string;
    email: string;
    password_hash: string;
    role: "user" | "admin";
    verified: boolean;
  }>("SELECT id, email, password_hash, role, verified FROM users WHERE email = $1", [
    email,
  ]);

  const user = result.rows[0];
  if (!user || user.role !== "user") {
    return NextResponse.json(
      { ok: false, error: "Invalid credentials." },
      { status: 401 },
    );
  }

  if (!user.verified) {
    return NextResponse.json(
      { ok: false, error: "Please verify your email first." },
      { status: 403 },
    );
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return NextResponse.json(
      { ok: false, error: "Invalid credentials." },
      { status: 401 },
    );
  }

  const token = await signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  const response = NextResponse.json({ ok: true });
  setAuthCookie(response, token, "user");
  clearAuthCookie(response, "admin");
  return response;
}
