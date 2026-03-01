"use client";

import Link from "next/link";
import { newArrivalBooks } from "@/data/books";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/formatCurrency";

export default function NewArrivals() {
  const { addItem } = useCart();
  const items = newArrivalBooks.slice(0, 3);

  return (
    <section className="home-section" id="new-arrivals">
      <div className="home-container">
        <div className="section-head">
          <div>
            <p className="section-kicker">New arrivals</p>
            <h2 className="section-title">Fresh releases</h2>
          </div>
          <Link href="/books" className="section-link">
            See all
          </Link>
        </div>

        <div className="arrival-grid-modern">
          {items.map((book) => (
            <article className="arrival-item" key={book.id}>
              <div className="arrival-item-cover" style={{ background: book.coverTone }}>
                <span className="arrival-item-badge">{book.badge}</span>
              </div>
              <div className="arrival-item-body">
                <p className="arrival-item-top">{book.category}</p>
                <h3>{book.title}</h3>
                <span className="arrival-item-author">{book.author}</span>
                <div className="arrival-item-foot">
                  <strong>{formatCurrency(book.price)}</strong>
                  <Link href={`/books/${book.id}`}>View details</Link>
                </div>
                <button
                  type="button"
                  className="arrival-item-add"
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
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
