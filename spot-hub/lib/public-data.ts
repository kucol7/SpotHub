import { cacheLife } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { readSupporters, type SupporterEntry } from "./supporters";

export type VideoRating = { average_rating: number; rating_count: number };
type EpisodeKey = {
  id: string;
  series_name: string | null;
  season: number | null;
  episode: number | null;
};
export type PublicVideo = EpisodeKey & VideoRating & {
  title: string | null;
  description: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
};
export type CatalogPage = { videos: PublicVideo[]; page: number; totalPages: number };
type Profile = { username: string; avatar_url: string | null };
export type PublicSupporter = SupporterEntry & { profile: Profile | null };

const videoColumns = "id, series_name, season, episode, title, description, thumbnail_url, views_count";
const pageSize = 24;
const batchSize = 500;
const unrated = { average_rating: 0, rating_count: 0 };

export async function getVideoRatings(videoIds?: string[]): Promise<Map<string, VideoRating>> {
  "use cache";
  cacheLife({ revalidate: 60 });
  const supabase = createPublicClient();
  const ratings = new Map<string, VideoRating>();
  const size = videoIds ? 100 : batchSize;
  for (let offset = 0; !videoIds || offset < videoIds.length; offset += size) {
    const query = supabase.from("video_rating_stats")
      .select("video_id, average_rating, rating_count").order("video_id");
    const { data, error } = await (videoIds
      ? query.in("video_id", videoIds.slice(offset, offset + size))
      : query.range(offset, offset + size - 1));
    if (error) throw error;
    for (const row of data) {
      ratings.set(row.video_id, {
        average_rating: Number(row.average_rating ?? 0),
        rating_count: Number(row.rating_count ?? 0),
      });
    }
    if (!videoIds && data.length < size) break;
  }
  return ratings;
}

export type HomePageData = {
  hero: PublicVideo | null;
  popularVideos: Omit<PublicVideo, "description">[];
};

export async function getHomePageData(): Promise<HomePageData> {
  "use cache";
  cacheLife({ revalidate: 60 });
  const supabase = createPublicClient();
  const [latest, popular] = await Promise.all([
    supabase.from("videos").select(videoColumns)
      .eq("is_latest", true).limit(1).maybeSingle(),
    supabase.from("videos")
      .select("id, series_name, season, episode, title, thumbnail_url, views_count")
      .not("is_latest", "is", true)
      .order("views_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(4),
  ]);
  if (latest.error) throw latest.error;
  if (popular.error) throw popular.error;

  let hero = latest.data;
  if (!hero) {
    const recent = await supabase.from("videos").select(videoColumns)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (recent.error) throw recent.error;
    hero = recent.data;
  }

  const ids = new Set(popular.data.map(video => video.id));
  if (hero) ids.add(hero.id);
  const ratings = await getVideoRatings([...ids]);
  return {
    hero: hero ? { ...hero, ...(ratings.get(hero.id) ?? unrated) } : null,
    popularVideos: popular.data.map(video => ({ ...video, ...(ratings.get(video.id) ?? unrated) })),
  };
}

export async function getPopularWatchCards() {
  "use cache";
  cacheLife({ revalidate: 60 });
  const { data, error } = await createPublicClient().from("videos")
    .select("id, season, episode, title, series_name, thumbnail_url, views_count")
    .order("views_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(2);
  if (error) throw error;
  const ratings = await getVideoRatings(data.map(video => video.id));
  return data.map(video => ({ ...video, rating: ratings.get(video.id)?.average_rating ?? 0 }));
}

async function getCatalogIds(): Promise<string[]> {
  "use cache";
  cacheLife({ revalidate: 60 });
  const supabase = createPublicClient();
  const keys: EpisodeKey[] = [];
  for (;;) {
    const { data, error } = await supabase.from("videos")
      .select("id, series_name, season, episode").order("id")
      .range(keys.length, keys.length + batchSize - 1);
    if (error) throw error;
    keys.push(...data);
    if (data.length < batchSize) break;
  }
  const collator = new Intl.Collator("pl");
  return keys.sort((a, b) =>
    collator.compare(a.series_name?.trim() || "Inne", b.series_name?.trim() || "Inne") ||
    (a.season ?? 0) - (b.season ?? 0) || (a.episode ?? 0) - (b.episode ?? 0),
  ).map(video => video.id);
}

export async function getCatalogPage(requestedPage: number): Promise<CatalogPage> {
  "use cache";
  cacheLife({ revalidate: 60 });
  const ids = await getCatalogIds();
  const totalPages = Math.max(1, Math.ceil(ids.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, requestedPage));
  const slice = ids.slice((page - 1) * pageSize, page * pageSize);
  if (!slice.length) return { videos: [], page, totalPages };
  const [{ data, error }, ratings] = await Promise.all([
    createPublicClient().from("videos").select(videoColumns).in("id", slice),
    getVideoRatings(slice),
  ]);
  if (error) throw error;
  const byId = new Map(data.map(video => [video.id, video]));
  const videos = slice.flatMap(id => {
    const video = byId.get(id);
    return video ? [{ ...video, ...(ratings.get(id) ?? unrated) }] : [];
  });
  return { videos, page, totalPages };
}

export async function getCategoryVideos(seriesName: string | null): Promise<PublicVideo[]> {
  "use cache";
  cacheLife({ revalidate: 60 });
  const query = createPublicClient().from("videos").select(videoColumns)
    .order("season").order("episode");
  const { data, error } = await (seriesName === null
    ? query.is("series_name", null).order("created_at", { ascending: false })
    : query.ilike("series_name", seriesName));
  if (error) throw error;
  const ratings = await getVideoRatings(data.map(video => video.id));
  return data.map(video => ({ ...video, ...(ratings.get(video.id) ?? unrated) }));
}

export async function getPublicSupporters(): Promise<PublicSupporter[] | null> {
  "use cache";
  cacheLife({ revalidate: 300 });
  const entries = await readSupporters();
  if (!entries) return null;
  const supabase = createPublicClient();
  const names = [...new Set(entries.map(entry => entry.username.toLowerCase()))];
  const profiles = new Map<string, Profile>();
  for (let offset = 0; offset < names.length; offset += 40) {
    const filters = names.slice(offset, offset + 40).map(name => {
      const pattern = name.replace(/[\\%_]/g, "\\$&");
      return `username.ilike.${JSON.stringify(pattern)}`;
    });
    const { data } = await supabase.from("profiles").select("username, avatar_url")
      .or(filters.join(","));
    for (const profile of data ?? []) {
      if (profile.username) profiles.set(profile.username.toLowerCase(), profile);
    }
  }
  return entries.map(entry => ({
    ...entry,
    profile: profiles.get(entry.username.toLowerCase()) ?? null,
  }));
}