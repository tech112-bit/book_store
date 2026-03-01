"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeSearchQuery } from "@/lib/search";
import { sanitizeDisplayText } from "@/lib/validation";
import type { SearchBookSnippet, SearchResponse } from "@/types/search";

export type UseSearchOptions = {
  enabled?: boolean;
  debounceMs?: number;
};

export type UseSearchResult = {
  query: string;
  suggestions: SearchBookSnippet[];
  isLoading: boolean;
  error: string | null;
};

export function useSearch(rawQuery: string, options: UseSearchOptions = {}): UseSearchResult {
  const { enabled = true, debounceMs = 160 } = options;
  const query = useMemo(
    () => normalizeSearchQuery(sanitizeDisplayText(rawQuery, 120)),
    [rawQuery],
  );

  const [suggestions, setSuggestions] = useState<SearchBookSnippet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastCompletedQuery = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      const run = async () => {
        if (lastCompletedQuery.current === query) {
          return;
        }

        setIsLoading(true);
        setError(null);

        try {
          const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error(`Search failed (${response.status})`);
          }

          const payload = (await response.json()) as SearchResponse;
          setSuggestions(Array.isArray(payload.suggestions) ? payload.suggestions : []);
          lastCompletedQuery.current = query;
        } catch (err) {
          if ((err as Error).name === "AbortError") {
            return;
          }

          setSuggestions([]);
          setError(err instanceof Error ? err.message : "Search failed");
        } finally {
          setIsLoading(false);
        }
      };

      void run();
    }, Math.max(0, Math.floor(debounceMs)));

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, debounceMs, query]);

  return {
    query,
    suggestions,
    isLoading,
    error,
  };
}
