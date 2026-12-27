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
        className="inline-flex items-center gap-2 rounded p-1 text-sm text-neutral-400 transition hover:text-red-400 focus-visible:outline-[#cb6ce6] disabled:opacity-50"
        onClick={() => {
          setError(false);
          dialog.current?.showModal();
        }}
      >
        <Trash2 className="h-4 w-4" />
        {onDeleted && <span className="hidden sm:inline">Usuń recenzję</span>}
      </button>
      <dialog
        ref={dialog}
        aria-label="Potwierdź usunięcie recenzji"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onKeyDown={(event) => event.stopPropagation()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-white shadow-xl backdrop:bg-neutral-950/80"
      >
        <h2 className="text-lg font-bold">Usunąć recenzję?</h2>
        <p className="mt-2 text-sm text-neutral-300">
          Usuniesz recenzję wraz z oceną i polubieniami. Tej operacji nie można cofnąć.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-400">
            Nie udało się usunąć recenzji. Spróbuj ponownie.
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()}
            className="rounded-lg border border-neutral-700 px-5 py-2 hover:bg-neutral-800 disabled:opacity-50">
            Anuluj
          </button>
          <button type="button" disabled={pending} onClick={removeReview}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2 hover:bg-red-700 disabled:opacity-60">
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {pending ? "Usuwanie…" : "Usuń"}
          </button>
        </div>
      </dialog>
    </>
  );
}