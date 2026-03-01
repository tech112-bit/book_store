"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/hooks/useCart";
import { usePurchases } from "@/hooks/usePurchases";
import { formatCurrency } from "@/lib/formatCurrency";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";
import type { Book } from "@/types/book";

interface BookDetailsClientProps {
  book: Book;
  relatedBooks: Book[];
}

export default function BookDetailsClient({
  book,
  relatedBooks,
}: BookDetailsClientProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const { hasPurchased } = usePurchases();
  const safeBookId = sanitizeTextInput(book.id, 64);
  const validBookId = validateBookId(safeBookId).ok ? safeBookId : null;
  const purchased = validBookId ? hasPurchased(validBookId) : false;
  const pdfUrl = validBookId ? `/api/pdf/${validBookId}` : "";
  const details = book.details ?? {
    format: "PDF",
    pages: 240,
    language: "English",
    publisher: "Bookstore Press",
    publishDate: "2024",
    isbn: "978-1-000000-00-0",
    fileSize: "5.2 MB",
  };
  const highlights =
    book.highlights ?? [
      "Instant PDF access after purchase.",
      "Curated reading experience for modern readers.",
      "Built for focused, distraction-free reading.",
    ];
  const chapters =
    book.chapters ?? [
      "Chapter 1: The Opening",
      "Chapter 2: The Core Idea",
      "Chapter 3: The Turning Point",
      "Chapter 4: The Big Lesson",
      "Chapter 5: The Next Chapter",
    ];
  const authorBio =
    book.authorBio ??
    `${book.author} writes thoughtful books that blend clarity with warmth. Their work focuses on practical takeaways and lasting impact.`;
  const specItems = [
    { label: "Format", value: details.format },
    { label: "Pages", value: `${details.pages} pages` },
    { label: "Language", value: details.language },
    { label: "Publisher", value: details.publisher },
    { label: "Published", value: details.publishDate },
    { label: "ISBN", value: details.isbn },
    { label: "File size", value: details.fileSize },
  ];

  return (
    <section className="home-section">
      <div className="home-container detail-layout">
        <article className="detail-main">
          <div className="detail-cover" style={{ background: book.coverTone }}>
            <span>{book.badge ?? "Book"}</span>
          </div>

          <div className="detail-content">
            <p className="section-kicker">{book.category}</p>
            <h1 className="detail-title">{book.title}</h1>
            <p className="detail-author">by {book.author}</p>
            <p className="detail-copy">
              {book.description ??
                "A digital edition ready for instant reading after purchase."}
            </p>

            <div className="detail-meta-row">
              <strong>{formatCurrency(book.price)}</strong>
              <span>{book.rating}/5 rating</span>
            </div>

            <div className="detail-tags" aria-label="Quick book details">
              <span className="detail-tag">{details.format}</span>
              <span className="detail-tag">{details.pages} pages</span>
              <span className="detail-tag">{details.language}</span>
            </div>

            <div className="detail-actions">
              <button
                type="button"
                className="book-add-btn"
                onClick={() => {
                  if (!validBookId) {
                    return;
                  }
                  addItem({
                    id: validBookId,
                    title: book.title,
                    author: book.author,
                    price: book.price,
                    coverTone: book.coverTone,
                  });
                  router.push("/checkout");
                }}
                disabled={!validBookId || purchased}
              >
                {purchased ? "PDF Purchased" : "Buy PDF in checkout"}
              </button>

              <button
                type="button"
                className="book-view-link"
                onClick={() => {
                  if (!validBookId) {
                    return;
                  }
                  addItem({
                    id: validBookId,
                    title: book.title,
                    author: book.author,
                    price: book.price,
                    coverTone: book.coverTone,
                  });
                }}
                disabled={!validBookId}
              >
                Add to cart
              </button>
            </div>
          </div>
        </article>

        <div className="detail-extras">
          <article className="detail-card detail-specs-card">
            <div className="detail-card-head">
              <h2>Book details</h2>
              <p>Everything you need to decide quickly.</p>
            </div>
            <dl className="detail-specs">
              {specItems.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </article>

          <article className="detail-card detail-highlights-card">
            <div className="detail-card-head">
              <h2>Highlights</h2>
              <p>Why readers keep coming back.</p>
            </div>
            <ul className="detail-highlights">
              {highlights.map((item) => (
                <li key={item}>
                  <span className="detail-highlight-dot" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="detail-card detail-author-card">
            <div className="detail-card-head">
              <h2>About the author</h2>
            </div>
            <p className="detail-card-copy">{authorBio}</p>
          </article>

          <article className="detail-card detail-toc-card">
            <div className="detail-card-head">
              <h2>Table of contents</h2>
              <p>A quick preview of what is inside.</p>
            </div>
            <ol className="detail-chapters">
              {chapters.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </article>
        </div>

        <article className="detail-pdf">
          <div className="detail-pdf-head">
            <h2>Live PDF View</h2>
            {purchased ? <span className="detail-pill">Unlocked</span> : null}
          </div>

          {purchased && pdfUrl ? (
            <div className="pdf-frame-wrap">
              <object
                data={pdfUrl}
                type="application/pdf"
                className="pdf-frame"
                aria-label={`PDF reader for ${book.title}`}
              >
                <p className="detail-copy">
                  PDF preview is not available in this browser.
                  <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                    Open PDF
                  </a>
                </p>
              </object>
            </div>
          ) : (
            <div className="detail-locked">
              <p>Buy this PDF to unlock live reading on this page.</p>
            </div>
          )}
        </article>

        <aside className="detail-related">
          <div className="detail-pdf-head">
            <h2>Related books</h2>
          </div>
          <div className="detail-related-list">
            {relatedBooks.map((item) => {
              const safeId = sanitizeTextInput(item.id, 64);
              if (!validateBookId(safeId).ok) {
                return null;
              }
              return (
                <Link
                  key={item.id}
                  href={`/books/${safeId}`}
                  className="detail-related-item"
                >
                  <strong>{item.title}</strong>
                  <span>{item.author}</span>
                </Link>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
