"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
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
    <div className="flex items-center justify-between gap-6 border-b border-zinc-800/80 py-5">
      <div className="max-w-xl">
        <h2 className="text-base font-medium text-white">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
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
    <div>
      <h1 className="text-2xl font-bold text-white">Ustawienia</h1>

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
              className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                isAutoplayEnabled ? "bg-purple-600" : "bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                  isAutoplayEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          }
        />
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
