import Link from "next/link";
import { categories } from "@/data/categories";

export default function CategoriesPreview() {
  return (
    <section className="home-section" id="categories">
      <div className="home-container">
        <div className="section-head">
          <div>
            <p className="section-kicker">Categories</p>
            <h2 className="section-title">Pick your reading mood</h2>
          </div>
          <Link href="/books" className="section-link">
            View catalog
          </Link>
        </div>

        <div className="category-grid-modern">
          {categories.map((category) => (
            <Link
              href={`/books?category=${encodeURIComponent(category.name)}`}
              className="category-item"
              key={category.id}
            >
              <div className="category-item-top">
                <span
                  className="category-tone"
                  style={{ backgroundColor: category.tone }}
                  aria-hidden="true"
                />
                <div>
                  <strong className="category-name">{category.name}</strong>
                  <p className="category-count">{category.itemCount} books</p>
                </div>
              </div>
              <p className="category-desc">{category.description}</p>
              <span className="category-link">Shop category</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
