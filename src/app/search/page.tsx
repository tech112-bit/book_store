import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import SearchBar from "@/components/search/SearchBar";
import { categories } from "@/data/categories";
import { listCatalogBooks } from "@/lib/catalog";
import { formatCurrency } from "@/lib/formatCurrency";
import { normalizeSearchQuery, searchBooks } from "@/lib/search";
import { sanitizeDisplayText, sanitizeTextInput, validateBookId } from "@/lib/validation";

export const dynamic = "force-dynamic";

type SearchPageProps = {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const allBooks = await listCatalogBooks();
  const resolvedSearchParams = (await searchParams) ?? {};
  const rawQuery = resolvedSearchParams.q;
  const queryValue = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery ?? "";
  const query = normalizeSearchQuery(sanitizeDisplayText(queryValue, 120));

  const matches = query ? searchBooks(allBooks, query) : [];
  const visibleBooks = query ? matches : allBooks.slice(0, 6);

  const title = query ? `Results for "${query}"` : "Search the catalog";
  const meta = query
    ? `${matches.length} ${matches.length === 1 ? "match" : "matches"}`
    : "Try a title, author, or category.";

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <section className="home-section search-section">
          <div className="home-container">
            <div className="search-surface">
              <div className="section-head search-head">
                <div>
                  <p className="section-kicker">Search</p>
                  <h1 className="section-title">{title}</h1>
                  <p className="catalog-meta">{meta}</p>
                </div>
                {query ? (
                  <Link href="/search" className="section-link">
                    Clear search
                  </Link>
                ) : (
                  <Link href="/books" className="section-link">
                    Browse catalog
                  </Link>
                )}
              </div>

              <SearchBar defaultQuery={query} autoFocus={!query} />

              <nav className="search-chips" aria-label="Quick category searches">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/search?q=${encodeURIComponent(category.name)}`}
                    className="catalog-filter-chip"
                  >
                    {category.name}
                  </Link>
                ))}
              </nav>
            </div>

            {query && matches.length === 0 ? (
              <div className="catalog-empty search-empty">
                <p>
                  No books match &quot;{query}&quot; yet. Try a category chip above.
                </p>
                <Link href="/books" className="section-link">
                  View all books
                </Link>
              </div>
            ) : null}

            {visibleBooks.length > 0 ? (
              <div className="search-results">
                <div className="search-results-head">
                  <h2 className="search-results-title">{query ? "Matches" : "Trending now"}</h2>
                  <p className="search-results-subtitle">
                    {query ? "Refine your keywords or jump straight to a book." : "Popular picks to get you started."}
                  </p>
                </div>

                <div className="book-grid">
                  {visibleBooks.map((book) => {
                    const safeBookId = sanitizeTextInput(book.id, 64);
                    const bookHref = validateBookId(safeBookId).ok
                      ? `/books/${safeBookId}`
                      : "/books";

                    return (
                      <article className="book-card" key={book.id}>
                        <div className="book-cover" style={{ background: book.coverTone }}>
                          <span>{book.badge ?? "Book"}</span>
                        </div>
                        <div className="book-meta">
                          <p className="book-category">{book.category}</p>
                          <h3>
                            <Link href={bookHref} className="book-title-link">
                              {book.title}
                            </Link>
                          </h3>
                          <p className="book-author">by {book.author}</p>
                          <div className="book-foot">
                            <strong>{formatCurrency(book.price)}</strong>
                            <Link href={bookHref} className="book-view-link">
                              View details
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
