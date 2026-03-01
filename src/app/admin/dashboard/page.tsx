import Link from "next/link";
import { allBooks, newArrivalBooks, trendingBooks } from "@/data/books";
import { formatCurrency } from "@/lib/formatCurrency";
import { requireAdminSession } from "@/lib/authGuards";

export const dynamic = "force-dynamic";

function getAveragePrice() {
  if (allBooks.length === 0) {
    return 0;
  }
  const total = allBooks.reduce((sum, book) => sum + book.price, 0);
  return Math.round(total / allBooks.length);
}

export default async function AdminDashboardPage() {
  await requireAdminSession();
  const averagePrice = getAveragePrice();
  const recentBooks = allBooks.slice(0, 5);

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <div className="admin-brand">
            <span className="admin-badge">Admin</span>
            <div>
              <p className="admin-title">Bookstore dashboard</p>
              <p className="admin-subtitle">Overview and catalog health.</p>
            </div>
          </div>
          <div className="admin-actions">
            <Link className="admin-button admin-button-secondary" href="/admin/profile">
              Admin profile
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
            <div className="admin-grid">
              <article className="admin-card">
                <p className="admin-card-label">Total books</p>
                <h2>{allBooks.length}</h2>
                <p className="admin-card-meta">Across all categories</p>
              </article>
              <article className="admin-card">
                <p className="admin-card-label">New arrivals</p>
                <h2>{newArrivalBooks.length}</h2>
                <p className="admin-card-meta">Added this month</p>
              </article>
              <article className="admin-card">
                <p className="admin-card-label">Trending list</p>
                <h2>{trendingBooks.length}</h2>
                <p className="admin-card-meta">Featured on the homepage</p>
              </article>
              <article className="admin-card admin-card-accent">
                <p className="admin-card-label">Average price</p>
                <h2>{formatCurrency(averagePrice)}</h2>
                <p className="admin-card-meta">Current catalog average</p>
              </article>
            </div>
          </div>
        </section>

        <section className="admin-section">
          <div className="admin-container admin-split">
            <article className="admin-panel">
              <header>
                <h3>Catalog snapshots</h3>
                <p>Quick pulse of your inventory and assets.</p>
              </header>
              <div className="admin-metrics">
                <div>
                  <strong>6</strong>
                  <span>Categories covered</span>
                </div>
                <div>
                  <strong>92%</strong>
                  <span>Assets tagged</span>
                </div>
                <div>
                  <strong>4.7★</strong>
                  <span>Average rating</span>
                </div>
              </div>
              <div className="admin-panel-actions">
                <button className="admin-button admin-button-secondary" type="button">
                  Review missing assets
                </button>
                <a className="admin-button" href="/api/admin/export?format=csv">
                  Export catalog
                </a>
              </div>
            </article>

            <article className="admin-panel">
              <header>
                <h3>Operations</h3>
                <p>Daily tasks to keep the store healthy.</p>
              </header>
              <ul className="admin-task-list">
                <li>Verify new arrivals and cover art</li>
                <li>Schedule featured picks for next week</li>
                <li>Check pricing consistency and discounts</li>
                <li>Review pending refunds</li>
              </ul>
              <button className="admin-button admin-button-secondary" type="button">
                Open task board
              </button>
            </article>
          </div>
        </section>

        <section className="admin-section">
          <div className="admin-container">
            <article className="admin-panel">
              <header className="admin-panel-head">
                <div>
                  <h3>Recent books</h3>
                  <p>Latest titles in the catalog.</p>
                </div>
                <Link className="admin-link" href="/admin/books">
                  View all books
                </Link>
              </header>
              <div className="admin-table">
                <div className="admin-table-row admin-table-head">
                  <span>Title</span>
                  <span>Category</span>
                  <span>Price</span>
                </div>
                {recentBooks.map((book) => (
                  <div className="admin-table-row" key={book.id}>
                    <span>
                      <strong>{book.title}</strong>
                      <small>by {book.author}</small>
                    </span>
                    <span>{book.category}</span>
                    <span>{formatCurrency(book.price)}</span>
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
