"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  reviewId: string;
  userId: string;
  onDeleted?: () => void;
  disabled?: boolean;
};

export default function DeleteReviewButton({ reviewId, userId, onDeleted, disabled }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function removeReview() {
    if (pending) return;
    setError(false);
    startTransition(async () => {
      try {
        const { data, error } = await createClient()
          .from("reviews")
          .delete()
          .eq("id", reviewId)
          .eq("user_id", userId)
          .select("id")
          .single();
        if (error || !data) {
          setError(true);
          return;
        }
        startTransition(() => {
          onDeleted?.();
          router.refresh();
        });
      } catch {
        setError(true);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled || pending}
        aria-label="Usuń recenzję"
        title="Usuń recenzję"
        className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 text-sm text-sh-muted hover:bg-sh-hover hover:text-red-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        onClick={() => {
          setError(false);
          dialog.current?.showModal();
        }}
      >
        <Trash2 className="size-[18px] stroke-[1.5]" />
        {onDeleted && <span className="hidden sm:inline">Usuń recenzję</span>}
      </button>
      <dialog
        ref={dialog}
        aria-label="Potwierdź usunięcie recenzji"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onKeyDown={(event) => event.stopPropagation()}
        className="sh-panel m-auto w-[calc(100%-2rem)] max-w-md p-6 backdrop:bg-black/70"
      >
        <h2 className="text-xl font-medium">Usunąć recenzję?</h2>
        <p className="mt-2 text-sm text-sh-secondary">
          Usuniesz recenzję wraz z oceną i polubieniami. Tej operacji nie można cofnąć.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-400">
            Nie udało się usunąć recenzji. Spróbuj ponownie.
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()}
            className="disabled:opacity-50 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            Anuluj
          </button>
          <button type="button" disabled={pending} onClick={removeReview}
            className="flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-white hover:bg-red-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
            {pending && <Loader2 className="size-[18px] stroke-[1.5] animate-spin motion-reduce:animate-none" />}
            {pending ? "Usuwanie…" : "Usuń"}
          </button>
        </div>
      </dialog>
    </>
  );
}
