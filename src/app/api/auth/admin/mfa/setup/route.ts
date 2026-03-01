import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { validateCsrf } from "@/lib/csrf";
import { query } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { buildTotpUri, encryptMfaSecret, generateMfaSecret } from "@/lib/mfa";

export const runtime = "nodejs";

type AdminMfaRow = {
  email: string;
  admin_totp_enabled: boolean;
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
  const rate = await checkRateLimit(`admin-mfa-setup:${session.sub}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 6,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  const result = await query<AdminMfaRow>(
    "SELECT email, admin_totp_enabled FROM users WHERE id = $1 AND role = 'admin' LIMIT 1",
    [session.sub],
  );
  const admin = result.rows[0];
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }
  if (admin.admin_totp_enabled) {
    return NextResponse.json(
      { ok: false, error: "MFA is already enabled." },
      { status: 409 },
    );
  }

  const secret = generateMfaSecret();
  const encryptedSecret = encryptMfaSecret(secret);
  const otpAuthUri = buildTotpUri(secret, admin.email);

  await query(
    `
      UPDATE users
      SET admin_totp_temp_secret_encrypted = $1
      WHERE id = $2 AND role = 'admin'
    `,
    [encryptedSecret, session.sub],
  );

  await logAdminAction(session.sub, "admin_mfa_setup_started", ip, req.headers.get("user-agent"));

  return NextResponse.json({
    ok: true,
    secret,
    otpAuthUri,
  });
}
