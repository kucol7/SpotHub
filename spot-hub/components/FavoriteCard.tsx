import Link from "next/link";
import { Eye } from "lucide-react";
import type { ReactNode } from "react";
import type { FavoriteVideo } from "./FavoritesSection";
import StarRating from "./StarRating";
import VideoThumbnail from "./VideoThumbnail";

export const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400";

function formatEpisodeLabel(season: number | null, episode: number | null) {
  return season === null || episode === null ? null : `S${season}E${episode}`;
}

export function favoriteTitle({ season, episode, title }: FavoriteVideo) {
  const name = title ?? "Bez tytułu";
  const code = formatEpisodeLabel(season, episode);
  return code ? `${code} - ${name}` : name;
}

export default function FavoriteCard({ video, action }: { video: FavoriteVideo; action?: ReactNode }) {
  const cardTitle = video.title?.trim() || "Bez tytułu";
  const series = [video.seriesName?.trim(), formatEpisodeLabel(video.season, video.episode)]
    .filter(Boolean).join(" - ");
  const label = series ? `${series} - ${cardTitle}` : cardTitle;
  const views = typeof video.viewsCount === "number" && Number.isFinite(video.viewsCount) ? video.viewsCount : 0;

  return (
    <article className="relative flex min-w-0 flex-col">
      <Link
        href={`/watch/${video.id}`}
        aria-label={label}
        className="group block grow wrap-anywhere after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-sh-secondary"
      >
        <VideoThumbnail src={video.thumbnailUrl} alt={label} className="rounded-lg" />
        <h3 className={`mt-3 text-base font-medium tabular-nums group-hover:text-purple-400 group-focus-visible:text-purple-400 ${feedback}`}>{cardTitle}</h3>
        {series && <p className="mt-1 text-xs tabular-nums text-sh-muted">{series}</p>}
      </Link>
      {action}
      <div className="mt-auto pt-1">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-sh-muted lg:max-xl:gap-1">
          <span className="pointer-events-none flex items-center gap-2 lg:max-xl:gap-1">
            <StarRating value={video.rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5] lg:max-xl:[&_span]:gap-0" />
            <span aria-hidden="true">{video.rating.toFixed(1)}</span>
          </span>
          <span className="ml-auto flex items-center gap-2 lg:max-xl:gap-1">
            <Eye size={18} strokeWidth={1.5} aria-hidden="true" /> {views}
          </span>
        </div>
      </div>
    </article>
  );
}