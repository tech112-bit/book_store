import "server-only";
import type { Book } from "@/types/book";
import { query } from "@/lib/db";

type CatalogBookRow = {
  id: string;
  title: string;
  author: string;
  category: string | null;
  price: string | number;
  rating: string | number;
  badge: string | null;
  coverTone: string;
  description: string | null;
  pdfUrl: string | null;
  details: unknown;
  highlights: string[] | null;
  chapters: string[] | null;
  authorBio: string | null;
  createdAt: string;
};

function toNumber(value: string | number) {
  if (typeof value === "number") {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toBook(row: CatalogBookRow): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    category: row.category ?? "Uncategorized",
    price: toNumber(row.price),
    rating: toNumber(row.rating),
    badge: row.badge ?? undefined,
    coverTone: row.coverTone,
    description: row.description ?? undefined,
    pdfUrl: row.pdfUrl ?? undefined,
    details: row.details && typeof row.details === "object" ? (row.details as Book["details"]) : undefined,
    highlights: Array.isArray(row.highlights) ? row.highlights : undefined,
    chapters: Array.isArray(row.chapters) ? row.chapters : undefined,
    authorBio: row.authorBio ?? undefined,
  };
}

export async function listCatalogBooks() {
  const result = await query<CatalogBookRow>(
    `
      SELECT
        id,
        title,
        author,
        category_name AS category,
        price,
        rating,
        badge,
        cover_tone AS "coverTone",
        description,
        pdf_url AS "pdfUrl",
        details,
        highlights,
        chapters,
        author_bio AS "authorBio",
        created_at AS "createdAt"
      FROM books
      WHERE is_published = true
      ORDER BY created_at DESC, title ASC
    `,
  );

  return result.rows.map(toBook);
}

export async function getCatalogBookById(bookId: string) {
  const result = await query<CatalogBookRow>(
    `
      SELECT
        id,
        title,
        author,
        category_name AS category,
        price,
        rating,
        badge,
        cover_tone AS "coverTone",
        description,
        pdf_url AS "pdfUrl",
        details,
        highlights,
        chapters,
        author_bio AS "authorBio",
        created_at AS "createdAt"
      FROM books
      WHERE id = $1 AND is_published = true
      LIMIT 1
    `,
    [bookId],
  );

  const row = result.rows[0];
  return row ? toBook(row) : null;
}
