import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";

interface OrderSuccessPageProps {
  searchParams?: Promise<{
    orderId?: string;
    bookId?: string;
  }>;
}

export default async function OrderSuccessPage({ searchParams }: OrderSuccessPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const orderId = sanitizeTextInput(resolvedSearchParams.orderId ?? "N/A", 120);
  const rawBookId = sanitizeTextInput(resolvedSearchParams.bookId ?? "", 64);
  const bookId = validateBookId(rawBookId).ok ? rawBookId : null;

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <section className="home-section">
          <div className="home-container">
            <article className="success-card">
              <p className="section-kicker">Payment complete</p>
              <h1 className="section-title">Your PDF purchase is unlocked</h1>
              <p className="detail-copy">Order ID: {orderId}</p>

              <div className="book-actions">
                {bookId ? (
                  <Link href={`/books/${bookId}`} className="book-add-btn">
                    Open your book
                  </Link>
                ) : null}
                <Link href="/books" className="book-view-link">
                  Back to catalog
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
