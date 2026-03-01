import { NextResponse } from "next/server";
import { listCatalogBooks } from "@/lib/catalog";
import { normalizeSearchQuery, searchBooks } from "@/lib/search";
import type { Book } from "@/types/book";
import { sanitizeDisplayText } from "@/lib/validation";
import type { SearchBookSnippet, SearchResponse } from "@/types/search";

function toSnippet(book: Book): SearchBookSnippet {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    category: book.category,
    price: book.price,
    rating: book.rating,
    badge: book.badge,
    coverTone: book.coverTone,
  };
}

export async function GET(request: Request) {
  const allBooks = await listCatalogBooks();
  const url = new URL(request.url);
  const rawQuery = url.searchParams.get("q") ?? "";
  const query = normalizeSearchQuery(sanitizeDisplayText(rawQuery, 120));

  if (!query) {
    const payload: SearchResponse = {
      query: "",
      total: 0,
      results: [],
      suggestions: allBooks.map(toSnippet).slice(0, 6),
    };
    return NextResponse.json(payload);
  }

  const matches = searchBooks(allBooks, query);
  const payload: SearchResponse = {
    query,
    total: matches.length,
    results: matches.map(toSnippet).slice(0, 24),
    suggestions: matches.map(toSnippet).slice(0, 6),
  };
  return NextResponse.json(payload);
}
