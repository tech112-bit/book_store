import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="hero-section">
      <div className="home-container hero-surface">
        <div className="hero-layout hero-layout-simple">
          <div className="hero-content hero-content-simple">
            <p className="hero-eyebrow">Modern online bookstore</p>
            <h1 className="hero-title">Find your next favorite book in seconds.</h1>
            <p className="hero-copy">
              Clean design, fast search, and a smooth checkout experience.
            </p>

            <form className="hero-search" action="/search">
              <input
                type="search"
                name="q"
                placeholder="Search by title, author, or category"
                aria-label="Search books"
              />
              <button type="submit">Search</button>
            </form>

            <div className="hero-cta">
              <Link href="/books" className="btn-primary">
                Browse catalog
              </Link>
              <Link href="/search" className="btn-secondary">
                Find a book
              </Link>
            </div>

            <div className="hero-highlights" aria-label="Store highlights">
              <span className="highlight-pill">Fast search</span>
              <span className="highlight-pill">Secure checkout</span>
              <span className="highlight-pill">Curated picks</span>
            </div>

            <div className="hero-stats-inline" aria-label="Bookstore quick stats">
              <article className="stat-inline">
                <p>500+</p>
                <span>Books available</span>
              </article>
              <article className="stat-inline">
                <p>24/7</p>
                <span>Instant access</span>
              </article>
              <article className="stat-inline">
                <p>4.8★</p>
                <span>Reader satisfaction</span>
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
