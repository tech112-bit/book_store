import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth";
import { validateCsrf } from "@/lib/csrf";
import { isSameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }
  const csrf = validateCsrf(req);
  if (!csrf.ok) {
    return NextResponse.json({ ok: false, error: csrf.error }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  clearAuthCookie(response);
  return response;
}
