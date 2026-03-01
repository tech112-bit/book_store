import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { validateCsrf } from "@/lib/csrf";
import { query } from "@/lib/db";
import { decryptMfaSecret, verifyTotpCode } from "@/lib/mfa";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { validateTotpCode } from "@/lib/validation";

export const runtime = "nodejs";

type EnableMfaPayload = {
  code?: string;
};

type AdminMfaEnableRow = {
  admin_totp_temp_secret_encrypted: string | null;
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
  const rate = await checkRateLimit(`admin-mfa-enable:${session.sub}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 10,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: EnableMfaPayload;
  try {
    body = (await req.json()) as EnableMfaPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const code = body.code?.trim() ?? "";
  const codeCheck = validateTotpCode(code);
  if (!codeCheck.ok) {
    return NextResponse.json({ ok: false, error: codeCheck.error }, { status: 400 });
  }

  const result = await query<AdminMfaEnableRow>(
    `
      SELECT admin_totp_temp_secret_encrypted
      FROM users
      WHERE id = $1 AND role = 'admin'
      LIMIT 1
    `,
    [session.sub],
  );
  const admin = result.rows[0];
  const tempEncrypted = admin?.admin_totp_temp_secret_encrypted ?? null;
  if (!tempEncrypted) {
    return NextResponse.json(
      { ok: false, error: "MFA setup has not started. Generate a new setup secret first." },
      { status: 400 },
    );
  }

  const secret = decryptMfaSecret(tempEncrypted);
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "MFA setup is corrupted. Start setup again." },
      { status: 500 },
    );
  }

  if (!verifyTotpCode(secret, code)) {
    await logAdminAction(session.sub, "admin_mfa_enable_failed", ip, req.headers.get("user-agent"));
    return NextResponse.json(
      { ok: false, error: "Invalid authenticator code." },
      { status: 401 },
    );
  }

  await query(
    `
      UPDATE users
      SET
        admin_totp_enabled = true,
        admin_totp_secret_encrypted = admin_totp_temp_secret_encrypted,
        admin_totp_temp_secret_encrypted = NULL
      WHERE id = $1 AND role = 'admin'
    `,
    [session.sub],
  );

  await logAdminAction(session.sub, "admin_mfa_enabled", ip, req.headers.get("user-agent"));
  return NextResponse.json({ ok: true });
}
