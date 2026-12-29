"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
} from "lucide-react";
import { feedback, field, focus, icon, iconButton, Notice, panel, primary } from "@/components/ProfilePageUI";

type LoginFormProps = {
  next: string;
  initialError: string | null;
};

function safeRedirectPath(value: string): string {
  if (value && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/";
}

export function LoginForm({ next, initialError }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [redirectTo] = useState(() => safeRedirectPath(next));

  const trimmedIdentifier = identifier.trim();
  const forgotPasswordHref = trimmedIdentifier.includes("@")
    ? `/forgot-password?email=${encodeURIComponent(trimmedIdentifier)}`
    : "/forgot-password";
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const identifierValue = identifier.trim();

    if (!identifierValue || !password) {
      setError("Podaj nazwę użytkownika lub adres e-mail oraz hasło.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifierValue, password }),
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Nie udało się zalogować. Spróbuj ponownie.");
        return;
      }

      window.dispatchEvent(new Event("spot-hub:login"));
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("Nie udało się zalogować. Spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sh-page p-4 text-sh-text">

      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className={`mb-6 inline-flex items-center gap-2 text-sm font-medium text-sh-secondary hover:text-sh-text ${focus} ${feedback}`}
        >
          <ArrowLeft {...icon} />
          Wróć na stronę główną
        </Link>

        <div className={panel}>
          <div className="flex flex-col items-center text-center">
            <h1 className="text-2xl font-medium">Witaj ponownie</h1>
            <p className="mt-2 text-sm text-sh-secondary">
              Zaloguj się, aby uzyskać dostęp do wszystkich funkcji
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="identifier"
                className="block text-xs font-normal text-sh-secondary"
              >
                Nazwa użytkownika / Email
              </label>
              <div className="relative">
                <User {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                  className={`${field} h-11 pr-3`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-normal text-sh-secondary"
                >
                  Hasło
                </label>
                <Link
                  href={forgotPasswordHref}
                  className={`text-xs text-sh-secondary hover:text-purple-400 ${focus} ${feedback}`}
                >
                  Zapomniałeś hasła?
                </Link>
              </div>
              <div className="relative">
                <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className={`${field} h-11 pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
                  className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
                >
                  {showPassword ? (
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

            <button
              type="submit"
              disabled={loading}
              className={`w-full ${primary}`}
            >
              {loading && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
              Zaloguj się
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-sh-secondary">
            <Link
              href="/register"
              className={`font-medium text-sh-secondary hover:text-sh-text ${focus} ${feedback}`}
            >
              Nie masz jeszcze konta?{" "}
            </Link>
            <Link
              href="/register"
              className={`font-medium text-purple-500 hover:text-purple-400 ${focus} ${feedback}`}
            >
              Zarejestruj się
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
