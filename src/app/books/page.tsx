import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { listCatalogBooks } from "@/lib/catalog";
import { categories } from "@/data/categories";
import { formatCurrency } from "@/lib/formatCurrency";
import { sanitizeDisplayText, sanitizeTextInput, validateBookId } from "@/lib/validation";

export const dynamic = "force-dynamic";

type BooksPageProps = {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const allBooks = await listCatalogBooks();
  const resolvedSearchParams = (await searchParams) ?? {};
  const rawCategory = resolvedSearchParams.category;
  const selectedCategoryValue = Array.isArray(rawCategory) ? rawCategory[0] : rawCategory;
  const selectedCategory = sanitizeDisplayText(selectedCategoryValue ?? "", 80);
  const normalizedCategory = selectedCategory.toLowerCase();

  const visibleBooks = normalizedCategory
    ? allBooks.filter((book) => book.category.toLowerCase() === normalizedCategory)
    : allBooks;

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <section className="home-section">
          <div className="home-container">
            <div className="section-head">
              <div>
                <p className="section-kicker">Catalog</p>
                <h1 className="section-title">
                  {selectedCategory ? `${selectedCategory} books` : "All books"}
                </h1>
                <p className="catalog-meta">
                  {visibleBooks.length} {visibleBooks.length === 1 ? "book" : "books"}
                </p>
              </div>
              {selectedCategory ? (
                <Link href="/books" className="section-link">
                  Clear filter
                </Link>
              ) : null}
            </div>

            <nav className="catalog-filter" aria-label="Filter books by category">
              <Link href="/books" className={`catalog-filter-chip${selectedCategory ? "" : " is-active"}`}>
                All
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/books?category=${encodeURIComponent(category.name)}`}
                  className={`catalog-filter-chip${
                    category.name.toLowerCase() === normalizedCategory ? " is-active" : ""
                  }`}
                >
                  {category.name}
                </Link>
              ))}
            </nav>

            {visibleBooks.length > 0 ? (
              <div className="book-grid book-grid-catalog">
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
            ) : (
              <div className="catalog-empty">
                <p>No books found for this category yet.</p>
                <Link href="/books" className="section-link">
                  View all books
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
