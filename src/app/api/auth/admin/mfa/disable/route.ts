import { NextResponse } from "next/server";
import { getAuthSession, verifyPassword } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { validateCsrf } from "@/lib/csrf";
import { query } from "@/lib/db";
import { decryptMfaSecret, verifyTotpCode } from "@/lib/mfa";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { validatePassword, validateTotpCode } from "@/lib/validation";

export const runtime = "nodejs";

type DisableMfaPayload = {
  password?: string;
  code?: string;
};

type AdminDisableRow = {
  password_hash: string;
  admin_totp_enabled: boolean;
  admin_totp_secret_encrypted: string | null;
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

  const session = await getAuthSession("admin");
  if (session?.role !== "admin" || !session.sub) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`admin-mfa-disable:${session.sub}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 8,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: DisableMfaPayload;
  try {
    body = (await req.json()) as DisableMfaPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const password = body.password?.trim() ?? "";
  const code = body.code?.trim() ?? "";
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.ok) {
    return NextResponse.json({ ok: false, error: passwordCheck.error }, { status: 400 });
  }
  const codeCheck = validateTotpCode(code);
  if (!codeCheck.ok) {
    return NextResponse.json({ ok: false, error: codeCheck.error }, { status: 400 });
  }

  const result = await query<AdminDisableRow>(
    `
      SELECT password_hash, admin_totp_enabled, admin_totp_secret_encrypted
      FROM users
      WHERE id = $1 AND role = 'admin'
      LIMIT 1
    `,
    [session.sub],
  );
  const admin = result.rows[0];
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }
  if (!admin.admin_totp_enabled || !admin.admin_totp_secret_encrypted) {
    return NextResponse.json(
      { ok: false, error: "MFA is already disabled." },
      { status: 400 },
    );
  }

  const validPassword = await verifyPassword(password, admin.password_hash);
  if (!validPassword) {
    await logAdminAction(session.sub, "admin_mfa_disable_failed", ip, req.headers.get("user-agent"));
    return NextResponse.json(
      { ok: false, error: "Password is incorrect." },
      { status: 401 },
    );
  }

  const secret = decryptMfaSecret(admin.admin_totp_secret_encrypted);
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "MFA secret is invalid." },
      { status: 500 },
    );
  }

  if (!verifyTotpCode(secret, code)) {
    await logAdminAction(session.sub, "admin_mfa_disable_failed", ip, req.headers.get("user-agent"));
    return NextResponse.json(
      { ok: false, error: "Invalid authenticator code." },
      { status: 401 },
    );
  }

  await query(
    `
      UPDATE users
      SET
        admin_totp_enabled = false,
        admin_totp_secret_encrypted = NULL,
        admin_totp_temp_secret_encrypted = NULL
      WHERE id = $1 AND role = 'admin'
    `,
    [session.sub],
  );

  await logAdminAction(session.sub, "admin_mfa_disabled", ip, req.headers.get("user-agent"));
  return NextResponse.json({ ok: true });
}
