"use client";

import { useEffect, useRef, useState } from "react";
import ProfileSort from "./ProfileSort";
import CatalogRow from "./CatalogRow";
import { Bookmark, Eye } from "lucide-react";
import { EmptyLibrary, heading, icon } from "./ProfilePageUI";
import StarRating from "./StarRating";
import WatchlistButton from "./WatchlistButton";

export type WatchlistItem = {
  watchlistCreatedAt: string;
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  description: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
  rating: number;
};

type SortMode = "newest" | "oldest";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Najpóźniej dodane" },
  { value: "oldest", label: "Najwcześniej dodane" },
];

function formatEpisodeLabel(
  season: number | null,
  episode: number | null,
): string | null {
  if (season === null || episode === null) {
    return null;
  }
  return `S${season}E${episode}`;
}

export default function WatchlistContent({
  items: initialItems,
  userId,
}: {
  items: WatchlistItem[];
  userId: string;
}) {
  const [items, setItems] = useState<WatchlistItem[]>(initialItems);
  const [sort, setSort] = useState<SortMode>("newest");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isEmpty = items.length === 0;

  const sorted = [...items].sort((a, b) => {
    const aTime = new Date(a.watchlistCreatedAt).getTime();
    const bTime = new Date(b.watchlistCreatedAt).getTime();
    if (Number.isNaN(aTime)) return 1;
    if (Number.isNaN(bTime)) return -1;
    return sort === "oldest" ? aTime - bTime : bTime - aTime;
  });

  function handleRemoved(videoId: string) {
    setItems((prev) => prev.filter((item) => item.id !== videoId));
  }

  return (
    <div className="max-w-7xl text-sh-text">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={heading}>Do obejrzenia</h1>
        {!isEmpty && (
          <div className="relative ml-auto" ref={menuRef}>
            <ProfileSort options={SORT_OPTIONS} value={sort} open={menuOpen} onOpen={setMenuOpen} onSelect={setSort} />
          </div>
        )}
      </div>
      {isEmpty ? (
        <EmptyLibrary symbol={Bookmark} title="Twoja lista Do Obejrzenia jest pusta!" href="/" action="Przeglądaj">
          Odkrywaj więcej filmów
        </EmptyLibrary>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {sorted.map((item) => {
            const label = formatEpisodeLabel(item.season, item.episode);
            const title = item.title ?? "Bez tytułu";
            const description = item.description ?? "";
            const views =
              typeof item.views_count === "number" ? item.views_count : 0;

            return (
              <div key={item.id} className="pb-4 [&>article]:pb-0 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-sh-secondary">
                <CatalogRow
                  href={`/watch/${item.id}`}
                  title={title}
                  variant="episode"
                  label={label ?? undefined}
                  description={description}
                  thumbnail={item.thumbnail_url}
                />
                <div className="mt-1 flex min-h-10 max-w-full flex-wrap items-center justify-between gap-1 text-xs tabular-nums text-sh-muted md:w-80">
                  <span className="flex items-center gap-1 sm:gap-2">
                    <StarRating value={item.rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5] max-sm:[&_span]:gap-0" />
                    <span aria-hidden="true">{item.rating.toFixed(1)}</span>
                  </span>
                  <div className="ml-auto flex items-center gap-1 sm:gap-2">
                    <span className="flex items-center gap-1 sm:gap-2"><Eye {...icon} /> {views}</span>
                    <WatchlistButton
                      videoId={item.id}
                      userId={userId}
                      initialInWatchlist
                      variant="home"
                      onToggle={(next) => {
                        if (!next) {
                          handleRemoved(item.id);
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
