"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { createClient } from "../lib/supabase/client";

type ReviewLikeButtonProps = {
  reviewId: string;
  initialCount: number;
  initialIsLiked: boolean;
  isAuthenticated: boolean;
  userId?: string | null;
};

export default function ReviewLikeButton({
  reviewId,
  initialCount,
  initialIsLiked,
  isAuthenticated,
  userId,
}: ReviewLikeButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [count, setCount] = useState(initialCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationTimer = useRef<number | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => () => window.clearTimeout(animationTimer.current), []);

  function triggerPop() {
    setIsAnimating(true);
    window.clearTimeout(animationTimer.current);
    animationTimer.current = window.setTimeout(() => setIsAnimating(false), 300);
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  }

  async function handleClick() {
    if (!isAuthenticated || !userId) {
      showToast("Zaloguj się, aby polubić recenzję");
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    const previousCount = count;
    const previousLiked = isLiked;
    const nextLiked = !previousLiked;
    setIsLiked(nextLiked);
    setCount(previousCount + (nextLiked ? 1 : -1));
    triggerPop();

    try {
      const supabase = createClient();

      if (nextLiked) {
        const { error } = await supabase
          .from("review_likes")
          .insert({ user_id: userId, review_id: reviewId });

        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase
          .from("review_likes")
          .delete()
          .eq("user_id", userId)
          .eq("review_id", reviewId);

        if (error) {
          throw error;
        }
      }
    } catch {
      setIsLiked(previousLiked);
      setCount(previousCount);
      showToast("Nie udało się zapisać polubienia. Spróbuj ponownie.");
    }
  }

  const label = isLiked ? "Usuń polubienie recenzji" : "Polub recenzję";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isLiked}
        aria-label={label}
        title={label}
        className="group flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 text-sm tabular-nums text-sh-muted hover:bg-sh-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      >
        <Heart
          size={18}
          strokeWidth={1.5}
          className={`transition-[color,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-active:scale-90 motion-reduce:transition-none ${
            isAnimating ? "motion-safe:scale-125" : ""
          } ${
            isLiked
              ? "fill-current text-purple-500"
              : "text-sh-muted group-hover:text-purple-400"
          }`}
        />
        <span>{count}</span>
      </button>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text">
          {toast}
        </div>
      )}
    </>
  );
}
