import type { Metadata } from "next";
import CatalogRow from "@/components/CatalogRow";
import { notFound } from "next/navigation";
import { Film } from "lucide-react";
import Navbar from "../../../components/Navbar";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/LoadingSkeletons";
import { getCategoryVideos, type PublicVideo } from "@/lib/public-data";
import { getSeriesBySlug } from "../../../lib/series";

type CategoryPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeriesBySlug(slug);
  if (!series) return { title: "Nie znaleziono kategorii" };
  return {
    title: series.title,
    description: slug === "inne"
      ? series.description
      : `Oglądaj odcinki serialu „${series.title}” na SpotHub.`,
  };
}

function formatEpisodeLabel(
  season: number | null,
  episode: number | null,
): string | null {
  if (season === null || episode === null) {
    return null;
  }
  return `S${season}E${episode}`;
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: CategoryPageProps) {
  const { slug } = await params;
  const series = getSeriesBySlug(slug);

  if (!series) {
    notFound();
  }

  const isStandalone = slug === "inne";
  const videos = await getCategoryVideos(isStandalone ? null : series.seriesName);
  const seasons = new Map<number | null, PublicVideo[]>();
  for (const video of videos) {
    const key = isStandalone ? null : video.season;
    const bucket = seasons.get(key);
    if (bucket) {
      bucket.push(video);
    } else {
      seasons.set(key, [video]);
    }
  }

  return (
    <div className="min-h-screen bg-sh-page font-sans text-sh-text antialiased">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <header>
          <h1 className="mb-2 text-4xl font-medium tabular-nums md:text-5xl">
            {series.title}
          </h1>
          <p className="max-w-2xl text-lg text-sh-secondary">
            {series.description}
          </p>
        </header>

        {videos.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-sh-line bg-sh-card p-6 text-center">
            <Film size={18} strokeWidth={1.5} className="text-sh-muted" />
            <h2 className="mt-3 text-xl font-medium">
              {isStandalone ? "Brak dostępnych filmów" : "Brak dostępnych odcinków"}
            </h2>
            <p className="mt-2 max-w-md text-sm text-sh-secondary">
              {isStandalone
                ? "Nie ma tu jeszcze filmów spoza seriali. Zajrzyj ponownie później."
                : "Odcinki dla tej kategorii pojawią się wkrótce. Zajrzyj tu ponownie później."}
            </p>
          </div>
        ) : (
          [...seasons.entries()].map(([seasonNumber, seasonVideos]) => (
            <section key={seasonNumber ?? "poza-sezonem"}>
              {seasonNumber !== null && (
                <h2 className="mb-4 border-l-4 border-purple-500 pl-3 text-2xl font-medium tabular-nums">
                  Sezon {seasonNumber}
                </h2>
              )}

              <div className="flex flex-col gap-4">
                {seasonVideos.map((video) => {
                  const rating = video.average_rating;
                  const views =
                    typeof video.views_count === "number" ? video.views_count : 0;
                  const label = formatEpisodeLabel(seasonNumber, video.episode);
                  const title = video.title ?? "Bez tytułu";
                  const description = video.description ?? "";

                  return (
                    <CatalogRow
                      key={video.id}
                      href={`/watch/${video.id}`}
                      title={title}
                      variant="episode"
                      label={label ?? undefined}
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
      </main>
    </div>
  );
}
