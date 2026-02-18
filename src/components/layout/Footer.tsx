import Link from "next/link";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="home-footer">
      <div className="home-container footer-minimal">
        <p className="footer-brand">Bookstore</p>
        <nav className="footer-minimal-links" aria-label="Footer links">
          <Link href="/books">Books</Link>
          <Link href="/categories">Categories</Link>
          <Link href="/search">Search</Link>
          <Link href="/cart">Cart</Link>
        </nav>
      </div>
      <div className="home-container footer-bottom">
        <p>© {currentYear} Bookstore. All rights reserved.</p>
      </div>
    </footer>
  );
}
