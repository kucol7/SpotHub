import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import type { SearchVideo } from "@/lib/search";

async function loadVideos() {
  "use cache";
  cacheLife({ revalidate: 60 });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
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
    if (data.length < size) return videos;
  }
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