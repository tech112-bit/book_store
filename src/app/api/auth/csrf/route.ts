import { NextResponse } from "next/server";
import { createCsrfToken, setCsrfCookie } from "@/lib/csrf";
import { isSameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }

  const token = createCsrfToken();
  const response = NextResponse.json(
    { ok: true, csrfToken: token },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
  setCsrfCookie(response, token);
  return response;
}
