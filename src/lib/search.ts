import type { Book } from "@/types/book";

export type SearchBooksOptions = {
  limit?: number;
};

export function normalizeSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function tokenizeQuery(query: string) {
  return normalizeSearchQuery(query)
    .toLowerCase()
    .split(" ")
    .filter(Boolean);
}

function includesToken(haystack: string, token: string) {
  return haystack.includes(token);
}

function startsWithToken(haystack: string, token: string) {
  return haystack.startsWith(token);
}

function scoreBook(book: Book, query: string, tokens: string[]) {
  const title = book.title.toLowerCase();
  const author = book.author.toLowerCase();
  const category = book.category.toLowerCase();

  const full = query.toLowerCase();
  let score = 0;

  if (full.length > 0) {
    if (startsWithToken(title, full)) score += 12;
    else if (includesToken(title, full)) score += 8;

    if (startsWithToken(author, full)) score += 10;
    else if (includesToken(author, full)) score += 6;

    if (startsWithToken(category, full)) score += 7;
    else if (includesToken(category, full)) score += 4;
  }

  for (const token of tokens) {
    if (token.length === 0) continue;

    if (startsWithToken(title, token)) score += 6;
    else if (includesToken(title, token)) score += 3;

    if (startsWithToken(author, token)) score += 5;
    else if (includesToken(author, token)) score += 2;

    if (startsWithToken(category, token)) score += 3;
    else if (includesToken(category, token)) score += 1;
  }

  return score;
}

export function searchBooks(books: Book[], query: string, options: SearchBooksOptions = {}) {
  const normalized = normalizeSearchQuery(query);
  const tokens = tokenizeQuery(normalized);

  if (!normalized) {
    return [];
  }

  const scored = books
    .map((book) => ({
      book,
      score: scoreBook(book, normalized, tokens),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.book.rating !== a.book.rating) return b.book.rating - a.book.rating;
      return a.book.title.localeCompare(b.book.title);
    })
    .map((item) => item.book);

  const limit = options.limit;
  if (typeof limit === "number" && Number.isFinite(limit) && limit > 0) {
    return scored.slice(0, Math.floor(limit));
  }

  return scored;
}

