"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, ShieldAlert, Trash2 } from "lucide-react";
import ProfileDialog from "@/components/ProfileDialog";
import { danger, feedback, focus, iconButton, field, heading, icon, Notice, panel, primary, secondary } from "@/components/ProfilePageUI";
import { createClient } from "../../../../lib/supabase/client";

function getPasswordErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("Invalid login credentials")) {
    return "Stare hasło jest nieprawidłowe.";
  }
  if (message.includes("Password should be at least")) {
    return "Nowe hasło musi mieć co najmniej 6 znaków.";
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

export default function SecurityPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [changingPassword, setChangingPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<{ text: string; error: boolean } | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(({ data: { user } }) => {
        if (!mounted) return;

        if (!user) {
          router.push("/login");
          return;
        }

        setEmail(user.email ?? "");
        setLoading(false);
      })
      .catch(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [router]);

  useEffect(() => {
    if (!success) return;

    const timeout = setTimeout(() => setSuccess(null), 5000);
    return () => clearTimeout(timeout);
  }, [success]);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setResetMessage(null);

    if (!currentPassword) {
      setError("Podaj stare hasło.");
      return;
    }
    if (!newPassword) {
      setError("Podaj nowe hasło.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Nowe hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Hasła muszą być identyczne.");
      return;
    }

    setChangingPassword(true);

    try {
      const supabase = createClient();

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });

      if (verifyError) {
        setError(getPasswordErrorMessage(verifyError));
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setError(getPasswordErrorMessage(updateError));
        return;
      }

      setSuccess("Hasło zostało zmienione.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch (err) {
      setError(getPasswordErrorMessage(err));
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    setSuccess(null);
    setResetMessage(null);

    if (!email) {
      setResetMessage({ error: true, text: "Nie udało się pobrać adresu e-mail. Zaloguj się ponownie." });
      return;
    }

    setResettingPassword(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email);

      if (error) {
        setResetMessage({ error: true, text: "Nie udało się wysłać linku resetującego. Spróbuj ponownie." });
        return;
      }

      setResetMessage({ error: false, text: `Link do zresetowania hasła został wysłany na adres ${email}.` });
    } catch {
      setResetMessage({ error: true, text: "Nie udało się wysłać linku resetującego. Spróbuj ponownie." });
    } finally {
      setResettingPassword(false);
    }
  }

  function openDeleteModal() {
    setShowDeletePassword(false);
    setDeletePassword("");
    setDeleteError(null);
    setDeleteModalOpen(true);
  }

  function closeDeleteModal() {
    if (deleting) return;
    setDeletePassword("");
    setDeleteModalOpen(false);
  }

  async function handleDeleteAccount() {
    if (deleting) return;
    setDeleteError(null);

    if (!deletePassword) {
      setDeleteError("Podaj hasło, aby potwierdzić usunięcie konta.");
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setDeleteError(
          result.error ?? "Nie udało się usunąć konta. Spróbuj ponownie.",
        );
        setDeleting(false);
        return;
      }

      setDeletePassword("");
      await createClient().auth.signOut({ scope: "local" }).catch(() => null);
      router.replace("/");
      router.refresh();
    } catch {
      setDeleteError("Nie udało się usunąć konta. Spróbuj ponownie.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 {...icon} className="animate-spin motion-reduce:animate-none text-purple-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className={heading}>Zmiana hasła</h1>
      <div className={`mt-8 ${panel}`}>
        <form onSubmit={handlePasswordSubmit} className="space-y-6">
          <div className="space-y-2">
            <label
              htmlFor="currentPassword"
              className="block text-xs font-normal text-sh-secondary"
            >
              Stare hasło
            </label>
            <div className="relative">
              <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
              <input
                id="currentPassword"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  setError(null);
                  setSuccess(null);
                }}
                autoComplete="current-password"
                required
                className={`${field} h-11 pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((value) => !value)}
                aria-label={
                  showCurrentPassword ? "Ukryj hasło" : "Pokaż hasło"
                }
                className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
              >
                {showCurrentPassword ? (
                  <EyeOff {...icon} />
                ) : (
                  <Eye {...icon} />
                )}
              </button>
            </div>
          </div>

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
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setError(null);
                  setSuccess(null);
                }}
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
              Potwierdź nowe hasło
            </label>
            <div className="relative">
              <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setError(null);
                  setSuccess(null);
                }}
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

          {error && <Notice error>{error}</Notice>}
          {success && <Notice>{success}</Notice>}

          <button
            type="submit"
            disabled={changingPassword}
            className={primary}
          >
            {changingPassword && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
            {changingPassword ? "Zmienianie..." : "Zmień hasło"}
          </button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={resettingPassword}
            className={`cursor-pointer rounded-lg text-sm text-sh-secondary underline underline-offset-4 hover:text-purple-400 disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${feedback}`}
          >
            {resettingPassword ? "Wysyłanie..." : "Zapomniałeś hasła?"}
          </button>
        </div>
        {resetMessage && (
          <div className="mt-3"><Notice error={resetMessage.error}>{resetMessage.text}</Notice></div>
        )}
      </div>

      <section className={`mt-8 ${panel}`}>
        <div className="flex items-center gap-2">
          <ShieldAlert {...icon} className="text-red-400" />
          <h2 className="text-xl font-medium text-red-400">
            Strefa zagrożenia
          </h2>
        </div>
        <p className="mt-2 text-base leading-relaxed text-sh-secondary">
          Usunięcie konta jest nieodwracalne. Wszystkie Twoje dane oraz profil
          zostaną trwale usunięte.
        </p>
        <button
          type="button"
          onClick={openDeleteModal}
          className={`mt-4 ${danger}`}
        >
          <Trash2 {...icon} />
          Usuń konto
        </button>
      </section>

      {deleteModalOpen && (
        <ProfileDialog title="Usuń konto" onDismiss={closeDeleteModal} busy={deleting}>
          <p className="text-sm text-sh-secondary">
            Ta operacja jest nieodwracalna. Podaj swoje hasło, aby potwierdzić
            usunięcie konta.
          </p>

          <div className="mt-4 space-y-2">
            <label
              htmlFor="deletePassword"
              className="block text-xs font-normal text-sh-secondary"
            >
              Hasło
            </label>
            <div className="relative">
              <Lock {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
              <input
                id="deletePassword"
                type={showDeletePassword ? "text" : "password"}
                value={deletePassword}
                onChange={(event) => {
                  setDeletePassword(event.target.value);
                  setDeleteError(null);
                }}
                autoComplete="current-password"
                className={`${field} h-11 pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowDeletePassword((value) => !value)}
                aria-label={
                  showDeletePassword ? "Ukryj hasło" : "Pokaż hasło"
                }
                className={`absolute right-1 top-1/2 -translate-y-1/2 ${iconButton}`}
              >
                {showDeletePassword ? (
                  <EyeOff {...icon} />
                ) : (
                  <Eye {...icon} />
                )}
              </button>
            </div>
          </div>

          {deleteError && <div className="mt-4"><Notice error>{deleteError}</Notice></div>}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={deleting}
              className={secondary}
            >
              Anuluj
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={deleting}
              className={danger}
            >
              {deleting && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
              {deleting ? "Usuwanie..." : "Potwierdź usunięcie"}
            </button>
          </div>
        </ProfileDialog>
      )}
    </div>
  );
}
