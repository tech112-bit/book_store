import { notFound } from "next/navigation";
import BookDetailsClient from "@/components/book-details/BookDetailsClient";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { getCatalogBookById, listCatalogBooks } from "@/lib/catalog";
import { sanitizeTextInput, validateBookId } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface BookDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function BookDetailsPage({ params }: BookDetailsPageProps) {
  const { id } = await params;
  const safeId = sanitizeTextInput(id, 64);
  if (!validateBookId(safeId).ok) {
    notFound();
  }
  const book = await getCatalogBookById(safeId);

  if (!book) {
    notFound();
  }

  const allBooks = await listCatalogBooks();
  const relatedBooks = allBooks.filter((item) => item.id !== book.id).slice(0, 3);

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <BookDetailsClient book={book} relatedBooks={relatedBooks} />
      </main>
      <Footer />
    </div>
  );
}
