"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/hooks/useCart";

const navItems = [
  { label: "Books", href: "/books" },
  { label: "Categories", href: "/categories" },
  { label: "New arrivals", href: "/#new-arrival-notice" },
];

export default function Navbar() {
  const { itemCount } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="home-navbar-wrap">
      <div className="home-container home-navbar">
        <Link href="/" className="brand-mark" aria-label="Bookstore home">
          <span className="brand-mark-dot" aria-hidden="true">
            B
          </span>
          <span className="brand-mark-text">
            <strong>Bookstore</strong>
            <span>Read better every day</span>
          </span>
        </Link>

        <nav className="home-nav-links" aria-label="Primary">
          {navItems.map((item) => (
            <Link key={item.label} href={item.href} className="home-nav-link">
              {item.label}
            </Link>
          ))}
        </nav>


        <div className="home-nav-actions">
          <button
            type="button"
            className="nav-mobile-toggle"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-nav"
            onClick={toggleMenu}
          >
            <span className="sr-only">Toggle navigation</span>
            <svg
              className="nav-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <>
                  <path d="M3 6h18" />
                  <path d="M3 12h18" />
                  <path d="M3 18h18" />
                </>
              )}
            </svg>
          </button>
          <Link href="/search" className="ghost-action">
            <svg
              className="nav-icon"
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
            <span className="ghost-action-label">Search</span>
          </Link>
          <Link href="/profile" className="icon-action" aria-label="User profile">
            <svg
              className="nav-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="7" r="4" />
              <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
            </svg>
          </Link>
          <Link href="/cart" className="cart-action">
            <svg
              className="nav-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M2 3h3l2.7 11.2a2 2 0 0 0 2 1.5h8.3a2 2 0 0 0 1.9-1.4l2-6.3H7.2" />
            </svg>
            <span className="cart-action-label">Cart</span>
            <span className="cart-count" aria-live="polite">
              {itemCount}
            </span>
          </Link>
        </div>
      </div>
      <div
        className={`nav-mobile-backdrop ${isMenuOpen ? "is-open" : ""}`}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <div
        id="mobile-nav"
        className={`nav-mobile-panel ${isMenuOpen ? "is-open" : ""}`}
      >
        <div className="home-container nav-mobile-panel-inner">
          <nav className="nav-mobile-links" aria-label="Mobile">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="nav-mobile-link"
                onClick={closeMenu}
              >
                {item.label}
                <span aria-hidden="true">-&gt;</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
