"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Mail,
} from "lucide-react";
import { feedback, field, focus, icon, Notice, panel, primary } from "@/components/ProfilePageUI";
import { createClient } from "../../lib/supabase/client";

type ForgotPasswordFormProps = {
  initialEmail: string;
};

function getForgotPasswordErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("rate limit") || message.includes("Too many requests")) {
    return "Zbyt wiele prób. Spróbuj ponownie za chwilę.";
  }
  return "Nie udało się wysłać linku. Spróbuj ponownie.";
}

export function ForgotPasswordForm({ initialEmail }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Podaj adres e-mail.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Podaj poprawny adres e-mail.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        setError(getForgotPasswordErrorMessage(error));
        return;
      }

      setSuccess(
        "Wysłaliśmy link do zresetowania hasła na podany adres e-mail. Sprawdź swoją skrzynkę odbiorczą (oraz folder Spam).",
      );
    } catch (err) {
      setError(getForgotPasswordErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-sh-page p-4 text-sh-text">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/login"
          className={`mb-6 inline-flex items-center gap-2 text-sm font-medium text-sh-secondary hover:text-sh-text ${focus} ${feedback}`}
        >
          <ArrowLeft {...icon} />
          Wróć do logowania
        </Link>

        <div className={panel}>
          <div className="flex flex-col items-center text-center">
            <h1 className="text-2xl font-medium">Zresetuj hasło</h1>
            <p className="mt-2 text-sm text-sh-secondary">
              Podaj adres e-mail, na który wyślemy link do resetowania hasła
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-xs font-normal text-sh-secondary"
              >
                Adres e-mail
              </label>
              <div className="relative">
                <Mail {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  className={`${field} h-11 pr-3`}
                />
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
              Wyślij link do resetowania hasła
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-sh-secondary">
            <Link
              href="/login"
              className={`font-medium text-purple-500 hover:text-purple-400 ${focus} ${feedback}`}
            >
              Wróć do logowania
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
