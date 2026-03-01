export default function Loading() {
  return (
    <div className="home-shell">
      <main className="home-main">
        <section className="home-section search-section">
          <div className="home-container">
            <div className="search-surface">
              <div className="section-head search-head">
                <div className="search-loading-head">
                  <div className="skeleton skeleton-line skeleton-line-sm" />
                  <div className="skeleton skeleton-line skeleton-line-lg" />
                  <div className="skeleton skeleton-line skeleton-line-md" />
                </div>
                <div className="skeleton skeleton-pill" />
              </div>

              <div className="search-bar">
                <div className="search-form search-form-skeleton" aria-hidden="true">
                  <div className="search-field">
                    <div className="skeleton skeleton-icon" />
                    <div className="skeleton skeleton-input" />
                  </div>
                  <div className="skeleton skeleton-button" />
                </div>
              </div>

              <div className="search-chips" aria-hidden="true">
                <div className="skeleton skeleton-chip" />
                <div className="skeleton skeleton-chip" />
                <div className="skeleton skeleton-chip" />
                <div className="skeleton skeleton-chip" />
              </div>
            </div>

            <div className="search-results">
              <div className="search-results-head">
                <div className="skeleton skeleton-line skeleton-line-md" />
                <div className="skeleton skeleton-line skeleton-line-lg" />
              </div>
              <div className="book-grid" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, index) => (
                  <article className="book-card" key={index}>
                    <div className="book-cover skeleton skeleton-cover" />
                    <div className="book-meta">
                      <div className="skeleton skeleton-line skeleton-line-sm" />
                      <div className="skeleton skeleton-line skeleton-line-lg" />
                      <div className="skeleton skeleton-line skeleton-line-md" />
                      <div className="book-foot">
                        <div className="skeleton skeleton-pill" />
                        <div className="skeleton skeleton-pill" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
