"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeSearchQuery } from "@/lib/search";
import { sanitizeDisplayText } from "@/lib/validation";
import { useSearch } from "@/hooks/useSearch";
import SearchSuggestions from "@/components/search/SearchSuggestions";

type SearchBarProps = {
  defaultQuery?: string;
  autoFocus?: boolean;
};

export default function SearchBar({ defaultQuery = "", autoFocus = false }: SearchBarProps) {
  const router = useRouter();

  const [value, setValue] = useState(sanitizeDisplayText(defaultQuery, 120));
  const [open, setOpen] = useState(false);

  const normalizedValue = useMemo(
    () => normalizeSearchQuery(sanitizeDisplayText(value, 120)),
    [value],
  );
  const { suggestions, isLoading, error } = useSearch(normalizedValue, {
    enabled: open,
    debounceMs: 160,
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (!rootRef.current) return;
      if (!rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  useEffect(() => {
    setValue(sanitizeDisplayText(defaultQuery, 120));
  }, [defaultQuery]);

  const submit = () => {
    const q = normalizeSearchQuery(sanitizeDisplayText(value, 120));
    const href = q ? `/search?q=${encodeURIComponent(q)}` : "/search";
    setOpen(false);
    router.push(href);
  };

  return (
    <div className="search-bar" ref={rootRef}>
      <form
        className="search-form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="search-field">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>

          <input
            ref={inputRef}
            type="search"
            name="q"
            value={value}
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder="Search by title, author, or category"
            aria-label="Search books"
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                inputRef.current?.blur();
              }
            }}
            onChange={(event) => {
              setValue(sanitizeDisplayText(event.target.value, 120));
              setOpen(true);
            }}
          />

          {normalizedValue ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setValue("");
                setOpen(true);
                inputRef.current?.focus();
              }}
            >
              Clear
            </button>
          ) : null}
        </div>

        <button type="submit" className="search-submit">
          Search
        </button>
      </form>

      <SearchSuggestions
        open={open}
        query={normalizedValue}
        suggestions={suggestions}
        isLoading={isLoading}
        error={error}
        onPick={() => setOpen(false)}
      />
    </div>
  );
}
