import type { Book } from "@/types/book";

export type SearchBookSnippet = Pick<
  Book,
  "id" | "title" | "author" | "category" | "price" | "rating" | "badge" | "coverTone"
>;

export type SearchResponse = {
  query: string;
  total: number;
  results: SearchBookSnippet[];
  suggestions: SearchBookSnippet[];
};

