"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDownUp, Check, CircleUserRound, MessageSquare, Pencil } from "lucide-react";
import StarRating from "./StarRating";
import type { WatchReview } from "../lib/watch";
import { useReviews } from "./reviews-context";
import ReviewLikeButton from "./ReviewLikeButton";
import DeleteReviewButton from "./DeleteReviewButton";

type SortMode = "newest" | "oldest" | "rating";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Najnowsze" },
  { value: "rating", label: "Najwyżej oceniane" },
  { value: "oldest", label: "Najstarsze" },
];

function formatReviewDate(value: string): string {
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

export default function ReviewsSection({
  reviews,
  currentUserId,
}: {
  reviews: WatchReview[];
  currentUserId: string | null;
}) {
  const [sort, setSort] = useState<SortMode>("newest");
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [highlightedReviewId, setHighlightedReviewId] = useState<string | null>(
    null,
  );
  const { openReview, editReview } = useReviews();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reviewId = params.get("reviewId");
    if (!reviewId) {
      return;
    }

    const showTimer = window.setTimeout(() => {
      setHighlightedReviewId(reviewId);
    }, 300);

    return () => window.clearTimeout(showTimer);
  }, []);

  useEffect(() => {
    if (!highlightedReviewId) {
      return;
    }

    const target = document.getElementById(`review-${highlightedReviewId}`);
    if (!target) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "center" });

    const clearTimer = window.setTimeout(() => {
      setHighlightedReviewId(null);
    }, 3000);

    return () => window.clearTimeout(clearTimer);
  }, [highlightedReviewId]);

  const sorted = [...reviews].sort((a, b) => {
    if (sort === "rating") {
      return b.rating - a.rating;
    }
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return sort === "oldest" ? aTime - bTime : bTime - aTime;
  });

  if (reviews.length === 0) {
    return (
      <section className="flex flex-col items-start gap-3">
        <MessageSquare className="size-[18px] stroke-[1.5] text-sh-muted" />
        <p className="text-base leading-relaxed text-sh-secondary">
          Ten film nie ma jeszcze recenzji, bądź pierwszą osobą która go oceni!
        </p>
        <button
          type="button"
          onClick={() => openReview()}
          className="sh-primary px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        >
          Napisz recenzję
        </button>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium tabular-nums">
          {reviews.length}{" "}
          {reviews.length === 1 ? "Recenzja" : "Recenzje"}
        </h2>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm text-sh-secondary hover:bg-sh-hover hover:text-sh-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            aria-haspopup="menu"
            aria-expanded={open}
          >
            <ArrowDownUp className="size-[18px] stroke-[1.5]" />
            Sortuj
          </button>

          {open && (
            <div className="sh-panel absolute right-0 z-10 mt-2 w-52 p-2">
              {SORT_OPTIONS.map((option) => {
                const active = option.value === sort;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSort(option.value);
                      setOpen(false);
                    }}
                    className={`sh-menu-row justify-between text-left focus-visible:inset-ring focus-visible:inset-ring-sh-secondary focus-visible:outline-none transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      active
                        ? "bg-sh-hover text-sh-text"
                        : ""
                    }`}
                  >
                    <span>{option.label}</span>
                    {active && <Check className="size-[18px] stroke-[1.5] text-purple-500" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-6">
        {sorted.length === 0 ? (
          <p className="text-sm text-sh-muted">
            Brak recenzji. Bądź pierwszy!
          </p>
        ) : (
          sorted.map((review) => {
            const isOwn =
              currentUserId !== null && review.userId === currentUserId;

            const authorUsername = review.username.trim();
            const authorHref =
              currentUserId !== null && review.userId === currentUserId
                ? "/profile/me"
                : authorUsername
                  ? `/profile/${encodeURIComponent(authorUsername)}`
                  : null;

            const authorContent = (
              <>
                {review.avatarUrl ? (
                  <img
                    src={review.avatarUrl}
                    alt={`Awatar użytkownika ${review.nickname}`}
                    className="size-6 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="grid size-6 shrink-0 place-items-center rounded-full bg-sh-panel">
                    <CircleUserRound className="size-[18px] stroke-[1.5] text-sh-muted" />
                  </div>
                )}
                <span className="truncate text-sm font-medium text-sh-text transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-purple-400 motion-reduce:transition-none">
                  {review.nickname}
                </span>
              </>
            );

            return (
              <article
                key={review.id}
                id={`review-${review.id}`}
                className={`w-full min-w-0 rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  highlightedReviewId === review.id
                    ? "outline-2 outline-offset-2 outline-purple-400 bg-sh-panel"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    {authorHref ? (
                      <Link
                        href={authorHref}
                        title={`Zobacz profil: ${review.nickname}`}
                        className="group flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                      >
                        {authorContent}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 items-center gap-2">
                        {authorContent}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center">
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => editReview(review)}
                        aria-label="Edytuj recenzję"
                        title="Edytuj recenzję"
                        className="grid size-10 place-items-center rounded-lg text-sh-muted hover:bg-sh-hover hover:text-purple-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                      >
                        <Pencil className="size-[18px] stroke-[1.5]" />
                      </button>
                    )}
                    {isOwn && <DeleteReviewButton reviewId={review.id} userId={currentUserId} />}
                  </div>
                  <div className="flex basis-full items-center gap-2 text-sm tabular-nums text-sh-muted sm:max-lg:basis-auto">
                    <StarRating value={review.rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5]" />
                    <span aria-hidden="true">
                      {review.rating.toFixed(1)}
                    </span>
                  </div>
                </div>

                {review.content.trim().length > 0 && (
                  <p className="mt-2 min-w-0 wrap-anywhere whitespace-pre-line text-base leading-relaxed text-sh-secondary">
                    {review.content}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs tabular-nums text-sh-muted">
                    {formatReviewDate(review.createdAt)}
                  </span>

                  <ReviewLikeButton
                    reviewId={review.id}
                    initialCount={review.likeCount}
                    initialIsLiked={review.isLiked}
                    isAuthenticated={currentUserId !== null}
                    userId={currentUserId}
                  />
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
