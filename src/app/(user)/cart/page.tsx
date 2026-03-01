"use client";

import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/formatCurrency";

export default function CartPage() {
  const { items, itemCount, subtotal, setItemQuantity, removeItem, clearCart } =
    useCart();

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <section className="home-section">
          <div className="home-container">
            <div className="section-head">
              <div>
                <p className="section-kicker">Your cart</p>
                <h1 className="section-title">Review items before checkout</h1>
              </div>
              {items.length > 0 ? (
                <button
                  type="button"
                  className="book-view-link"
                  onClick={clearCart}
                >
                  Clear cart
                </button>
              ) : null}
            </div>

            {items.length === 0 ? (
              <article className="category-card">
                <p className="book-author">Your cart is empty.</p>
                <div className="book-actions">
                  <Link href="/books" className="book-view-link">
                    Browse books
                  </Link>
                </div>
              </article>
            ) : (
              <div className="arrival-grid">
                {items.map((item) => (
                  <article className="arrival-card" key={item.id}>
                    <div
                      className="arrival-cover"
                      style={{ background: item.coverTone }}
                    />
                    <div className="arrival-meta">
                      <p>{item.author}</p>
                      <h3>{item.title}</h3>
                      <div className="arrival-foot">
                        <strong>{formatCurrency(item.price)}</strong>
                        <button
                          type="button"
                          className="book-view-link"
                          onClick={() => removeItem(item.id)}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="book-actions">
                        <button
                          type="button"
                          className="book-view-link"
                          onClick={() =>
                            setItemQuantity(item.id, Math.max(1, item.quantity - 1))
                          }
                        >
                          -
                        </button>
                        <span className="book-author">Qty {item.quantity}</span>
                        <button
                          type="button"
                          className="book-view-link"
                          onClick={() => setItemQuantity(item.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <article className="category-card" style={{ marginTop: "1rem" }}>
              <p className="book-author">{itemCount} item(s)</p>
              <h3 style={{ margin: "0.35rem 0 0" }}>
                Subtotal: {formatCurrency(subtotal)}
              </h3>
              <div className="book-actions">
                <Link href="/checkout" className="book-add-btn">
                  Continue to checkout
                </Link>
              </div>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
