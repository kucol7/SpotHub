"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { icon, iconButton } from "./ProfilePageUI";

export default function ProfileDialog({ title, children, onDismiss, busy = false }: {
  title: string;
  children: ReactNode;
  onDismiss: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={label}
      className="sh-panel m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain p-6 backdrop:bg-black/80"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id={label} className="text-xl font-medium">{title}</h2>
        <button type="button" onClick={onDismiss} disabled={busy} aria-label="Zamknij" className={iconButton}>
          <X {...icon} />
        </button>
      </div>
      {children}
    </dialog>
  );
}