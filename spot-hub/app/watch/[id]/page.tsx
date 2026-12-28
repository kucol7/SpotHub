import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import VideoThumbnail from "@/components/VideoThumbnail";
import VideoPlayer from "@/components/VideoPlayer";
import VideoViews from "@/components/VideoViews";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import Navbar from "../../../components/Navbar";
import ReviewsSection from "../../../components/ReviewsSection";
import StarRating from "../../../components/StarRating";
import WatchActions from "../../../components/WatchActions";
import WatchlistButton from "../../../components/WatchlistButton";
import { getCachedClient, getCurrentUser } from "@/lib/supabase/server";
import { getPopularWatchCards, getVideoRatings } from "@/lib/public-data";
import {
  coerceReviewRow,
  coerceVideoRow,
  type WatchReview,
  type WatchVideo,
} from "../../../lib/watch";
import { ReviewsProvider } from "../../../components/reviews-context";

export const instant = false;

type WatchPageProps = {
  params: Promise<{ id: string }>;
};

type WatchlistRow = {
  video_id: string;
  videos: { views_count: number | null; created_at: string | null } | null;
};

type CardVideo = {
  id: string;
  season: number | null;
  episode: number | null;
  title: string;
  seriesName: string | null;
  thumbnailUrl: string | null;
  viewsCount: number;
  rating: number;
};

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = parseFloat(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return null;
}

function coerceCardVideo(row: unknown, fallbackId: string, rating: number): CardVideo | null {
  if (!row || typeof row !== "object") {
    return null;
  }
  const record = row as Record<string, unknown>;

  const id =
    typeof record.id === "string" && record.id ? record.id : fallbackId;
  const season = toNumber(record.season);
  const episode = toNumber(record.episode);
  const title =
    typeof record.title === "string" && record.title
      ? record.title
      : "Bez tytułu";
  const seriesName =
    typeof record.series_name === "string" && record.series_name
      ? record.series_name
      : null;
  const thumbnailUrl =
    typeof record.thumbnail_url === "string" && record.thumbnail_url
      ? record.thumbnail_url
      : null;
  const viewsCount =
    typeof record.views_count === "number" && Number.isFinite(record.views_count)
      ? record.views_count
      : 0;

  return {
    id,
    season,
    episode,
    title,
    seriesName,
    thumbnailUrl,
    viewsCount,
    rating,
  };
}

function formatCardTitle(video: CardVideo, includeSeries: boolean): string {
  if (video.season !== null && video.episode !== null) {
    const label = `S${video.season}E${video.episode}`;
    if (includeSeries && video.seriesName) {
      return `${video.seriesName}: ${label} - ${video.title}`;
    }
    return `${label} - ${video.title}`;
  }
  return video.title;
}

function renderCard(video: CardVideo, includeSeries: boolean) {
  const title = formatCardTitle(video, includeSeries);

  return (
    <>
      <Link href={`/watch/${video.id}`} className="group block">
        <VideoThumbnail src={video.thumbnailUrl} alt={title} className="mt-3 rounded-lg" />
      </Link>

      <Link
        href={`/watch/${video.id}`}
        className="mt-3 block font-bold text-white transition-colors hover:text-purple-400"
      >
        {title}
      </Link>

      <div className="mt-2 flex items-center gap-4 text-xs text-neutral-400">
        <StarRating value={video.rating} size="sm" />
        <span className="flex items-center gap-1">
          <Eye className="h-3 w-3" /> {video.viewsCount}
        </span>
        <WatchlistButton videoId={video.id} variant="card" />
      </div>
    </>
  );
}

const getWatchVideo = cache(async (id: string) => {
  const supabase = await getCachedClient();
  try {
    const { data, error } = await supabase
      .from("videos")
      .select(
        "id, title, description, series_name, season, episode, thumbnail_url, views_count, video_url, next_episode_id",
      )
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    const video = coerceVideoRow(data, id);
    if (!video) return null;
    return {
      video,
      videoUrl: typeof data.video_url === "string" ? data.video_url.trim() : "",
      videoSeason: toNumber(data.season),
      nextEpisodeId: typeof data.next_episode_id === "string" && data.next_episode_id
        ? data.next_episode_id
        : null,
    };
  } catch {
    return null;
  }
});

function formatWatchTitle(video: WatchVideo) {
  return video.episodeLabel
    ? `${video.seriesTitle} ${video.episodeLabel} - ${video.episodeTitle}`
    : video.episodeTitle;
}

function formatDescription(text: string, title: string) {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (!normalized) return `Oglądaj „${title}” na SpotHub.`;
  if (normalized.length <= 160) return normalized;
  const boundary = normalized.lastIndexOf(" ", 159);
  return `${normalized.slice(0, boundary > 0 ? boundary : 159)}…`;
}

export async function generateMetadata({ params }: WatchPageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getWatchVideo(id);
  if (!result) {
    return {
      title: "Nie znaleziono filmu",
      description: "Ten materiał nie istnieje lub został usunięty.",
      robots: { index: false, follow: false },
    };
  }

  const { video } = result;
  const formattedTitle = formatWatchTitle(video);
  const title = `${formattedTitle} | SpotHub`;
  const description = formatDescription(video.description, formattedTitle);
  return {
    title: formattedTitle,
    description,
    openGraph: {
      type: video.episodeLabel ? "video.episode" : "video.movie",
      locale: "pl_PL",
      siteName: "SpotHub",
      title,
      description,
      url: `/watch/${encodeURIComponent(video.id)}`,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: formattedTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
  };
}

async function getReviewRows(id: string) {
  const supabase = await getCachedClient();
  const { data } = await supabase.from("reviews")
    .select("id, user_id, rating, content, created_at, profiles!user_id(username, avatar_url), review_likes(user_id)")
    .eq("video_id", id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

async function hasEntry(table: "watched_history" | "watchlist", userId: string, id: string) {
  const supabase = await getCachedClient();
  const { data } = await supabase.from(table).select("id")
    .eq("user_id", userId).eq("video_id", id).maybeSingle();
  return Boolean(data);
}

async function getCard(id: string) {
  const supabase = await getCachedClient();
  const [{ data }, ratings] = await Promise.all([
    supabase.from("videos")
      .select("id, season, episode, title, series_name, thumbnail_url, views_count")
      .eq("id", id).maybeSingle(),
    getVideoRatings([id]).catch(() => null),
  ]);
  return coerceCardVideo(data, id, ratings?.get(id)?.average_rating ?? 0);
}

async function getWatchlistCard(userId: string, id: string) {
  const supabase = await getCachedClient();
  const { data } = await supabase.from("watchlist")
    .select("video_id, videos!inner(views_count, created_at)")
    .eq("user_id", userId).neq("video_id", id);
  let winner: WatchlistRow | undefined;
  for (const row of data ?? []) {
    const video = Array.isArray(row.videos) ? row.videos[0] : row.videos;
    if (!video) continue;
    const best = winner?.videos;
    const views = video.views_count ?? 0;
    const bestViews = best?.views_count ?? 0;
    if (!best || views > bestViews || (views === bestViews &&
      new Date(video.created_at ?? 0).getTime() > new Date(best.created_at ?? 0).getTime())) {
      winner = { video_id: row.video_id, videos: video };
    }
  }
  return winner ? getCard(winner.video_id) : null;
}

async function getRecommendation(userId: string | null, id: string) {
  if (userId) {
    const card = await getWatchlistCard(userId, id).catch(() => null);
    if (card) return card;
  }
  const popular = await getPopularWatchCards();
  const video = popular.find(candidate => candidate.id !== id);
  return video ? coerceCardVideo(video, video.id, video.rating) : null;
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { id } = await params;
  const [result, user, rows] = await Promise.all([
    getWatchVideo(id),
    getCurrentUser().catch(() => null),
    getReviewRows(id).catch(() => []),
  ]);
  if (!result) notFound();

  const { video, videoUrl, videoSeason, nextEpisodeId } = result;
  const userId = user?.id ?? null;
  const autoplay = typeof user?.user_metadata?.autoplay === "boolean" ? user.user_metadata.autoplay : null;
  const next = nextEpisodeId ? getCard(nextEpisodeId).catch(() => null) : Promise.resolve(null);
  const recommend = () => getRecommendation(userId, id).catch(() => null);
  const [nextVideo, initialWatched, initialInWatchlist, recommendedVideo] = await Promise.all([
    next,
    userId ? hasEntry("watched_history", userId, id).catch(() => false) : false,
    userId ? hasEntry("watchlist", userId, id).catch(() => false) : false,
    videoSeason === null || !nextEpisodeId ? recommend() : next.then(card => card ? null : recommend()),
  ]);

  const reviews = rows
    .map((row, index) => coerceReviewRow(row, `${id}-review-${index + 1}`, userId))
    .filter((review): review is WatchReview => review !== null);
  const averageRating = reviews.length === 0
    ? 0
    : reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

  const userReview = userId
    ? reviews.find((review) => review.userId === userId) ?? null
    : null;

  let sectionKind: "next-same" | "next-season" | "coming-soon" | "recommended";
  if (videoSeason === null) {
    sectionKind = "recommended";
  } else if (nextVideo) {
    if (nextVideo.season !== null && nextVideo.season > videoSeason) {
      sectionKind = "next-season";
    } else {
      sectionKind = "next-same";
    }
  } else {
    sectionKind = "coming-soon";
  }

  return (
    <div className="min-h-screen bg-neutral-950 font-sans text-white">
      <Navbar />

      <ReviewsProvider
        videoId={video.id}
        userId={userId}
        userReview={userReview}
      >
        <main className="mx-auto max-w-7xl px-6 py-8 md:px-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <h1 className="text-xl text-neutral-300">{video.seriesTitle}</h1>

            <VideoPlayer
              key={video.id}
              videoUrl={videoUrl}
              thumbnail={video.thumbnailUrl}
              title={formatWatchTitle(video)}
              nextEpisodeId={nextEpisodeId}
              nextTitle={nextVideo?.title}
              autoplay={autoplay}
            />

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <h2 className="text-2xl font-bold">
                {video.episodeLabel && `${video.episodeLabel} - `}{video.episodeTitle}
              </h2>

              <div className="flex items-center gap-5 text-sm text-neutral-300">
                <div className="flex items-center gap-2">
                  <StarRating value={averageRating} />
                  <span className="font-medium">{averageRating.toFixed(1)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-neutral-400" />
                  <VideoViews key={video.id} videoId={video.id} initial={video.views} />
                </div>
              </div>
            </div>

            <div className="mt-5">
              <WatchActions
                videoId={video.id}
                userId={userId}
                initialWatched={initialWatched}
                initialInWatchlist={initialInWatchlist}
              />
            </div>

            <p className="mt-6 whitespace-pre-line leading-relaxed text-neutral-400">
              {video.description}
            </p>
          </div>

          <aside className="lg:sticky lg:top-20 lg:self-start">
            <section>
              {sectionKind === "next-same" && nextVideo ? (
                <>
                  <h3 className="text-lg font-bold text-white">
                    Następny odcinek
                  </h3>
                  {renderCard(nextVideo, false)}
                </>
              ) : sectionKind === "next-season" && nextVideo ? (
                <>
                  <h3 className="text-lg font-bold text-white">Koniec Sezonu</h3>
                  <p className="mt-1 text-sm text-purple-400">
                    Rozpocznij oglądanie następnego sezonu
                  </p>
                  {renderCard(nextVideo, false)}
                </>
              ) : sectionKind === "coming-soon" ? (
                <>
                  <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-sm font-medium text-neutral-300">
                    Kolejny odcinek już wkrótce
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">
                    Polecany film
                  </h3>
                  {recommendedVideo ? (
                    renderCard(recommendedVideo, true)
                  ) : (
                    <p className="mt-3 text-sm text-neutral-500">
                      Brak polecanego filmu.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h3 className="text-lg font-bold text-white">Polecany film</h3>
                  {recommendedVideo ? (
                    renderCard(recommendedVideo, true)
                  ) : (
                    <p className="mt-3 text-sm text-neutral-500">
                      Brak polecanego filmu.
                    </p>
                  )}
                </>
              )}
            </section>

            <hr className="my-6 border-neutral-800" />

            <ReviewsSection reviews={reviews} currentUserId={userId} />
          </aside>
        </div>
        </main>
      </ReviewsProvider>
    </div>
  );
}
