import Image from "next/image";
import Link from "next/link";
import { Eye, Star, Play } from "lucide-react";
import type { HomePageData } from "../lib/public-data";
import Navbar from "./Navbar";
import StarRating from "./StarRating";
import VideoThumbnail from "./VideoThumbnail";
import WatchlistButton from "./WatchlistButton";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

function formatEpisodeLabel(
  season: number | null,
  episode: number | null,
): string | null {
  if (season === null || episode === null) {
    return null;
  }
  return `S${season}E${episode}`;
}

export default function SpotHubHome({ hero, popularVideos }: HomePageData) {
  const title = hero?.title ?? hero?.series_name ?? "";
  const description = hero?.description ?? "";
  const views = hero?.views_count ?? 0;
  const rating = hero?.average_rating ?? 0;

  return (
    <div className="min-h-screen bg-sh-page font-sans text-sh-text antialiased">
      <Navbar />

      <main className="mx-auto max-w-[1440px] space-y-8 px-4 py-4 sm:px-6 lg:px-8">
        {!hero && <p>Brak dostępnych filmów</p>}
        {hero && (
          <section className="relative isolate grid min-h-96 items-end overflow-hidden rounded-2xl border border-sh-line bg-sh-card md:min-h-[28rem] md:before:col-start-1 md:before:row-start-1 md:before:aspect-[1184/448] md:before:w-full">
            <div className="absolute inset-0 -z-10">
              {hero.thumbnail_url ? (
                <Image
                  src={hero.thumbnail_url}
                  alt={title || "Najnowszy odcinek"}
                  fill
                  unoptimized
                  loading="eager"
                  fetchPriority="high"
                  className="object-cover"
                />
              ) : (
                <VideoThumbnail src={null} alt={title} showPlayOnHover={false} className="h-full w-full" />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black via-black/75 to-black/20 md:bg-linear-to-r md:via-black/70 md:to-transparent" />
            </div>
            <div className="col-start-1 row-start-1 min-w-0 space-y-4 p-6 wrap-anywhere md:max-w-2xl md:p-12">
              <span className="inline-block rounded bg-purple-500/25 px-3 py-1 text-sm font-medium text-white">
                Najnowszy odcinek
              </span>
              <h1 className="text-4xl font-bold tabular-nums md:text-5xl">{title}</h1>
              {description && <p className="max-w-md text-base font-normal text-sh-secondary">{description}</p>}
              <div className="flex items-center gap-6 text-sm font-medium tabular-nums text-sh-muted">
                <div className="flex items-center gap-2">
                  <Eye size={18} strokeWidth={1.5} className="text-purple-500" /> {views}
                </div>
                <div className="flex items-center gap-2">
                  <Star size={18} strokeWidth={1.5} className="fill-current text-yellow-500" /> {rating.toFixed(1)}
                </div>
              </div>
              <Link
                href={`/watch/${hero.id}`}
                className={`flex w-fit items-center gap-2 rounded-lg bg-purple-700 px-8 py-3 text-base font-bold text-white hover:bg-purple-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${feedback}`}
              >
                <Play size={20} strokeWidth={1.5} className="fill-current" /> Oglądaj
              </Link>
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-4 text-xl font-medium">Popularne filmy</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularVideos.map((video) => {
              const cardTitle = video.title?.trim() || "Bez tytułu";
              const series = [video.series_name?.trim(), formatEpisodeLabel(video.season, video.episode)]
                .filter(Boolean).join(" - ");
              const label = series ? `${series} - ${cardTitle}` : cardTitle;

              return (
                <article key={video.id} className={`relative flex min-w-0 flex-col rounded-xl bg-sh-card p-4 hover:bg-sh-hover ${feedback}`}>
                  <Link
                    href={`/watch/${video.id}`}
                    aria-label={label}
                    className="block grow wrap-anywhere after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-sh-secondary"
                  >
                    <VideoThumbnail src={video.thumbnail_url} alt={label} showPlayOnHover={false} className="rounded-lg border border-sh-line" />
                    <h3 className="mt-3 text-sm font-medium tabular-nums">{cardTitle}</h3>
                    {series && <p className="mt-1 text-xs tabular-nums text-sh-muted">{series}</p>}
                  </Link>
                  <div className="mt-1 flex min-h-10 flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-sh-muted lg:max-xl:gap-1">
                    <span className="pointer-events-none flex items-center gap-2 lg:max-xl:gap-1">
                      <StarRating value={video.average_rating} className="[&_svg]:size-[18px] [&_svg]:stroke-[1.5] lg:max-xl:[&_span]:gap-0" />
                      <span aria-hidden="true">{video.average_rating.toFixed(1)}</span>
                    </span>
                    <div className="ml-auto flex items-center gap-2 lg:max-xl:gap-1">
                      <span className="flex items-center gap-2 lg:max-xl:gap-1"><Eye size={18} strokeWidth={1.5} /> {video.views_count ?? 0}</span>
                      <WatchlistButton videoId={video.id} variant="home" className="-mr-2" />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
