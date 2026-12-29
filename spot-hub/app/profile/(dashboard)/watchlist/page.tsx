import { redirect } from "next/navigation";
import { getCachedClient, getCurrentUser } from "../../../../lib/supabase/server";
import { getVideoRatings } from "../../../../lib/public-data";
import WatchlistContent, {
  type WatchlistItem,
} from "../../../../components/WatchlistContent";

export const instant = false;

type WatchlistVideoRow = {
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  description: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
};

type WatchlistRow = {
  created_at: string;
  videos: WatchlistVideoRow | WatchlistVideoRow[] | null;
};

export default async function WatchlistPage() {
  const [supabase, user] = await Promise.all([
    getCachedClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  let items: WatchlistItem[] = [];

  try {
    const { data, error } = await supabase
      .from("watchlist")
      .select(
        "created_at, videos(id, season, episode, title, description, thumbnail_url, views_count)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const rows = data as WatchlistRow[];
      const videoIds = rows.flatMap(({ videos }) => {
        const video = Array.isArray(videos) ? videos[0] : videos;
        return video ? [video.id] : [];
      });
      const ratings = videoIds.length
        ? await getVideoRatings(videoIds).catch(() => null)
        : null;
      items = rows
        .filter((row) => row.videos != null)
        .map((row) => {
          const video = Array.isArray(row.videos)
            ? (row.videos[0] ?? null)
            : row.videos;

          if (!video) {
            return null;
          }

          return {
            watchlistCreatedAt: row.created_at,
            id: video.id,
            season: video.season,
            episode: video.episode,
            title: video.title,
            description: video.description,
            thumbnail_url: video.thumbnail_url,
            views_count: video.views_count,
            rating: ratings?.get(video.id)?.average_rating ?? 0,
          } satisfies WatchlistItem;
        })
        .filter((item): item is WatchlistItem => item !== null);
    }
  } catch {
  }

  return <WatchlistContent items={items} userId={user.id} />;
}
