import { Link, useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import type { Product } from "../types";
import { formatCurrency, getCategoryName } from "../utils";
import ReviewStars from "./ReviewStars";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();
  const { addFavourite, addToCart, favourites, notify, user, removeFavourite } =
    useAppContext();

  const categoryName = getCategoryName(product);
  const primaryImage = product.images?.[0]?.url;
  const isFavourite = favourites.includes(product._id);

  const handleCartClick = async () => {
    try {
      await addToCart(product._id, 1);
    } catch (error) {
      notify("info", "Please sign in to add products to your cart.");
      navigate("/login");
    }
  };

  const handleFavouriteClick = async () => {
    try {
      if (isFavourite) {
        await removeFavourite(product._id);
      } else {
        await addFavourite(product._id);
      }
    } catch (error) {
      notify("info", "Please sign in to save favourites.");
      navigate("/login");
    }
  };

  return (
    <article className="card product-card">
      <Link to={`/products/${product._id}`} className="product-card__media">
        {primaryImage ? (
          <img src={primaryImage} alt={product.title} />
        ) : (
          <div className="product-card__placeholder">
            <span>Smart automation gear</span>
          </div>
        )}
        <span className="pill">{categoryName}</span>
      </Link>

      <div className="product-card__body">
        <div className="product-card__meta">
          <span>{categoryName}</span>
          <span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
        </div>

        <p className="product-card__submeta">
          {product.brand}
          {product.model ? ` / ${product.model}` : ""}
        </p>

        <Link to={`/products/${product._id}`} className="product-card__title">
          {product.title}
        </Link>

        <p className="product-card__description">{product.description}</p>

        <ReviewStars
          rating={product.reviewSummary?.averageRating || 0}
          totalReviews={product.reviewSummary?.totalReviews || 0}
          compact
        />

        <div className="product-card__footer">
          <div>
            <p className="product-card__price">{formatCurrency(product.price)}</p>
            <small>{product.model || "Tailored automation hardware"}</small>
          </div>

          <div className="product-card__actions">
            <button
              type="button"
              className="ghost-button"
              onClick={handleFavouriteClick}
              aria-pressed={isFavourite}
            >
              {isFavourite ? "Saved" : user ? "Save" : "Wishlist"}
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={handleCartClick}
              disabled={product.stock <= 0}
            >
              {product.stock > 0 ? "Add to cart" : "Unavailable"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
