"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Cropper from "react-easy-crop";
import type { Area } from "react-easy-crop";
import { Loader2, Pen, User } from "lucide-react";
import NextImage from "next/image";
import ProfileDialog from "@/components/ProfileDialog";
import { field, heading, icon, Notice, panel, primary, secondary } from "@/components/ProfilePageUI";
import { createClient } from "../../../../lib/supabase/client";
import { useUserLibrary } from "@/components/user-library-context";
import { getProfileSaveError, getUsernameAvailabilityError } from "@/lib/supabase/username";
import { USERNAME_MAX_LENGTH, validateUsername } from "@/lib/username";

const BIO_MAX_LENGTH = 500;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Nie udało się wczytać zdjęcia"));
    image.src = src;
  });
}

async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  const image = await loadImage(imageSrc);

  const width = Math.round(pixelCrop.width);
  const height = Math.round(pixelCrop.height);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Nie udało się utworzyć kontekstu canvas");
  }

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    width,
    height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Nie udało się przyciąć zdjęcia"));
        }
      },
      "image/webp",
      0.9,
    );
  });
}

export default function EditProfilePage() {
  const router = useRouter();
  const { refreshProfile } = useUserLibrary();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [initialUsername, setInitialUsername] = useState("");
  const [email, setEmail] = useState("");
  const [initialEmail, setInitialEmail] = useState("");
  const [bio, setBio] = useState("");
  const [initialBio, setInitialBio] = useState("");
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null);

  const [newAvatarBlob, setNewAvatarBlob] = useState<Blob | null>(null);
  const [newAvatarPreview, setNewAvatarPreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(async ({ data: { user }, error: authError }) => {
        if (!mounted) return;
        if (authError) throw authError;

        if (!user) {
          router.push("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("username, avatar_url, bio")
          .eq("id", user.id)
          .maybeSingle();
        if (!mounted) return;
        if (profileError) throw profileError;
        setUserId(user.id);

        const initialEmailValue = user.email ?? "";
        setEmail(initialEmailValue);
        setInitialEmail(initialEmailValue);

        const initialUsernameValue = profile?.username ?? "";
        const initialBioValue = profile?.bio ?? "";
        setCurrentAvatarUrl(profile?.avatar_url ?? null);

        setUsername(initialUsernameValue);
        setInitialUsername(initialUsernameValue);
        setBio(initialBioValue);
        setInitialBio(initialBioValue);

        if (mounted) {
          setLoading(false);
        }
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
    previewUrlRef.current = newAvatarPreview;
  }, [newAvatarPreview]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!success) return;

    const timeout = setTimeout(() => {
      setSuccess(null);
    }, 5000);

    return () => clearTimeout(timeout);
  }, [success]);

  function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setSuccess(null);
    const imageUrl = URL.createObjectURL(file);
    setSelectedImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCropModalOpen(true);

    event.target.value = "";
  }

  function closeCropModal() {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }
    setSelectedImage(null);
    setCroppedAreaPixels(null);
    setCropModalOpen(false);
  }

  async function handleCropDone() {
    if (!selectedImage || !croppedAreaPixels) {
      setError("Wybierz obszar zdjęcia i spróbuj ponownie.");
      return;
    }

    try {
      const blob = await getCroppedImg(selectedImage, croppedAreaPixels);

      if (newAvatarPreview) {
        URL.revokeObjectURL(newAvatarPreview);
      }

      const previewUrl = URL.createObjectURL(blob);
      setNewAvatarBlob(blob);
      setNewAvatarPreview(previewUrl);
    } catch {
      setError("Nie udało się przyciąć zdjęcia. Spróbuj ponownie.");
    } finally {
      closeCropModal();
    }
  }

  function handleCancel() {
    setUsername(initialUsername);
    setEmail(initialEmail);
    setBio(initialBio);

    if (newAvatarPreview) {
      URL.revokeObjectURL(newAvatarPreview);
    }
    setNewAvatarPreview(null);
    setNewAvatarBlob(null);

    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId || saving) return;

    setError(null);
    setSuccess(null);
    const validation = validateUsername(username);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }
    const trimmedUsername = validation.username;
    const trimmedEmail = email.trim();
    const trimmedBio = bio.trim();

    setSaving(true);

    try {
      const supabase = createClient();
      if (trimmedUsername !== initialUsername) {
        const availabilityError = await getUsernameAvailabilityError(supabase, trimmedUsername, userId);
        if (availabilityError) {
          setError(availabilityError);
          return;
        }
      }

      let newAvatarUrl: string | null = null;

      if (newAvatarBlob) {
        const filePath = `${userId}/${Date.now()}.webp`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, newAvatarBlob, {
            contentType: "image/webp",
            cacheControl: "3600",
          });

        if (uploadError) {
          setError("Nie udało się przesłać zdjęcia profilowego. Spróbuj ponownie.");
          return;
        }

        const { data: urlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(filePath);

        newAvatarUrl = urlData.publicUrl;
      }

      if (trimmedEmail !== initialEmail.trim()) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: trimmedEmail,
        });

        if (emailError) {
          setError("Nie udało się zmienić adresu e-mail. Spróbuj ponownie.");
          return;
        }
      }

      const profilePayload: {
        id: string;
        username: string;
        avatar_url?: string;
        bio?: string;
      } = {
        id: userId,
        username: trimmedUsername,
        bio: trimmedBio,
      };

      if (newAvatarUrl) {
        profilePayload.avatar_url = newAvatarUrl;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(profilePayload, { onConflict: "id" });

      if (profileError) {
        setError(getProfileSaveError(profileError));
        return;
      }

      await refreshProfile();
      setSuccess("Zmiany zostały zapisane.");

      setUsername(trimmedUsername);
      setEmail(trimmedEmail);
      setBio(trimmedBio);
      setInitialUsername(trimmedUsername);
      setInitialEmail(trimmedEmail);
      setInitialBio(trimmedBio);

      if (newAvatarUrl) {
        setCurrentAvatarUrl(newAvatarUrl);
      }

      if (newAvatarPreview) {
        URL.revokeObjectURL(newAvatarPreview);
      }
      setNewAvatarPreview(null);
      setNewAvatarBlob(null);
    } catch {
      setError("Nie udało się zapisać zmian. Spróbuj ponownie.");
    } finally {
      setSaving(false);
    }
  }

  const displayedAvatar = newAvatarPreview ?? currentAvatarUrl;
  const hasNewImage = newAvatarBlob !== null;
  const usernameChanged = username.trim() !== initialUsername;
  const emailChanged = email.trim() !== initialEmail.trim();
  const bioChanged = bio.trim() !== initialBio.trim();
  const isDirty = hasNewImage || usernameChanged || emailChanged || bioChanged;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 {...icon} className="animate-spin motion-reduce:animate-none text-purple-500" />
      </div>
    );
  }

  if (!userId) {
    return <Notice error>Nie udało się wczytać profilu. Odśwież stronę i spróbuj ponownie.</Notice>;
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className={heading}>Edytuj dane</h1>
      <div className={`mt-8 ${panel}`}>
        <section className="flex flex-col items-center">
          {displayedAvatar ? (
            <NextImage
              width={128}
              height={128}
              unoptimized
              src={displayedAvatar}
              alt="Zdjęcie profilowe"
              className="h-32 w-32 rounded-full border border-sh-line object-cover"
            />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-full border border-sh-line bg-sh-panel">
              <User {...icon} className="text-sh-muted" />
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`mt-4 ${secondary}`}
          >
            {displayedAvatar
              ? "Zmień zdjęcie profilowe"
              : "Dodaj zdjęcie profilowe"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
        </section>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="space-y-2">
            <label htmlFor="bio" className="block text-xs font-normal text-sh-secondary">
              Biografia
            </label>
            <div className="relative">
              <Pen {...icon} className="pointer-events-none absolute left-3 top-3 text-sh-muted" />
              <textarea
                id="bio"
                rows={4}
                maxLength={BIO_MAX_LENGTH}
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  setSuccess(null);
                }}
                placeholder="Opowiedz coś o sobie..."
                className={`${field} block min-h-11 resize-y py-3 pr-3 pb-8 leading-relaxed`}
              />
              <span className="pointer-events-none absolute bottom-3 right-3 text-xs tabular-nums text-sh-muted">
                {bio.length}/{BIO_MAX_LENGTH}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="username" className="block text-xs font-normal text-sh-secondary">
              Nazwa użytkownika (maks. {USERNAME_MAX_LENGTH} znaki)
            </label>
            <div className="relative">
              <Pen {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setSuccess(null);
                }}
                autoComplete="username"
                className={`${field} h-11 pr-3`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-xs font-normal text-sh-secondary">
              Adres E-mail
            </label>
            <div className="relative">
              <Pen {...icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sh-muted" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setSuccess(null);
                }}
                autoComplete="email"
                className={`${field} h-11 pr-3`}
              />
            </div>
          </div>

          {error && <Notice error>{error}</Notice>}
          {success && <Notice>{success}</Notice>}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancel}
              className={secondary}
            >
              Anuluj
            </button>

            <button
              type="submit"
              disabled={!isDirty || saving}
              className={primary}
            >
              {saving && <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />}
              {saving ? "Zapisywanie..." : "Zapisz zmiany"}
            </button>
          </div>
        </form>
      </div>

      {cropModalOpen && selectedImage && (
        <ProfileDialog title="Przytnij zdjęcie" onDismiss={closeCropModal}>
          <div className="relative h-72 w-full overflow-hidden rounded-lg bg-sh-page">
            <Cropper
              image={selectedImage}
              crop={crop}
              zoom={zoom}
              aspect={1}
              minZoom={1}
              maxZoom={3}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, areaPixels) =>
                setCroppedAreaPixels(areaPixels)
              }
            />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <label htmlFor="avatar-zoom" className="text-xs text-sh-muted">Zoom</label>
            <input
              id="avatar-zoom"
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="h-11 min-w-0 flex-1 cursor-pointer accent-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
            />
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={closeCropModal}
              className={secondary}
            >
              Anuluj
            </button>
            <button
              type="button"
              onClick={handleCropDone}
              className={primary}
            >
              Gotowe
            </button>
          </div>
        </ProfileDialog>
      )}
    </div>
  );
}
