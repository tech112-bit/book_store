import { NextResponse } from "next/server";
import { getAuthSession, hashPassword, verifyPassword } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { query } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isJsonContentType, isSameOrigin } from "@/lib/security";
import { validatePassword } from "@/lib/validation";

export const runtime = "nodejs";

type ChangePasswordPayload = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

type PasswordRow = {
  password_hash: string;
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

  const session = await getAuthSession("user");
  if (session?.role !== "user" || !session.sub) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`change-password:${session.sub}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 8,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  let body: ChangePasswordPayload;
  try {
    body = (await req.json()) as ChangePasswordPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const currentPassword = body.currentPassword?.trim() ?? "";
  const newPassword = body.newPassword?.trim() ?? "";
  const confirmPassword = body.confirmPassword?.trim() ?? "";

  if (!currentPassword) {
    return NextResponse.json(
      { ok: false, error: "Current password is required." },
      { status: 400 },
    );
  }

  const newPasswordCheck = validatePassword(newPassword);
  if (!newPasswordCheck.ok) {
    return NextResponse.json({ ok: false, error: newPasswordCheck.error }, { status: 400 });
  }

  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { ok: false, error: "New password and confirmation do not match." },
      { status: 400 },
    );
  }

  if (currentPassword === newPassword) {
    return NextResponse.json(
      { ok: false, error: "New password must be different from current password." },
      { status: 400 },
    );
  }

  const result = await query<PasswordRow>(
    "SELECT password_hash FROM users WHERE id = $1 AND role = 'user' LIMIT 1",
    [session.sub],
  );

  const user = result.rows[0];
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const validCurrent = await verifyPassword(currentPassword, user.password_hash);
  if (!validCurrent) {
    return NextResponse.json(
      { ok: false, error: "Current password is incorrect." },
      { status: 401 },
    );
  }

  const newPasswordHash = await hashPassword(newPassword);
  await query("UPDATE users SET password_hash = $1 WHERE id = $2 AND role = 'user'", [
    newPasswordHash,
    session.sub,
  ]);

  return NextResponse.json({ ok: true });
}
