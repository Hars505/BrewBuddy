import { Star } from "lucide-react";
import type { ProductReview } from "../types/storefront";

interface ReviewsSectionProps {
  reviews: ProductReview[];
  rating: number;
  reviewCount: number;
}

export function ReviewsSection({ reviews, rating, reviewCount }: ReviewsSectionProps) {
  return (
    <section aria-labelledby="reviews-heading" className="py-5 border-t border-[#E5D9CA]">
      <div className="flex items-baseline justify-between gap-2 mb-3.5">
        <h2 id="reviews-heading" className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1410]">
          Customer Notes
        </h2>
        <span className="text-xs font-semibold text-[#5C4D43] tabular-nums">
          {rating.toFixed(1)} ★ · {reviewCount} reviews
        </span>
      </div>
      <div className="space-y-3">
        {reviews.map((rev) => (
          <article key={`${rev.author}-${rev.city}`} className="rounded-xl bg-[#F3ECE2] border border-[#E5D9CA] p-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs font-bold text-[#1C1410]">
                {rev.author} <span className="font-normal text-[#5C4D43]">· {rev.city}</span>
              </p>
              <span className="inline-flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-[#C86D3B] text-[#C86D3B]" aria-hidden="true" />
                ))}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#453830]">“{rev.comment}”</p>
          </article>
        ))}
      </div>
    </section>
  );
}
