"use client";

import { useEffect, useRef, useState } from "react";
import ProfileSort from "./ProfileSort";
import FavoriteCard from "./FavoriteCard";
import { Film, Loader2, MoreHorizontal, Trash2 } from "lucide-react";
import { EmptyLibrary, feedback, heading, icon, iconButton, Notice } from "./ProfilePageUI";
import { createClient } from "../lib/supabase/client";
import { useUserLibrary } from "./user-library-context";

export type CatalogItem = {
  watchedAt: string;
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  seriesName: string | null;
  thumbnailUrl: string | null;
  viewsCount: number | null;
  rating: number;
};

type SortMode =
  | "newest"
  | "oldest"
  | "views-desc"
  | "views-asc"
  | "rating-desc"
  | "rating-asc";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Data dodania: Najnowsze" },
  { value: "oldest", label: "Data dodania: Najstarsze" },
  { value: "views-desc", label: "Wyświetlenia: Najwyższe" },
  { value: "views-asc", label: "Wyświetlenia: Najniższe" },
  { value: "rating-desc", label: "Oceny: Najwyższe" },
  { value: "rating-asc", label: "Oceny: Najniższe" },
];

function toTimestamp(value: string): number {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function toViews(value: number | null): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export default function CatalogContent({
  items: initialItems,
  userId,
}: {
  items: CatalogItem[];
  userId: string;
}) {
  const [items, setItems] = useState<CatalogItem[]>(initialItems);
  const [sort, setSort] = useState<SortMode>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { setWatched } = useUserLibrary();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setSortOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuId(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  }

  const isEmpty = items.length === 0;

  const sorted = [...items].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return toTimestamp(a.watchedAt) - toTimestamp(b.watchedAt);
      case "views-desc":
        return toViews(b.viewsCount) - toViews(a.viewsCount);
      case "views-asc":
        return toViews(a.viewsCount) - toViews(b.viewsCount);
      case "rating-desc":
        return b.rating - a.rating;
      case "rating-asc":
        return a.rating - b.rating;
      case "newest":
      default:
        return toTimestamp(b.watchedAt) - toTimestamp(a.watchedAt);
    }
  });

  async function handleDelete(videoId: string) {
    if (!userId || deletingId) {
      return;
    }

    setDeletingId(videoId);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("watched_history")
        .delete()
        .eq("user_id", userId)
        .eq("video_id", videoId);

      if (error) {
        throw error;
      }

      setItems((prev) => prev.filter((item) => item.id !== videoId));
      setWatched(videoId, false);
      setMenuId(null);
    } catch {
      showToast("Nie udało się usunąć z katalogu. Spróbuj ponownie.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="text-sh-text">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={heading}>Mój Katalog</h1>
        {!isEmpty && (
          <div className="relative ml-auto" ref={sortRef}>
            <ProfileSort options={SORT_OPTIONS} value={sort} open={sortOpen} onOpen={setSortOpen} onSelect={setSort} />
          </div>
        )}
      </div>
      {isEmpty ? (
        <EmptyLibrary symbol={Film} title="Twój katalog jest pusty!" href="/" action="Przeglądaj">
          Odkrywaj więcej filmów
        </EmptyLibrary>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sorted.map((item) => (
            <div key={item.id} className="flex min-w-0 flex-col gap-1 [&>article]:grow">
              <div className="flex items-center justify-between">
                <span className="text-xs tabular-nums text-sh-muted">{formatDate(item.watchedAt)}</span>
                <div
                  className="relative"
                  ref={menuId === item.id ? menuRef : undefined}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setMenuId(null);
                      event.currentTarget.querySelector("button")?.focus();
                    }
                  }}
                  onBlur={(event) => {
                    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuId(null);
                  }}
                >
                  <button
                    type="button"
                    aria-label="Opcje filmu"
                    aria-expanded={menuId === item.id}
                    onClick={() => setMenuId((prev) => prev === item.id ? null : item.id)}
                    className={`border border-sh-line bg-sh-panel ${iconButton}`}
                  >
                    <MoreHorizontal {...icon} />
                  </button>
                  {menuId === item.id && (
                    <div className="sh-panel absolute right-0 z-20 mt-2 w-48 p-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className={`sh-menu-row cursor-pointer text-red-400! hover:text-red-300! focus-visible:inset-ring focus-visible:inset-ring-sh-secondary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${feedback}`}
                      >
                        {deletingId === item.id ? (
                          <Loader2 {...icon} className="animate-spin motion-reduce:animate-none" />
                        ) : (
                          <Trash2 {...icon} />
                        )}
                        Usuń z katalogu
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <FavoriteCard video={item} />
            </div>
          ))}
        </div>
      )}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2">
          <Notice error>{toast}</Notice>
        </div>
      )}
    </div>
  );
}
