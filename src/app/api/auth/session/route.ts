import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAuthSession();
  return NextResponse.json(
    { ok: true, session },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
