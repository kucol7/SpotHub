import Link from "next/link";
import { Heart, MessageSquareOff } from "lucide-react";
import StarRating from "./StarRating";
import DeleteReviewButton from "./DeleteReviewButton";
import { EmptyLibrary, feedback, focus, heading, icon } from "./ProfilePageUI";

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

export default function MyReviewsSection({ items, currentUserId }: MyReviewsSectionProps) {
  return (
    <div className="text-sh-text">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className={heading}>Moje recenzje</h1>
        {items.length > 0 && <span className="text-sm tabular-nums text-sh-muted">{items.length}</span>}
      </div>

      {items.length === 0 ? (
        <EmptyLibrary symbol={MessageSquareOff} title="Nie masz jeszcze żadnych recenzji" href="/all" action="Przeglądaj filmy">
          Oceń obejrzane tytuły, aby pojawiły się w tej sekcji.
        </EmptyLibrary>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((review) => (
            <article key={review.id} className="relative flex min-w-0 flex-col border-t border-sh-line py-4">
              <Link
                href={`/watch/${review.videoId}?reviewId=${review.id}`}
                className={`group block min-w-0 grow rounded-lg after:absolute after:inset-0 ${focus}`}
              >
                <h3 className={`wrap-anywhere text-base font-medium tabular-nums group-hover:text-purple-400 group-focus-visible:text-purple-400 ${feedback}`}>
                  {review.videoTitle}
                </h3>
                <div className="mt-2 flex items-center gap-2 text-sm tabular-nums text-sh-muted">
                  <StarRating value={review.rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5]" />
                  <span aria-hidden="true">{review.rating.toFixed(1)}</span>
                </div>
                {hasContent(review.content) && (
                  <p className="mt-2 min-w-0 wrap-anywhere whitespace-pre-line text-base leading-relaxed text-sh-secondary">
                    {review.content}
                  </p>
                )}
              </Link>
              <div className="mt-3 flex min-h-10 flex-wrap items-center gap-2 text-xs tabular-nums text-sh-muted">
                <span>{formatReviewDate(review.createdAt)}</span>
                <span className="ml-auto flex items-center gap-1"><Heart {...icon} />{review.likeCount}</span>
                {review.userId === currentUserId && (
                  <div className="relative">
                    <DeleteReviewButton reviewId={review.id} userId={currentUserId} />
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
