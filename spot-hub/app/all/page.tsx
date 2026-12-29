import Link from "next/link";
import CatalogRow from "@/components/CatalogRow";
import { Film } from "lucide-react";
import Navbar from "../../components/Navbar";
import { Suspense } from "react";
import { VideoListSkeleton } from "@/components/LoadingSkeletons";
import { getCatalogPage, type PublicVideo } from "@/lib/public-data";

export const metadata = { title: "Wszystkie Filmy" };

const pageLink = "rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-sh-hover motion-reduce:transition-none";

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
    <div className="min-h-screen bg-sh-page font-sans text-sh-text antialiased">
      <Navbar />
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <header>
          <h1 className="text-4xl font-medium md:text-5xl">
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
        <div className="flex flex-col items-center rounded-xl border border-sh-line bg-sh-card p-6 text-center">
          <Film size={18} strokeWidth={1.5} className="text-sh-muted" />
          <h2 className="mt-3 text-xl font-medium">
            Brak dostępnych filmów
          </h2>
          <p className="mt-2 max-w-md text-sm text-sh-secondary">
            Materiały pojawią się tutaj wkrótce. Zajrzyj do nas ponownie
            później.
          </p>
        </div>
      ) : (
        [...grouped].map(([seriesName, seriesVideos]) => (
          <section key={seriesName}>
            <h2 className="mb-4 border-l-4 border-purple-500 pl-3 text-2xl font-medium tabular-nums">
              {seriesName}
            </h2>

            <div className="flex flex-col gap-4">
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
                  <CatalogRow
                    key={video.id}
                    href={`/watch/${video.id}`}
                    title={title}
                    label={[video.series_name?.trim(), label].filter(Boolean).join(" - ")}
                    description={description}
                    thumbnail={video.thumbnail_url}
                    stats={{ id: video.id, rating, views }}
                  />
                );
              })}
            </div>
          </section>
        ))
      )}
      {totalPages > 1 && (
        <nav aria-label="Strony katalogu" className="grid grid-cols-2 items-center gap-3 text-sm sm:grid-cols-[1fr_auto_1fr]">
          {page > 1 && (
            <Link className={`${pageLink} col-start-1 row-start-2 justify-self-end sm:row-start-1`} href={page === 2 ? "/all" : `/all?page=${page - 1}`}>
              Poprzednia
            </Link>
          )}
          <span className="col-span-2 row-start-1 text-center tabular-nums text-sh-secondary sm:col-span-1 sm:col-start-2">Strona {page} z {totalPages}</span>
          {page < totalPages && (
            <Link className={`${pageLink} col-start-2 row-start-2 justify-self-start sm:col-start-3 sm:row-start-1`} href={`/all?page=${page + 1}`}>
              Następna
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
