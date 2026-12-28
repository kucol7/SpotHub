import { createPublicClient } from "@/lib/supabase/public";
import { getVideoRatings } from "@/lib/public-data";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import type { SearchVideo } from "@/lib/search";

async function loadVideos() {
  "use cache";
  cacheLife({ revalidate: 60 });

  const supabase = createPublicClient();
  const videos: SearchVideo[] = [];
  const size = 500;
  for (;;) {
    const { data, error } = await supabase
      .from("videos")
      .select("id, series_name, title, season, episode, description, thumbnail_url, views_count, created_at")
      .order("id")
      .range(videos.length, videos.length + size - 1);
    if (error) throw error;
    videos.push(...data);
    if (data.length < size) break;
  }
  const ratings = await getVideoRatings();
  return videos.map(video => ({
    ...video,
    average_rating: ratings.get(video.id)?.average_rating ?? 0,
    rating_count: ratings.get(video.id)?.rating_count ?? 0,
  }));
}

export async function GET() {
  await connection();
  try {
    return Response.json(await loadVideos(), {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
    });
  } catch {
    return Response.json({ error: "Nie udało się pobrać filmów." }, { status: 503 });
  }
}