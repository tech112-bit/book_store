"use client";

import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/formatCurrency";
import type { Book } from "@/types/book";

type TrendingBooksProps = {
  books: Book[];
};

export default function TrendingBooks({ books }: TrendingBooksProps) {
  const { addItem } = useCart();
  const featuredBooks = books.slice(0, 3);

  return (
    <section className="home-section" id="trending">
      <div className="home-container">
        <div className="section-head">
          <div>
            <p className="section-kicker">Featured</p>
            <h2 className="section-title">Top picks this week</h2>
          </div>
          <Link href="/books" className="section-link">
            View all
          </Link>
        </div>

        <div className="book-grid">
          {featuredBooks.map((book) => (
            <article className="book-card" key={book.id}>
              <div className="book-cover" style={{ background: book.coverTone }}>
                <span>{book.badge}</span>
              </div>
              <div className="book-meta">
                <p className="book-category">{book.category}</p>
                <h3>
                  <Link href={`/books/${book.id}`} className="book-title-link">
                    {book.title}
                  </Link>
                </h3>
                <p className="book-author">by {book.author}</p>
                <div className="book-foot">
                  <strong>{formatCurrency(book.price)}</strong>
                  <span>{book.rating}★</span>
                </div>
                <div className="book-actions">
                  <Link href={`/books/${book.id}`} className="book-view-link">
                    View details
                  </Link>
                  <button
                    type="button"
                    className="book-add-btn"
                    onClick={() =>
                      addItem({
                        id: book.id,
                        title: book.title,
                        author: book.author,
                        price: book.price,
                        coverTone: book.coverTone,
                      })
                    }
                  >
                    Add to cart
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
