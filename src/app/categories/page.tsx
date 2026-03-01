import CategoriesPreview from "@/components/home/CategoriesPreview";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";

export default function CategoriesPage() {
  return (
    <div className="home-shell">
      <Navbar />
      <main className="home-main">
        <CategoriesPreview />
      </main>
      <Footer />
    </div>
  );
}
