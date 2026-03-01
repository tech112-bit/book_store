"use client";

import Link from "next/link";
import { formatCurrency } from "@/lib/formatCurrency";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";
import type { SearchBookSnippet } from "@/types/search";

type SearchSuggestionsProps = {
  open: boolean;
  query: string;
  suggestions: SearchBookSnippet[];
  isLoading?: boolean;
  error?: string | null;
  onPick?: () => void;
};

export default function SearchSuggestions({
  open,
  query,
  suggestions,
  isLoading = false,
  error = null,
  onPick,
}: SearchSuggestionsProps) {
  if (!open) {
    return null;
  }

  const title = query ? "Suggestions" : "Trending";

  return (
    <div className="search-suggestions" role="listbox" aria-label={title}>
      <div className="search-suggestions-head">
        <p className="search-suggestions-title">{title}</p>
        {isLoading ? <span className="search-suggestions-hint">Searching...</span> : null}
      </div>

      {error ? <p className="search-suggestions-error">{error}</p> : null}

      {suggestions.length > 0 ? (
        <ul className="search-suggestions-list">
          {suggestions.map((book) => {
            const safeBookId = sanitizeTextInput(book.id, 64);
            const bookHref = validateBookId(safeBookId).ok
              ? `/books/${safeBookId}`
              : "/books";

            return (
              <li key={book.id}>
                <Link
                  href={bookHref}
                  className="search-suggestion-item"
                  onMouseDown={(event) => {
                    // Prevent focus loss before navigation.
                    event.preventDefault();
                  }}
                  onClick={() => onPick?.()}
                >
                  <span
                    className="search-suggestion-cover"
                    style={{ background: book.coverTone }}
                    aria-hidden="true"
                  />
                  <span className="search-suggestion-body">
                    <span className="search-suggestion-name">{book.title}</span>
                    <span className="search-suggestion-meta">
                      {book.author} · {book.category}
                    </span>
                  </span>
                  <span className="search-suggestion-price">{formatCurrency(book.price)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : query && !isLoading ? (
        <p className="search-suggestions-empty">No matches yet. Try a different keyword.</p>
      ) : null}
    </div>
  );
}
