import Link from "next/link";
import { Eye, Play } from "lucide-react";
import StarRating from "./StarRating";
import VideoThumbnail from "./VideoThumbnail";
import WatchlistButton from "./WatchlistButton";

type CatalogRowProps = {
  href: string;
  title: string;
  label?: string;
  variant?: "catalog" | "episode";
  description: string | null;
  thumbnail: string | null;
  stats?: { id: string; rating: number; views: number };
};

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

export default function CatalogRow({ href, title, label, variant = "catalog", description, thumbnail, stats }: CatalogRowProps) {
  const subtitle = variant === "catalog" ? label?.replace(/(?<! -) (S\d+E\d+)$/, " - $1") : undefined;
  const heading = variant === "episode" && label ? `${label} - ${title}` : title;
  const name = subtitle ? `${subtitle} - ${title}` : heading;

  return (
    <article className="relative py-4">
      <Link href={href} aria-label={name} className="group grid min-w-0 gap-4 after:absolute after:inset-0 after:rounded-xl md:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="relative self-start">
          <VideoThumbnail src={thumbnail} alt={name} showPlayOnHover={false} className="rounded-lg" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 invisible grid place-items-center rounded-lg bg-black/45 group-hover:visible group-focus-visible:visible">
            <span className="grid size-12 place-items-center rounded-full bg-purple-500 text-sh-page">
              <Play size={18} strokeWidth={1.5} className="fill-current" />
            </span>
          </span>
        </div>
        <div className="min-w-0 wrap-anywhere">
          <h3 className={`text-2xl leading-8 font-medium tabular-nums text-sh-text group-hover:text-purple-400 ${feedback}`}>{heading}</h3>
          {subtitle && <p className="mt-1 text-xs tabular-nums text-sh-muted">{subtitle}</p>}
          {description && <p className="mt-3 line-clamp-3 max-w-xl text-base leading-relaxed text-sh-secondary">{description}</p>}
        </div>
      </Link>
      {stats && (
        <div className="mt-1 flex min-h-10 max-w-full items-center justify-between gap-1 whitespace-nowrap text-xs tabular-nums text-sh-muted md:w-80">
          <span className="pointer-events-none flex shrink-0 items-center gap-1 sm:gap-2">
            <StarRating value={stats.rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5] max-sm:[&_span]:gap-0" />
            <span aria-hidden="true">{stats.rating.toFixed(1)}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <span className="flex items-center gap-1 sm:gap-2"><Eye size={18} strokeWidth={1.5} /> {stats.views}</span>
            <WatchlistButton videoId={stats.id} variant="home" />
          </div>
        </div>
      )}
    </article>
  );
}