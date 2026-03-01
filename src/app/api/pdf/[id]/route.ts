import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCatalogBookById } from "@/lib/catalog";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/security";
import { validateBookId } from "@/lib/validation";
import { getAuthSession } from "@/lib/auth";
import { parsePdfAccessToken, PDF_ACCESS_COOKIE } from "@/lib/pdfAccess";
const PDF_STORAGE_ROOT = path.join(process.cwd(), "storage", "pdfs");

function getCookieValue(req: Request, cookieName: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) {
    return null;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [key, ...rest] = pair.trim().split("=");
    if (key === cookieName) {
      return rest.join("=");
    }
  }

  return null;
}

function resolvePdfPath(pdfFileName: string): string | null {
  if (!pdfFileName.toLowerCase().endsWith(".pdf")) {
    return null;
  }
  const normalized = path.normalize(pdfFileName).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.join(PDF_STORAGE_ROOT, normalized);

  if (!fullPath.startsWith(PDF_STORAGE_ROOT)) {
    return null;
  }

  return fullPath;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`pdf:${ip}`, { windowMs: 60 * 1000, max: 120 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  const session = await getAuthSession("user");
  if (!session || session.role !== "user") {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!validateBookId(id).ok) {
    return NextResponse.json({ ok: false, error: "Invalid book id." }, { status: 400 });
  }
  const book = await getCatalogBookById(id);

  if (!book || !book.pdfUrl) {
    return NextResponse.json({ ok: false, error: "PDF not found." }, { status: 404 });
  }

  const purchasedIds = parsePdfAccessToken(
    getCookieValue(req, PDF_ACCESS_COOKIE),
    session.sub,
  );
  if (!purchasedIds.includes(id)) {
    return NextResponse.json(
      { ok: false, error: "Please complete checkout to view this PDF." },
      { status: 403 },
    );
  }

  const filePath = resolvePdfPath(book.pdfUrl);
  if (!filePath) {
    return NextResponse.json({ ok: false, error: "Invalid PDF path." }, { status: 400 });
  }

  try {
    const fileBuffer = await fs.readFile(filePath);
    const fileName = path.basename(filePath).replace(/["\r\n\\]/g, "_");
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "PDF file is missing." }, { status: 404 });
  }
}
