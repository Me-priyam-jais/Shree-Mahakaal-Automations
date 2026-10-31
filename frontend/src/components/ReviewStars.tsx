type ReviewStarsProps = {
  rating?: number;
  totalReviews?: number;
  compact?: boolean;
};

export default function ReviewStars({
  rating = 0,
  totalReviews,
  compact = false,
}: ReviewStarsProps) {
  const roundedRating = Math.round(rating);

  return (
    <div className={`review-stars ${compact ? "compact" : ""}`}>
      <span className="review-stars__icons" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <span
            key={index}
            className={index < roundedRating ? "filled" : "empty"}
          >
            ★
          </span>
        ))}
      </span>
      <span className="review-stars__label">
        {rating.toFixed(1)}
        {typeof totalReviews === "number" ? ` · ${totalReviews} reviews` : ""}
      </span>
    </div>
  );
}
