import { Link } from "react-router-dom";
import type { Category } from "../types";

type CategoryCardProps = {
  category: Category;
};

export default function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link to={`/catalog?category=${category._id}`} className="card category-card">
      <div className="category-card__image">
        {category.image?.url ? (
          <img src={category.image.url} alt={category.name} />
        ) : (
          <div className="category-card__placeholder">{category.name}</div>
        )}
      </div>
      <div className="category-card__body">
        <p className="category-card__count">
          {category.productCount || 0} smart products
        </p>
        <h3>{category.name}</h3>
        <p>{category.description || "Curated automation gear for modern spaces."}</p>
      </div>
    </Link>
  );
}
