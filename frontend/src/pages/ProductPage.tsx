import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import ReviewStars from "../components/ReviewStars";
import { useAppContext } from "../context/AppContext";
import type { Product, Review, ReviewSummary } from "../types";
import { formatCurrency, formatDate, getCategoryName } from "../utils";

type ProductResponse = {
  product: Product;
  reviews: Review[];
  relatedProducts: Product[];
};

export default function ProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const {
    addFavourite,
    addToCart,
    favourites,
    notify,
    removeFavourite,
    token,
    user,
  } = useAppContext();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewForm, setReviewForm] = useState({
    rating: "5",
    comment: "",
  });

  const loadProduct = async () => {
    if (!productId) {
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest<ProductResponse>(`/products/${productId}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setRelatedProducts(data.relatedProducts || []);
    } catch (error) {
      notify("error", "Unable to load this product right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct().catch(() => {
      setLoading(false);
    });
  }, [productId]);

  if (loading) {
    return <Loader label="Loading product details..." />;
  }

  if (!product) {
    return (
      <div className="empty-state">
        <h2>Product not found</h2>
        <p>The item you are looking for is unavailable or was moved.</p>
        <Link to="/catalog" className="primary-button">
          Back to catalogue
        </Link>
      </div>
    );
  }

  const summary: ReviewSummary = product.reviewSummary || {
    averageRating: 0,
    totalReviews: 0,
    breakdown: [],
  };
  const isFavourite = favourites.includes(product._id);
  const primaryImage = product.images?.[0]?.url;
  const categoryName = getCategoryName(product);

  const handleAddToCart = async () => {
    try {
      await addToCart(product._id, 1);
    } catch (error) {
      notify("info", "Please sign in to add products to your cart.");
      navigate("/login");
    }
  };

  const handleFavouriteToggle = async () => {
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

  const handleReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      notify("info", "Please sign in to add a review.");
      navigate("/login");
      return;
    }

    setSubmittingReview(true);

    try {
      await apiRequest<{ message: string }>(`/products/${product._id}/reviews`, {
        method: "POST",
        token,
        body: {
          rating: Number(reviewForm.rating),
          comment: reviewForm.comment,
        },
      });

      setReviewForm({
        rating: "5",
        comment: "",
      });
      notify("success", "Review saved successfully.");
      await loadProduct();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Could not save your review.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="product-hero">
        <div className="product-hero__media">
          {primaryImage ? (
            <img src={primaryImage} alt={product.title} />
          ) : (
            <div className="product-card__placeholder">
              <span>{product.title}</span>
            </div>
          )}
        </div>

        <div className="product-hero__body">
          <p className="pill">{categoryName}</p>
          <h1>{product.title}</h1>
          <p className="product-hero__subtitle">
            {product.brand}
            {product.model ? ` · ${product.model}` : ""}
          </p>
          <div className="product-hero__facts">
            <span>Category: {categoryName}</span>
            <span>Brand: {product.brand}</span>
            <span>
              {product.stock > 0
                ? `${product.stock} units available`
                : "Currently unavailable"}
            </span>
          </div>
          <ReviewStars
            rating={summary.averageRating}
            totalReviews={summary.totalReviews}
          />
          <p className="product-hero__price">{formatCurrency(product.price)}</p>
          <p>{product.description}</p>

          <div className="tag-row">
            {product.compatibility?.length ? (
              product.compatibility.map((item) => <span key={item}>{item}</span>)
            ) : (
              <span>Ready for custom automation integrations</span>
            )}
          </div>

          <div className="button-row">
            <button
              type="button"
              className="primary-button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
            >
              {product.stock > 0 ? "Add to cart" : "Unavailable"}
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={handleFavouriteToggle}
            >
              {isFavourite ? "Remove favourite" : "Save favourite"}
            </button>
          </div>

          <div className="detail-grid">
            <article className="card detail-card">
              <h3>Product category</h3>
              <p>{categoryName}</p>
            </article>
            <article className="card detail-card">
              <h3>Inventory status</h3>
              <p>{product.stock} units currently available</p>
            </article>
            <article className="card detail-card">
              <h3>Use cases</h3>
              <p>Residential, retail, office, hospitality, and monitored facilities.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="detail-grid detail-grid--wide">
          <article className="card detail-card">
            <h2>Key features</h2>
            <ul className="detail-list">
              {(product.features || []).length ? (
                product.features.map((feature) => <li key={feature}>{feature}</li>)
              ) : (
                <li>Configured for practical automation deployments and control workflows.</li>
              )}
            </ul>
          </article>

          <article className="card detail-card">
            <h2>Specifications</h2>
            <dl className="spec-list">
              {Object.entries(product.specifications || {}).length ? (
                Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))
              ) : (
                <div>
                  <dt>Specification</dt>
                  <dd>Detailed technical information can be added from the admin dashboard.</dd>
                </div>
              )}
            </dl>
          </article>
        </div>
      </section>

      <section className="page-section page-section--muted">
        <div className="detail-grid detail-grid--wide">
          <article className="card detail-card">
            <h2>Customer reviews</h2>
            <ReviewStars
              rating={summary.averageRating}
              totalReviews={summary.totalReviews}
            />
            <div className="review-breakdown">
              {(summary.breakdown || []).map((item) => (
                <div key={item.rating} className="review-breakdown__row">
                  <span>{item.rating}★</span>
                  <div className="review-breakdown__bar">
                    <span
                      style={{
                        width:
                          summary.totalReviews > 0
                            ? `${(item.count / summary.totalReviews) * 100}%`
                            : "0%",
                      }}
                    />
                  </div>
                  <span>{item.count}</span>
                </div>
              ))}
            </div>

            <div className="review-list">
              {reviews.length ? (
                reviews.map((review) => (
                  <article key={review._id} className="review-card">
                    <div className="review-card__header">
                      <div>
                        <strong>{review.user.name}</strong>
                        <p>{formatDate(review.createdAt)}</p>
                      </div>
                      <ReviewStars rating={review.rating} compact />
                    </div>
                    <p>{review.comment || "No written comment added."}</p>
                    {review.isVerified ? (
                      <span className="pill">Verified purchase</span>
                    ) : null}
                  </article>
                ))
              ) : (
                <p>No reviews yet. Be the first to share your experience.</p>
              )}
            </div>
          </article>

          <article className="card detail-card">
            <h2>Write a review</h2>
            {user ? (
              <form className="form-grid" onSubmit={handleReviewSubmit}>
                <label>
                  Rating
                  <select
                    value={reviewForm.rating}
                    onChange={(event) =>
                      setReviewForm((currentValue) => ({
                        ...currentValue,
                        rating: event.target.value,
                      }))
                    }
                  >
                    <option value="5">5 stars</option>
                    <option value="4">4 stars</option>
                    <option value="3">3 stars</option>
                    <option value="2">2 stars</option>
                    <option value="1">1 star</option>
                  </select>
                </label>

                <label>
                  Comment
                  <textarea
                    rows={6}
                    value={reviewForm.comment}
                    onChange={(event) =>
                      setReviewForm((currentValue) => ({
                        ...currentValue,
                        comment: event.target.value,
                      }))
                    }
                    placeholder="How did this automation product perform in your setup?"
                  />
                </label>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={submittingReview}
                >
                  {submittingReview ? "Saving review..." : "Submit review"}
                </button>
              </form>
            ) : (
              <div className="empty-state empty-state--compact">
                <p>Sign in to add a verified review for this product.</p>
                <Link to="/login" className="primary-button">
                  Sign in
                </Link>
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="page-section">
        <h2>Related products</h2>
        <div className="grid grid--3">
          {relatedProducts.map((relatedProduct) => (
            <ProductCard key={relatedProduct._id} product={relatedProduct} />
          ))}
        </div>
      </section>
    </div>
  );
}
