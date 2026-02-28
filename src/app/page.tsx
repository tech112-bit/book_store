import { redirect } from "next/navigation";
import NewArrivalNotice from "@/components/home/NewArrivalNotice";
import TrendingBooks from "@/components/home/TrendingBooks";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { getAuthSession } from "@/lib/auth";
import { listCatalogBooks } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const adminSession = await getAuthSession("admin");
  if (adminSession?.role === "admin") {
    redirect("/admin/dashboard");
  }

  const books = await listCatalogBooks();
  const latest = books[0] ?? null;
  const trending = [...books].sort((a, b) => b.rating - a.rating).slice(0, 6);

  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <NewArrivalNotice latest={latest} />
        <TrendingBooks books={trending} />
      </main>
      <Footer />
    </div>
  );
}
