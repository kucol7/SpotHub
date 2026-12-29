"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import VideoThumbnail from "./VideoThumbnail";
import FavoriteCard, { favoriteTitle, feedback, focus } from "./FavoriteCard";
import { createClient } from "../lib/supabase/client";

export type FavoriteVideo = {
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  seriesName: string | null;
  thumbnailUrl: string | null;
  viewsCount: number | null;
  rating: number;
};

export type FavoriteItem = {
  position: number;
  video: FavoriteVideo;
};

type FavoritesSectionProps = {
  userId: string;
  initialFavorites: FavoriteItem[];
};

type CatalogVideo = FavoriteVideo;

type ModalMode = "add" | "edit" | null;

const SLOT_POSITIONS = [1, 2, 3] as const;

const control = `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-sh-line bg-sh-panel text-sm font-medium text-sh-text hover:bg-sh-hover disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${feedback}`;

export default function FavoritesSection({
  userId,
  initialFavorites,
}: FavoritesSectionProps) {
  const router = useRouter();
  const [favorites, setFavorites] = useState<FavoriteItem[]>(initialFavorites);
  const [catalogItems, setCatalogItems] = useState<CatalogVideo[] | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [targetPosition, setTargetPosition] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const slots = useRef<HTMLElement>(null);

  const closeModal = useCallback(() => {
    setModalMode(null);
    setTargetPosition(null);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !modalMode) return;
    const section = slots.current;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      section?.querySelector<HTMLButtonElement>(`[data-slot="${targetPosition}"]`)?.focus();
    };
  }, [modalMode, targetPosition]);
  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  }

  function isFavorite(videoId: string): boolean {
    return favorites.some((favorite) => favorite.video.id === videoId);
  }

  async function loadCatalog() {
    if (catalogItems !== null || loadingCatalog) return;
    setLoadingCatalog(true);
    setCatalogError(false);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("watched_history")
        .select("videos(id, season, episode, title, series_name, thumbnail_url, views_count)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const videos = data.flatMap(({ videos }) => {
        const video = Array.isArray(videos) ? videos[0] : videos;
        return video ? [video] : [];
      });
      if (!videos.length) {
        setCatalogItems([]);
        return;
      }
      const ids = videos.map((video) => video.id);
      const { data: stats, error: statsError } = await supabase
        .from("video_rating_stats")
        .select("video_id, average_rating, rating_count")
        .in("video_id", ids);
      if (statsError) throw statsError;

      const ratings = new Map(stats.map((row) => [row.video_id, Number(row.average_rating ?? 0)]));
      setCatalogItems(videos.map((video) => ({
        id: video.id,
        season: video.season,
        episode: video.episode,
        title: video.title,
        seriesName: video.series_name,
        thumbnailUrl: video.thumbnail_url,
        viewsCount: video.views_count,
        rating: ratings.get(video.id) ?? 0,
      })));
    } catch {
      setCatalogError(true);
    } finally {
      setLoadingCatalog(false);
    }
  }

  function openModal(mode: "add" | "edit", position: number) {
    setTargetPosition(position);
    setModalMode(mode);
    void loadCatalog();
  }

  async function handleRemoveFavorite(videoId: string) {
    if (removingId) {
      return;
    }
    setRemovingId(videoId);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("user_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("video_id", videoId);

      if (error) {
        throw error;
      }

      setFavorites((prev) =>
        prev.filter((favorite) => favorite.video.id !== videoId),
      );
      router.refresh();
      showToast("Usunięto z ulubionych");
    } catch {
      showToast("Nie udało się usunąć. Spróbuj ponownie.");
    } finally {
      setRemovingId(null);
    }
  }
  async function handleSelect(video: FavoriteVideo) {
    const videoId = video.id;
    if (saving || removingId || targetPosition === null || isFavorite(videoId)) {
      return;
    }
    setSaving(true);

    try {
      const supabase = createClient();

      const position = targetPosition;

      const exists = favorites.some((item) => item.position === position);
      const { error } = exists
        ? await supabase
            .from("user_favorites")
            .update({ video_id: videoId })
            .eq("user_id", userId)
            .eq("position", position)
        : await supabase
            .from("user_favorites")
            .insert({ user_id: userId, video_id: videoId, position });

      if (error) throw error;
      setFavorites((prev) => [
        ...prev.filter((item) => item.position !== position),
        { position, video },
      ]);
      router.refresh();
      closeModal();
    } catch {
      showToast("Nie udało się zapisać. Spróbuj ponownie.");
    } finally {
      setSaving(false);
    }
  }
  const notification = toast && (
    <div role="status" className="fixed bottom-6 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm text-sh-text">
      {toast}
    </div>
  );

  return (
    <>
      <section ref={slots}>
        <h2 className="mb-4 border-l-4 border-purple-500 pl-4 text-xl font-medium text-sh-text">
          Ulubione
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SLOT_POSITIONS.map((position) => {
            const favorite = favorites.find((item) => item.position === position);
            if (!favorite) {
              return (
                <button
                  key={position}
                  data-slot={position}
                  type="button"
                  onClick={() => openModal("add", position)}
                  aria-label="Dodaj ulubiony film"
                  className={`grid aspect-video w-full cursor-pointer place-items-center self-start rounded-lg border border-dashed border-sh-line text-sh-secondary hover:border-purple-500 hover:bg-sh-hover hover:text-purple-400 focus-visible:text-purple-400 ${feedback} ${focus}`}
                >
                  <Plus size={18} strokeWidth={1.5} aria-hidden="true" />
                </button>
              );
            }
            return (
              <FavoriteCard
                key={position}
                video={favorite.video}
                action={
                  <button
                    type="button"
                    data-slot={position}
                    onClick={() => openModal("edit", position)}
                    className={`${control} absolute top-2 right-2 z-10 px-3 py-2`}
                  >
                    <Pencil size={18} strokeWidth={1.5} aria-hidden="true" />
                    Edytuj
                  </button>
                }
              />
            );
          })}
        </div>
      </section>
      {modalMode ? (
        <dialog
          ref={dialogRef}
          aria-label="Wybierz film do ulubionych"
          aria-describedby="favorites-description"
          onCancel={closeModal}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
          className="fixed inset-0 m-auto max-h-none w-full max-w-none bg-transparent p-4 backdrop:bg-black/70"
        >
          <div className="sh-panel mx-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-sh-line p-6">
              <div className="min-w-0">
                <h3 className="text-xl font-medium">Wybierz film z katalogu</h3>
                <p id="favorites-description" className="mt-1 text-sm text-sh-secondary">
                  {modalMode === "edit"
                    ? "Wybierz film, który zastąpi obecny w tym miejscu."
                    : "Wybierz film, który chcesz dodać do ulubionych."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Zamknij okno"
                className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text ${focus} ${feedback}`}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain p-6">
              {catalogError ? (
                <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center text-sh-secondary">
                  Nie udało się pobrać katalogu.
                  <button type="button" onClick={loadCatalog} className={`${control} px-4 py-2`}>
                    Spróbuj ponownie
                  </button>
                </div>
              ) : catalogItems === null ? (
                <div role="status" className="flex items-center justify-center gap-2 py-8 text-sh-secondary">
                  <Loader2 size={18} strokeWidth={1.5} aria-hidden="true" className="motion-safe:animate-spin" />
                  Ładowanie katalogu…
                </div>
              ) : catalogItems.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <p role="status" className="font-medium">Twój katalog jest pusty.</p>
                  <p className="mt-2 max-w-md text-sm text-sh-secondary">
                    Najpierw dodaj obejrzane filmy do swojego katalogu, aby móc
                    wybrać je jako ulubione.
                  </p>
                  <Link href="/profile/catalog" className={`sh-primary mt-6 px-4 py-2 ${focus} ${feedback}`}>
                    Przejdź do Mojego Katalogu
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={saving || removingId !== null}>
                  {catalogItems.map((video) => {
                    const title = favoriteTitle(video);
                    const added = isFavorite(video.id);
                    return (
                      <div key={video.id} className="relative min-w-0">
                        <button
                          type="button"
                          onClick={() => handleSelect(video)}
                          disabled={added || saving || removingId !== null}
                          className={`group block w-full cursor-pointer rounded-lg text-left disabled:cursor-not-allowed ${focus}`}
                        >
                          <span className="mb-2 block truncate text-xs text-sh-muted">
                            {video.seriesName ?? "Film"}
                          </span>
                          <VideoThumbnail src={video.thumbnailUrl} alt={title} className="rounded-lg" showPlayOnHover={false} />
                          <span className={`mt-3 block text-base font-medium tabular-nums wrap-anywhere text-sh-text group-enabled:group-hover:text-purple-400 group-focus-visible:text-purple-400 ${feedback}`}>
                            {title}
                          </span>
                        </button>
                        {added && (
                          <div className="absolute inset-x-0 top-6 grid aspect-video place-items-center rounded-lg bg-black/45">
                            <button
                              type="button"
                              onClick={() => handleRemoveFavorite(video.id)}
                              disabled={saving || removingId !== null}
                              aria-label={`Usuń z ulubionych: ${title}`}
                              title="Usuń z ulubionych"
                              className={`${control} size-10`}
                            >
                              {removingId === video.id ? (
                                <Loader2 size={18} strokeWidth={1.5} aria-hidden="true" className="motion-safe:animate-spin" />
                              ) : (
                                <X size={18} strokeWidth={1.5} aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          {notification}
        </dialog>
      ) : notification}
    </>
  );
}
