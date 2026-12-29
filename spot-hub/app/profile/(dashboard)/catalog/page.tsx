import { redirect } from "next/navigation";
import { getCachedClient, getCurrentUser } from "../../../../lib/supabase/server";
import { getVideoRatings } from "../../../../lib/public-data";
import CatalogContent, {
  type CatalogItem,
} from "../../../../components/CatalogContent";

export const instant = false;

type CatalogVideoRow = {
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  series_name: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
};

type CatalogRow = {
  created_at: string;
  videos: CatalogVideoRow | CatalogVideoRow[] | null;
};

export default async function CatalogPage() {
  const [supabase, user] = await Promise.all([
    getCachedClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  let items: CatalogItem[] = [];

  try {
    const { data, error } = await supabase
      .from("watched_history")
      .select(
        "created_at, videos(id, season, episode, title, series_name, thumbnail_url, views_count)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const rows = data as CatalogRow[];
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
            watchedAt: row.created_at,
            id: video.id,
            season: video.season,
            episode: video.episode,
            title: video.title,
            seriesName: video.series_name,
            thumbnailUrl: video.thumbnail_url,
            viewsCount: video.views_count,
            rating: ratings?.get(video.id)?.average_rating ?? 0,
          } satisfies CatalogItem;
        })
        .filter((item): item is CatalogItem => item !== null);
    }
  } catch {
  }

  return <CatalogContent items={items} userId={user.id} />;
}
