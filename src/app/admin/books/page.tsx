import Link from "next/link";
import { allBooks } from "@/data/books";
import { formatCurrency } from "@/lib/formatCurrency";

export default function AdminBooksPage() {
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <div className="admin-brand">
            <span className="admin-badge">Admin</span>
            <div>
              <p className="admin-title">Books</p>
              <p className="admin-subtitle">All uploaded books in the catalog.</p>
            </div>
          </div>
          <div className="admin-actions">
            <Link className="admin-button admin-button-secondary" href="/admin/dashboard">
              Back to dashboard
            </Link>
            <Link className="admin-button" href="/admin/books/new">
              Create new book
            </Link>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <section className="admin-section">
          <div className="admin-container">
            <article className="admin-panel">
              <header className="admin-panel-head">
                <div>
                  <h3>Catalog</h3>
                  <p>{allBooks.length} total books</p>
                </div>
              </header>
              <div className="admin-table admin-table--wide">
                <div className="admin-table-row admin-table-head">
                  <span>Title</span>
                  <span>Category</span>
                  <span>Price</span>
                  <span>Rating</span>
                </div>
                {allBooks.map((book) => (
                  <div className="admin-table-row" key={book.id}>
                    <span>
                      <strong>{book.title}</strong>
                      <small>by {book.author}</small>
                    </span>
                    <span>{book.category}</span>
                    <span>{formatCurrency(book.price)}</span>
                    <span>{book.rating}★</span>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
