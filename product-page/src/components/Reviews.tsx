import { averageRating, type Product } from "../lib/product.ts";

function Stars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <span aria-hidden="true" className="text-star">
      {"★".repeat(filled)}
      {"☆".repeat(5 - filled)}
    </span>
  );
}

export function Reviews({ reviews }: { reviews: Product["reviews"] }) {
  const average = averageRating(reviews);
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2">
        <span className="text-2xl font-semibold">{average.toFixed(1)}</span>
        <Stars rating={average} />
        <span className="text-sm text-muted">
          out of 5, from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
        </span>
      </p>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {reviews.map((review) => (
          <li key={review.author} className="rounded-lg border border-line p-4">
            <figure>
              <Stars rating={review.rating} />
              <span className="sr-only">{review.rating} out of 5</span>
              <blockquote className="mt-2">{review.text}</blockquote>
              <figcaption className="mt-3 text-sm text-muted">{review.author}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  );
}
