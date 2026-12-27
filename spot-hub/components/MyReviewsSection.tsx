import Link from "next/link";
import { Heart, MessageSquareOff, Star } from "lucide-react";
import StarRating from "./StarRating";
import DeleteReviewButton from "./DeleteReviewButton";

export type MyReviewItem = {
  id: string;
  userId: string;
  rating: number;
  content: string | null;
  createdAt: string | null;
  videoId: string;
  videoTitle: string;
  likeCount: number;
};

type MyReviewsSectionProps = {
  items: MyReviewItem[];
  currentUserId: string;
};

function LargeStars({ rating }: { rating: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <div className="flex items-center gap-2" role="img" aria-label={`Ocena ${rating} na 5`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`h-10 w-10 ${
            index < filled
              ? "fill-yellow-500 text-yellow-500"
              : "fill-neutral-800 text-neutral-800"
          }`}
        />
      ))}
    </div>
  );
}

function hasContent(content: string | null | undefined): boolean {
  return typeof content === "string" && content.trim().length > 0;
}

function formatReviewDate(value: string | null): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function TileFooter({
  date,
  likeCount,
}: {
  date: string | null;
  likeCount: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-neutral-500">{formatReviewDate(date)}</span>
      <div className="flex items-center gap-1 text-xs text-neutral-400">
        <Heart className="h-4 w-4" />
        <span>{likeCount}</span>
      </div>
    </div>
  );
}

export default function MyReviewsSection({ items, currentUserId }: MyReviewsSectionProps) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">Moje recenzje</h1>
        {items.length > 0 && (
          <span className="rounded-full bg-neutral-800 px-3 py-1 text-sm font-medium text-neutral-300">
            {items.length}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-20 flex flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900">
            <MessageSquareOff className="h-9 w-9 text-neutral-600" />
          </div>
          <h2 className="mt-6 text-2xl font-bold">
            Nie masz jeszcze żadnych recenzji
          </h2>
          <p className="mt-2 text-neutral-400">
            Oceń obejrzane tytuły, aby pojawiły się w tej sekcji.
          </p>
          <Link
            href="/all"
            className="mt-6 rounded-full bg-purple-600 px-8 py-3 font-semibold text-white transition-colors hover:bg-purple-700"
          >
            Przeglądaj filmy
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((review) => {
            const withText = hasContent(review.content);

            return (
              <article
                key={review.id}
                className="relative flex min-h-[210px] flex-col rounded-xl border border-neutral-800 bg-neutral-900 transition-colors hover:border-purple-500/60"
              >
                <Link
                  href={`/watch/${review.videoId}?reviewId=${review.id}`}
                  className="flex flex-1 flex-col justify-between p-5"
                >
                {withText ? (
                  <>
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="line-clamp-1 min-w-0 flex-1 font-semibold text-white">
                          {review.videoTitle}
                        </h3>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <StarRating value={review.rating} size="sm" />
                          <span className="text-sm font-semibold text-white">
                            {review.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <p className="my-4 line-clamp-4 break-words text-sm leading-relaxed text-neutral-300">
                        {review.content}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="line-clamp-1 font-semibold text-white">
                        {review.videoTitle}
                      </h3>
                    </div>
                    <div className="my-4 flex flex-1 items-center justify-center gap-3">
                      <LargeStars rating={review.rating} />
                      <span className="text-2xl font-bold text-white">
                        {review.rating.toFixed(1)}
                      </span>
                    </div>
                  </>
                )}
                  <div className="pr-10">
                    <TileFooter date={review.createdAt} likeCount={review.likeCount} />
                  </div>
                </Link>
                {review.userId === currentUserId && (
                  <div className="absolute bottom-4 right-4">
                    <DeleteReviewButton reviewId={review.id} userId={currentUserId} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
