"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useCart } from "@/hooks/useCart";
import { fetchCsrfToken } from "@/lib/clientSecurity";
import { formatCurrency } from "@/lib/formatCurrency";
import { markBooksAsPurchased } from "@/lib/purchases";
import {
  normalizeEmail,
  sanitizeDisplayText,
  sanitizeTextInput,
  validateBookId,
  validateEmail,
} from "@/lib/validation";
import type { CheckoutResponseBody } from "@/types/order";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (items.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    const safeName = sanitizeDisplayText(name, 120);
    const safeEmail = normalizeEmail(sanitizeTextInput(email, 255));

    if (safeName.length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (!validateEmail(safeEmail).ok) {
      setErrorMessage("Please enter a valid email.");
      return;
    }

    const safeItems = items
      .map((item) => {
        const safeId = sanitizeTextInput(item.id, 64);
        return {
          id: safeId,
          title: sanitizeDisplayText(item.title, 200),
          price: item.price,
          quantity: item.quantity,
        };
      })
      .filter((item) => validateBookId(item.id).ok && item.title.length > 0);

    if (safeItems.length === 0 || safeItems.length !== items.length) {
      setErrorMessage("Your cart has invalid items. Please refresh and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const csrfToken = await fetchCsrfToken();
      const response = await fetch("/api/checkout", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          customer: {
            name: safeName,
            email: safeEmail,
          },
          items: safeItems,
        }),
      });

      const payload = (await response.json()) as CheckoutResponseBody;

      if (!response.ok || !payload.ok || !payload.orderId) {
        setErrorMessage(payload.error ?? "Checkout failed. Try again.");
        return;
      }

      markBooksAsPurchased(payload.purchasedBookIds ?? []);
      clearCart();

      const safeOrderId = sanitizeTextInput(payload.orderId, 120);
      const firstBookIdRaw = payload.purchasedBookIds?.[0];
      const firstBookId = firstBookIdRaw
        ? sanitizeTextInput(firstBookIdRaw, 64)
        : "";
      const query = new URLSearchParams({
        orderId: safeOrderId,
      });
      if (firstBookId && validateBookId(firstBookId).ok) {
        query.set("bookId", firstBookId);
      }

      router.push(`/order-success?${query.toString()}`);
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <section className="home-section">
          <div className="home-container checkout-layout">
            <div className="section-head">
              <div>
                <p className="section-kicker">Checkout</p>
                <h1 className="section-title">Complete your purchase</h1>
              </div>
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
              <div className="checkout-grid">
                <article className="checkout-card">
                  <h2>Customer details</h2>
                  <form className="checkout-form" onSubmit={handleSubmit}>
                    <label className="checkout-field">
                      <span>Full name</span>
                      <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        required
                      />
                    </label>

                    <label className="checkout-field">
                      <span>Email</span>
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                      />
                    </label>

                    <p className="checkout-note">
                      This is a demo payment flow. PDF access unlocks immediately
                      after successful checkout.
                    </p>

                    {errorMessage ? (
                      <p className="checkout-error">{errorMessage}</p>
                    ) : null}

                    <button
                      type="submit"
                      className="book-add-btn checkout-submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Processing..." : "Pay and unlock PDF"}
                    </button>
                  </form>
                </article>

                <article className="checkout-card">
                  <h2>Order summary</h2>
                  <div className="checkout-summary">
                    {items.map((item) => (
                      <div className="checkout-summary-row" key={item.id}>
                        <div>
                          <strong>{item.title}</strong>
                          <span>Qty {item.quantity}</span>
                        </div>
                        <p>{formatCurrency(item.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>

                  <div className="checkout-total">
                    <span>{totalItems} item(s)</span>
                    <strong>{formatCurrency(subtotal)}</strong>
                  </div>
                </article>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
