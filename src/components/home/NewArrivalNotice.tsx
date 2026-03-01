import Link from "next/link";
import type { Book } from "@/types/book";

type NewArrivalNoticeProps = {
  latest: Book | null;
};

export default function NewArrivalNotice({ latest }: NewArrivalNoticeProps) {

  if (!latest) {
    return null;
  }

  return (
    <section className="home-section" id="new-arrival-notice">
      <div className="home-container">
        <article className="arrival-notice">
          <p className="arrival-notice-tag">New Arrival</p>
          <div className="arrival-notice-body">
            <div>
              <h2>{latest.title}</h2>
              <p>
                by {latest.author} in {latest.category}
              </p>
            </div>
            <div className="arrival-notice-actions">
              <Link href={`/books/${latest.id}`} className="book-add-btn">
                View book
              </Link>
              <Link href="/books" className="book-view-link">
                Browse all
              </Link>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
