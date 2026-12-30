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
  Mail,
  User,
} from "lucide-react";
import { feedback, field, focus, icon, iconButton, Notice, panel, primary } from "@/components/ProfilePageUI";
import { createClient } from "../../lib/supabase/client";
import { getProfileSaveError, getUsernameAvailabilityError } from "@/lib/supabase/username";
import { USERNAME_MAX_LENGTH, validateUsername } from "@/lib/username";

function getRegisterErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (
    message.includes("already registered") ||
    message.includes("already been registered") ||
    message.includes("User already registered")
  ) {
    return "Konto z tym adresem e-mail już istnieje. Zaloguj się.";
  }
  if (message.includes("Password should be at least")) {
    return "Hasło musi mieć co najmniej 6 znaków.";
  }
  if (message.includes("valid email")) {
    return "Podaj poprawny adres e-mail.";
  }
  if (message.includes("rate limit") || message.includes("Too many requests")) {
    return "Zbyt wiele prób. Spróbuj ponownie za chwilę.";
  }
  return "Nie udało się utworzyć konta. Spróbuj ponownie.";
}

async function saveProfile(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  username: string,
  email: string,
) {
  try {
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, username, email }, { onConflict: "id" });
    return error ? getProfileSaveError(error) : null;
  } catch {
    return "Nie udało się zapisać danych profilu.";
  }
}

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const validation = validateUsername(username);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }
    const trimmedUsername = validation.username;
    if (password !== confirmPassword) {
      setError("Hasła muszą być identyczne");
      return;
    }
    if (!email.trim() || !password) {
      setError("Podaj adres e-mail i hasło.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const availabilityError = await getUsernameAvailabilityError(supabase, trimmedUsername);
      if (availabilityError) {
        setError(availabilityError);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { username: trimmedUsername },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setError(getRegisterErrorMessage(error));
        return;
      }

      if (
        data.user &&
        data.user.identities &&
        data.user.identities.length === 0
      ) {
        setError("Konto z tym adresem e-mail już istnieje. Zaloguj się.");
        return;
      }

      if (data.session) {
        const profileError = await saveProfile(supabase, data.session.user.id, trimmedUsername, email.trim());
        if (profileError) {
          setError(`Konto zostało utworzone. ${profileError} Przejdź do edycji profilu, aby uzupełnić dane.`);
          return;
        }
        router.replace("/");
        router.refresh();
        return;
      }

      setSuccess(
        "Sprawdź skrzynkę e-mail, aby potwierdzić konto. Po zalogowaniu sprawdź nazwę użytkownika w edycji profilu.",
      );
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(getRegisterErrorMessage(err));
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
            <h1 className="text-2xl font-medium">Utwórz konto</h1>
            <p className="mt-2 text-sm text-sh-secondary">
              Zarejestruj się, aby korzystać z SpotHub w pełni
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="space-y-2">
              <label
                htmlFor="username"
                className="block text-xs font-normal text-sh-secondary"
              >
                Nazwa użytkownika (maks. {USERNAME_MAX_LENGTH} znaki)
              </label>
              <div className="relative">
                <User {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                  className={`${field} h-11 pr-3`}
                />
              </div>
            </div>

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
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-xs font-normal text-sh-secondary"
              >
                Hasło
              </label>
              <div className="relative">
                <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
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

            <div className="space-y-2">
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-normal text-sh-secondary"
              >
                Powtórz hasło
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

            <label className="flex cursor-pointer items-start gap-3 text-sm text-sh-secondary">
              <input
                type="checkbox"
                required
                className={`mt-0.5 h-4 w-4 shrink-0 accent-purple-500 ${focus} ${feedback}`}
              />
              <span className="leading-relaxed">
                Akceptuję{" "}
                <Link
                  href="/terms-of-service"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-medium text-sh-text underline underline-offset-4 hover:text-purple-400 ${focus} ${feedback}`}
                >
                  Regulamin serwisu
                </Link>{" "}
                oraz zapoznałem się z{" "}
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-medium text-sh-text underline underline-offset-4 hover:text-purple-400 ${focus} ${feedback}`}
                >
                  Polityką prywatności
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className={`w-full ${primary}`}
            >
              {loading && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
              Zarejestruj się
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-sh-secondary">
           <Link
              href="/login"
              className={`font-medium text-sh-secondary hover:text-sh-text ${focus} ${feedback}`}
            >
              Masz już konto?{" "}
            </Link>
            <Link
              href="/login"
              className={`font-medium text-purple-500 hover:text-purple-400 ${focus} ${feedback}`}
            >
              Zaloguj się
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
