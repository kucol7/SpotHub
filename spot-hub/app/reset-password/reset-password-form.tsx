"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { field, icon, iconButton, Notice, panel, primary, secondary } from "@/components/ProfilePageUI";
import { createClient } from "../../lib/supabase/client";

function getResetPasswordErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("Password should be at least")) {
    return "Hasło musi mieć co najmniej 6 znaków.";
  }
  if (
    message.includes("different from the old password") ||
    message.includes("New password should be different")
  ) {
    return "Nowe hasło musi się różnić od starego.";
  }
  if (message.includes("rate limit") || message.includes("Too many requests")) {
    return "Zbyt wiele prób. Spróbuj ponownie za chwilę.";
  }
  return "Nie udało się zmienić hasła. Spróbuj ponownie.";
}

export function ResetPasswordForm() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setHasSession(Boolean(session));
        setChecking(false);
      })
      .catch(() => {
        if (mounted) {
          setHasSession(false);
          setChecking(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setHasSession(Boolean(session));
        setChecking(false);
      } else if (event === "SIGNED_OUT") {
        setHasSession(false);
        setChecking(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Hasła muszą być identyczne");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setError(getResetPasswordErrorMessage(error));
        return;
      }

      setSuccess("Hasło zostało pomyślnie zmienione");
      setNewPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        router.replace("/profile/me");
        router.refresh();
      }, 2000);
    } catch (err) {
      setError(getResetPasswordErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-sh-page p-4 text-sh-text">
        <Loader2 {...icon} className="animate-spin motion-reduce:animate-none text-purple-500" />
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-sh-page p-4 text-sh-text">
        <div className="mx-auto w-full max-w-md">
          <div className={panel}>
            <div className="flex flex-col items-center text-center">
              <AlertTriangle {...icon} className="mb-4 text-red-400" />
              <h1 className="text-2xl font-medium">
                Link nieaktywny
              </h1>
              <p className="mt-2 text-sm text-sh-secondary">
                Link do resetowania hasła wygasł lub jest nieprawidłowy
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <Link
                href="/forgot-password"
                className={`w-full hover:bg-purple-400 ${primary}`}
              >
                Wyślij link ponownie
              </Link>
              <Link
                href="/login"
                className={`w-full ${secondary}`}
              >
                Wróć do logowania
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-sh-page p-4 text-sh-text">
      <div className="mx-auto w-full max-w-md">
        <div className={panel}>
          <div className="flex flex-col items-center text-center">
            <h1 className="text-2xl font-medium">
              Ustaw nowe hasło
            </h1>
            <p className="mt-2 text-sm text-sh-secondary">
              Wpisz nowe hasło, aby odzyskać dostęp do konta
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="newPassword"
                className="block text-xs font-normal text-sh-secondary"
              >
                Nowe hasło
              </label>
              <div className="relative">
                <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className={`${field} h-11 pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((value) => !value)}
                  aria-label={showNewPassword ? "Ukryj hasło" : "Pokaż hasło"}
                  className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
                >
                  {showNewPassword ? (
                    <EyeOff {...icon} />
                  ) : (
                    <Eye {...icon} />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-normal text-sh-secondary"
              >
                Powtórz nowe hasło
              </label>
              <div className="relative">
                <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className={`${field} h-11 pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  aria-label={
                    showConfirmPassword ? "Ukryj hasło" : "Pokaż hasło"
                  }
                  className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
                >
                  {showConfirmPassword ? (
                    <EyeOff {...icon} />
                  ) : (
                    <Eye {...icon} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <Notice error>{error}</Notice>
            )}

            {success && (
              <Notice>{success}</Notice>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full ${primary}`}
            >
              {loading && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
              Zmień hasło
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
