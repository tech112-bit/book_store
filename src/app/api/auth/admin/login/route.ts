import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  clearAuthCookie,
  hashPassword,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { validateCsrf } from "@/lib/csrf";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { decryptMfaSecret, verifyTotpCode } from "@/lib/mfa";
import { normalizeEmail, validateEmail, validatePassword, validateTotpCode } from "@/lib/validation";

export const runtime = "nodejs";

type LoginPayload = {
  email?: string;
  password?: string;
  totpCode?: string;
};

async function ensureAdminUser() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL/ADMIN_PASSWORD not set.");
  }
  if (!validateEmail(adminEmail).ok || !validatePassword(adminPassword).ok) {
    throw new Error("ADMIN_EMAIL/ADMIN_PASSWORD format is invalid.");
  }

  const existing = await query("SELECT id FROM users WHERE email = $1", [adminEmail]);
  if (existing.rowCount) {
    return;
  }

  const passwordHash = await hashPassword(adminPassword);
  await query(
    `
    INSERT INTO users (email, password_hash, role, verified)
    VALUES ($1, $2, 'admin', true)
  `,
    [adminEmail, passwordHash],
  );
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

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`admin-login:${ip}`, { windowMs: 15 * 60 * 1000, max: 8 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  try {
    await ensureAdminUser();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Admin authentication is not configured." },
      { status: 500 },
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
  const totpCode = body.totpCode?.trim() ?? "";

  const emailRate = await checkRateLimit(`admin-login-email:${email}`, {
    windowMs: 15 * 60 * 1000,
    max: 5,
  });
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
    admin_totp_enabled: boolean;
    admin_totp_secret_encrypted: string | null;
  }>(
    `
      SELECT
        id,
        email,
        password_hash,
        role,
        admin_totp_enabled,
        admin_totp_secret_encrypted
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  const admin = result.rows[0];
  if (!admin || admin.role !== "admin") {
    await logAdminAction(null, "admin_login_failed", ip, req.headers.get("user-agent"), {
      email,
    });
    return NextResponse.json(
      { ok: false, error: "Invalid credentials." },
      { status: 401 },
    );
  }

  const valid = await verifyPassword(password, admin.password_hash);
  if (!valid) {
    await logAdminAction(admin.id, "admin_login_failed", ip, req.headers.get("user-agent"), {
      email,
    });
    return NextResponse.json(
      { ok: false, error: "Invalid credentials." },
      { status: 401 },
    );
  }

  if (admin.admin_totp_enabled) {
    const codeCheck = validateTotpCode(totpCode);
    if (!codeCheck.ok) {
      await logAdminAction(admin.id, "admin_login_mfa_required", ip, req.headers.get("user-agent"), {
        email,
      });
      return NextResponse.json(
        { ok: false, error: "Authenticator code required.", mfaRequired: true },
        { status: 401 },
      );
    }

    if (!admin.admin_totp_secret_encrypted) {
      await logAdminAction(admin.id, "admin_login_mfa_misconfigured", ip, req.headers.get("user-agent"));
      return NextResponse.json(
        { ok: false, error: "MFA is misconfigured. Disable and re-enable MFA." },
        { status: 500 },
      );
    }

    const secret = decryptMfaSecret(admin.admin_totp_secret_encrypted);
    if (!secret || !verifyTotpCode(secret, totpCode)) {
      await logAdminAction(admin.id, "admin_login_mfa_failed", ip, req.headers.get("user-agent"), {
        email,
      });
      return NextResponse.json(
        { ok: false, error: "Invalid authenticator code.", mfaRequired: true },
        { status: 401 },
      );
    }
  }

  const token = await signAuthToken({
    sub: admin.id,
    email: admin.email,
    role: admin.role,
  });

  const response = NextResponse.json({ ok: true });
  setAuthCookie(response, token, "admin");
  clearAuthCookie(response, "user");
  await logAdminAction(admin.id, "admin_login_success", ip, req.headers.get("user-agent"));
  return response;
}
