"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, MessageSquare, X } from "lucide-react";
import StarRating from "./StarRating";
import { createClient } from "../lib/supabase/client";
import type { WatchReview } from "../lib/watch";
import { MAX_REVIEW_LENGTH } from "../lib/reviews";
import DeleteReviewButton from "./DeleteReviewButton";

const lengthError = `Recenzja może mieć maksymalnie ${MAX_REVIEW_LENGTH} znaków.`;

type ReviewModalProps = {
  editingReview: WatchReview | null;
  initialView: "info" | "form";
  onClose: () => void;
  videoId: string;
  userId: string | null;
};

export default function ReviewModal({
  editingReview,
  initialView,
  onClose,
  videoId,
  userId,
}: ReviewModalProps) {
  const router = useRouter();
  const [view, setView] = useState<"info" | "form">(initialView);
  const [rating, setRating] = useState(editingReview?.rating ?? 5);
  const [text, setText] = useState(editingReview?.content ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function resetAndClose() {
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || submitting) {
      return;
    }
    const trimmed = text.trim();
    if (trimmed.length > MAX_REVIEW_LENGTH) {
      setError(lengthError);
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      if (editingReview) {
        const { error: updateError } = await supabase
          .from("reviews")
          .update({ rating, content: trimmed || null })
          .eq("id", editingReview.id)
          .eq("user_id", userId);

        if (updateError) {
          throw updateError;
        }
      } else {
        const { error: insertError } = await supabase.from("reviews").insert({
          video_id: videoId,
          user_id: userId,
          rating,
          content: trimmed || null,
        });

        if (insertError) {
          throw insertError;
        }
      }

      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err && typeof err === "object" && "code" in err && err.code === "23514"
          ? lengthError
          : "Nie udało się zapisać recenzji. Spróbuj ponownie.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const sliderProgress = ((rating - 0.5) / 4.5) * 100;
  const submitLabel = editingReview ? "Zapisz" : "Prześlij";
  const submittingLabel = editingReview ? "Zapisywanie..." : "Wysyłanie...";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70"
        onClick={resetAndClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingReview ? "Twoja recenzja" : "Dodaj recenzję"}
        className="sh-panel relative z-10 max-h-full w-full max-w-md overflow-y-auto p-6"
      >
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Zamknij okno"
          className="absolute right-2 top-2 grid size-10 place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        >
          <X className="size-[18px] stroke-[1.5]" />
        </button>

        {!userId ? (
          <div className="flex flex-col items-center gap-5 px-2 py-10 text-center">
            <MessageSquare className="size-[18px] stroke-[1.5] text-sh-muted" />
            <p className="text-sh-secondary">
              Ta funkcja jest dostępna tylko dla zalogowanych użytkowników
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="sh-primary px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                Zaloguj
              </Link>
              <Link
                href="/register"
                className="rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                Zarejestruj
              </Link>
            </div>
          </div>
        ) : view === "info" && editingReview ? (
          <div className="flex flex-col items-center gap-5 px-2 py-10 text-center">
            <CheckCircle2 className="size-[18px] stroke-[1.5] text-purple-500" />
            <div>
              <p className="text-xl font-medium">
                Już oceniłeś ten film
              </p>
              <StarRating value={editingReview.rating} className="mt-3 [&_svg]:size-[18px] [&_svg]:stroke-[1.5]" />
              <p className="mt-2 text-sm tabular-nums text-sh-secondary">
                Twoja ocena: {editingReview.rating.toFixed(1)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                Zamknij
              </button>
              <button
                type="button"
                onClick={() => setView("form")}
                className="sh-primary px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                Edytuj recenzję
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-6">
            <div className="flex flex-col items-center">
              <StarRating value={rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5]" />

              <input
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                aria-label="Ocena od 0.5 do 5"
                className="mt-4 h-10 w-full cursor-pointer appearance-none rounded-lg bg-transparent accent-purple-500 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-500 [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  background: `linear-gradient(to right, #cb6ce6 ${sliderProgress}%, #98989f 0) center / 100% 4px no-repeat`,
                }}
              />

              <p className="mt-2 text-sm tabular-nums text-sh-secondary">
                Twoja ocena:{" "}
                <span className="font-medium text-sh-text">
                  {rating.toFixed(1)}
                </span>
              </p>
            </div>

            <div className="relative mt-6">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={MAX_REVIEW_LENGTH}
                rows={5}
                placeholder="Napisz swoją recenzję (opcjonalnie)"
                className="w-full resize-none rounded-lg border border-sh-line bg-sh-page p-4 pb-8 text-base leading-relaxed text-sh-text placeholder:text-sh-muted focus:border-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              />
              <span className="pointer-events-none absolute bottom-3 right-3 text-xs tabular-nums text-sh-muted">
                {text.length} / {MAX_REVIEW_LENGTH}
              </span>
            </div>

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
              {editingReview?.userId === userId && (
                <div className="mr-auto">
                  <DeleteReviewButton reviewId={editingReview.id} userId={userId} onDeleted={onClose} disabled={submitting} />
                </div>
              )}
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg px-2 py-2 text-sm text-sh-secondary hover:bg-sh-hover hover:text-sh-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                Anuluj
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 sh-primary px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              >
                {submitting && <Loader2 className="size-[18px] stroke-[1.5] animate-spin motion-reduce:animate-none" />}
                {submitting ? submittingLabel : submitLabel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
