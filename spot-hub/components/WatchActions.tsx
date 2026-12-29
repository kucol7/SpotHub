"use client";

import { useState } from "react";
import { Check, Loader2, MessageSquare, Plus, Share2 } from "lucide-react";
import { createClient } from "../lib/supabase/client";
import { useReviews } from "./reviews-context";
import WatchlistButton from "./WatchlistButton";
import { useUserLibrary } from "./user-library-context";

type WatchActionsProps = {
  videoId: string;
  userId: string | null;
  initialWatched: boolean;
  initialInWatchlist: boolean;
};

export default function WatchActions({
  videoId,
  userId,
  initialWatched,
  initialInWatchlist,
}: WatchActionsProps) {
  const [watched, setWatched] = useState(initialWatched);
  const [actionPop, setActionPop] = useState<"watched" | "watchlist" | "share" | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const { openReview } = useReviews();
  const {
    setWatched: setLibraryWatched,
    setInWatchlist: setLibraryInWatchlist,
  } = useUserLibrary();

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  }

  async function handleWatched() {
    if (!userId) {
      showToast("Zaloguj się, aby dodać do obejrzanych");
      return;
    }
    if (busy) {
      return;
    }
    setBusy(true);

    try {
      const supabase = createClient();
      if (watched) {
        await supabase
          .from("watched_history")
          .delete()
          .eq("user_id", userId)
          .eq("video_id", videoId);
        setWatched(false);
        setLibraryWatched(videoId, false);
      } else {
        await supabase
          .from("watched_history")
          .insert({ user_id: userId, video_id: videoId });
        setWatched(true);
        setLibraryWatched(videoId, true);
        setLibraryInWatchlist(videoId, false);
      }
      setActionPop("watched");
    } catch {
      showToast("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  function handleReview() {
    openReview();
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setActionPop("share");
      showToast("Skopiowano do schowka");
    } catch {
      showToast("Nie udało się skopiować");
    }
  }

  const shareLabel = copied ? "Link skopiowany" : "Udostępnij";
  const pop = "motion-safe:[&>svg:not(.animate-spin)]:animate-[sh-action-pop_200ms_cubic-bezier(0.22,1,0.36,1)]";
  const surface = "border bg-sh-panel hover:bg-sh-hover!";
  const active = "border-purple-500/40 text-purple-400";
  const idle = "border-sh-line text-sh-muted hover:text-sh-text";
  const base = `${surface} grid size-10 cursor-pointer place-items-center rounded-lg transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary disabled:opacity-60 motion-reduce:transition-none`;

  return (
    <>
      <div className="flex items-center gap-2" onAnimationEnd={event => {
        if (event.animationName === "sh-action-pop") setActionPop(null);
      }}>
        <button
          type="button"
          onClick={handleWatched}
          disabled={busy}
          aria-label="Dodaj do obejrzanych"
          aria-pressed={watched}
          title="Dodaj do obejrzanych"
          className={`${base} ${watched ? active : idle} ${actionPop === "watched" ? pop : ""}`}
        >
          {busy ? (
            <Loader2 className="size-[18px] stroke-[1.5] animate-spin motion-reduce:animate-none" />
          ) : watched ? (
            <Check size={18} strokeWidth={1.5} />
          ) : (
            <Plus size={18} strokeWidth={1.5} />
          )}
        </button>

        <WatchlistButton
          videoId={videoId}
          userId={userId}
          initialInWatchlist={initialInWatchlist}
          initialWatched={initialWatched}
          variant="home"
          onToggle={() => setActionPop("watchlist")}
          className={`${surface} border-sh-line ${actionPop === "watchlist" ? pop : ""}`}
        />

        <button
          type="button"
          onClick={handleReview}
          aria-label="Dodaj recenzję"
          title="Dodaj recenzję"
          className={`${base} ${idle}`}
        >
          <MessageSquare size={18} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label={shareLabel}
          title={shareLabel}
          className={`${base} ${copied ? active : idle} ${actionPop === "share" ? pop : ""}`}
        >
          {copied ? <Check size={18} strokeWidth={1.5} /> : <Share2 size={18} strokeWidth={1.5} />}
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text">
          {toast}
        </div>
      )}
    </>
  );
}
