import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { listCatalogBooks } from "@/lib/catalog";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isSameOrigin } from "@/lib/security";

export const runtime = "nodejs";

function escapeCsv(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function buildCsv(books: Awaited<ReturnType<typeof listCatalogBooks>>) {
  const header = [
    "id",
    "title",
    "author",
    "category",
    "price",
    "rating",
    "badge",
    "coverTone",
    "description",
    "pdfUrl",
    "details",
    "highlights",
    "chapters",
    "authorBio",
  ];

  const rows = books.map((book) => [
    book.id,
    book.title,
    book.author,
    book.category,
    book.price,
    book.rating,
    book.badge ?? "",
    book.coverTone,
    book.description ?? "",
    book.pdfUrl ?? "",
    book.details ? JSON.stringify(book.details) : "",
    book.highlights ? JSON.stringify(book.highlights) : "",
    book.chapters ? JSON.stringify(book.chapters) : "",
    book.authorBio ?? "",
  ]);

  return [
    header.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");
}

export async function GET(req: Request) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403 });
  }

  const allBooks = await listCatalogBooks();
  const session = await getAuthSession("admin");
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`admin-export:${ip}`, { windowMs: 5 * 60 * 1000, max: 20 });
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many exports. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format")?.toLowerCase() ?? "csv";
  const date = new Date().toISOString().slice(0, 10);

  if (format !== "csv" && format !== "json") {
    return NextResponse.json({ ok: false, error: "Invalid export format." }, { status: 400 });
  }

  if (format === "json") {
    await logAdminAction(session.sub, "admin_export_json", ip, req.headers.get("user-agent"));
    return NextResponse.json(allBooks, {
      headers: {
        "Content-Disposition": `attachment; filename="bookstore-catalog-${date}.json"`,
      },
    });
  }

  const csv = buildCsv(allBooks);
  await logAdminAction(session.sub, "admin_export_csv", ip, req.headers.get("user-agent"));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookstore-catalog-${date}.csv"`,
    },
  });
}
