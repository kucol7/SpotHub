"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { feedback, focus, heading, Notice } from "./ProfilePageUI";
import { createClient } from "../lib/supabase/client";

const AUTOPLAY_STORAGE_KEY = "spothub_autoplay";

type SettingsSectionProps = {
  initialAutoplay: boolean | null;
};

type SettingRowProps = {
  title: string;
  description: string;
  control: ReactNode;
};

function SettingRow({ title, description, control }: SettingRowProps) {
  return (
    <div className="flex w-full items-center justify-between gap-4 border-b border-sh-line py-5">
      <div className="min-w-0 wrap-anywhere">
        <h2 className="text-xl font-medium">{title}</h2>
        <p className="mt-1 text-base leading-relaxed text-sh-secondary">
          {description}
        </p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

export default function SettingsSection({
  initialAutoplay,
}: SettingsSectionProps) {
  const [isAutoplayEnabled, setIsAutoplayEnabled] = useState(
    initialAutoplay ?? true,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialAutoplay !== null) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) {
        return;
      }

      try {
        const stored = window.localStorage.getItem(AUTOPLAY_STORAGE_KEY);
        if (stored !== null) {
          setIsAutoplayEnabled(stored === "true");
        }
      } catch {
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialAutoplay]);

  async function handleAutoplayToggle() {
    const previousValue = isAutoplayEnabled;
    const nextValue = !previousValue;

    setIsAutoplayEnabled(nextValue);
    setError(null);

    try {
      window.localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(nextValue));
    } catch {
    }

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        data: { autoplay: nextValue },
      });

      if (updateError) {
        throw updateError;
      }
    } catch {
      setIsAutoplayEnabled(previousValue);
      try {
        window.localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(previousValue));
      } catch {
      }
      setError("Nie udało się zapisać ustawienia. Spróbuj ponownie.");
    }
  }

  return (
    <div className="w-full bg-sh-page text-sh-text">
      <h1 className={heading}>Ustawienia</h1>

      <div className="mt-2">
        <SettingRow
          title="Autoodtwarzanie"
          description="Po zakończeniu oglądania filmu automatycznie zostanie włączony kolejny odcinek"
          control={
            <button
              type="button"
              role="switch"
              aria-checked={isAutoplayEnabled}
              aria-label="Autoodtwarzanie"
              onClick={handleAutoplayToggle}
              className={`inline-flex h-6 w-11 cursor-pointer items-center rounded-full ${feedback} ${focus} ${
                isAutoplayEnabled ? "bg-purple-500" : "bg-sh-hover ring-1 ring-sh-muted"
              }`}
            >
              <span
                className={`inline-block size-4 rounded-full transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isAutoplayEnabled ? "translate-x-6 bg-sh-page" : "translate-x-1 bg-sh-text"
                }`}
              />
            </button>
          }
        />
      </div>

      {error && (
        <div className="mt-4"><Notice error>{error}</Notice></div>
      )}
    </div>
  );
}
