import Link from "next/link";
import VideoThumbnail from "@/components/VideoThumbnail";
import { Eye, Film } from "lucide-react";
import Navbar from "../../components/Navbar";
import StarRating from "../../components/StarRating";
import WatchlistButton from "../../components/WatchlistButton";
import { Suspense } from "react";
import { VideoListSkeleton } from "@/components/LoadingSkeletons";
import { getCatalogPage, type PublicVideo } from "@/lib/public-data";

export const metadata = { title: "Wszystkie Filmy" };

function formatEpisodeLabel(
  season: number | null,
  episode: number | null,
): string | null {
  if (season === null || episode === null) {
    return null;
  }
  return `S${season}E${episode}`;
}

type AllProps = { searchParams: Promise<{ page?: string | string[] }> };

export default function AllFilmsPage({ searchParams }: AllProps) {
  return (
    <div className="min-h-screen bg-neutral-950 font-sans text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        <header className="mb-12">
          <h1 className="mb-4 text-4xl font-bold text-white md:text-5xl">
            Wszystkie filmy
          </h1>
        </header>
        <Suspense fallback={<VideoListSkeleton />}>
          <Catalog searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function Catalog({ searchParams }: AllProps) {
  const rawPage = (await searchParams).page;
  const requested = typeof rawPage === "string" ? Number(rawPage) : 1;
  const { videos, page, totalPages } = await getCatalogPage(
    Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
  );
  const grouped = new Map<string, PublicVideo[]>();
  for (const video of videos) {
    const key = video.series_name?.trim() || "Inne";
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(video);
    } else {
      grouped.set(key, [video]);
    }
  }

  return (
    <>
      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900/50 px-6 py-20 text-center">
          <Film className="h-12 w-12 text-neutral-600" />
          <h2 className="mt-6 text-xl font-semibold text-white">
            Brak dostępnych filmów
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-neutral-400">
            Materiały pojawią się tutaj wkrótce. Zajrzyj do nas ponownie
            później.
          </p>
        </div>
      ) : (
        [...grouped].map(([seriesName, seriesVideos]) => (
          <section key={seriesName} className="mb-12">
            <h2 className="mb-8 border-l-4 border-purple-600 pl-4 text-2xl font-semibold text-white">
              {seriesName}
            </h2>

            <div className="flex flex-col gap-6">
              {seriesVideos.map((video) => {
                const rating = video.average_rating;
                const views =
                  typeof video.views_count === "number"
                    ? video.views_count
                    : 0;
                const label = formatEpisodeLabel(
                  video.season,
                  video.episode,
                );
                const title = video.title ?? "Bez tytułu";
                const description = video.description ?? "";

                return (
                  <Link
                    key={video.id}
                    href={`/watch/${video.id}`}
                    className="group flex flex-col gap-6 rounded-xl border border-transparent p-4 transition-all duration-300 hover:border-white/5 hover:bg-neutral-900/50 md:flex-row"
                  >
                    <div className="w-full shrink-0 md:w-80">
                      <VideoThumbnail src={video.thumbnail_url} alt={title} />

                      <div className="mt-1 flex items-center gap-4 text-xs text-neutral-400">
                        <span className="flex items-center gap-1.5">
                          <StarRating value={rating} size="sm" />
                          <span className="font-medium">
                            {rating.toFixed(1)}
                          </span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {views}
                        </span>
                        <WatchlistButton videoId={video.id} variant="card" />
                      </div>
                    </div>

                    <div className="flex flex-col justify-start py-2">
                      <h3 className="mb-3 text-2xl font-bold text-white transition-colors group-hover:text-purple-400">
                        {label ? `${label} - ${title}` : title}
                      </h3>
                      {description && (
                        <p className="line-clamp-3 max-w-xl text-base leading-relaxed text-neutral-400">
                          {description}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}
      {totalPages > 1 && (
        <nav aria-label="Strony katalogu" className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link className="text-purple-400 hover:underline" href={page === 2 ? "/all" : `/all?page=${page - 1}`}>
              Poprzednia
            </Link>
          )}
          <span>Strona {page} z {totalPages}</span>
          {page < totalPages && (
            <Link className="text-purple-400 hover:underline" href={`/all?page=${page + 1}`}>
              Następna
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
