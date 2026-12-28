export type SearchVideo = {
  id: string;
  series_name: string | null;
  title: string | null;
  season: number | null;
  episode: number | null;
  description: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
  created_at: string | null;
  average_rating?: number;
  rating_count?: number;
};

export type SearchResult = {
  href: string;
  title: string;
  video: SearchVideo;
} & ({ type: "video" } | { type: "series"; count: number; description: string });

export function normalizeSearch(value: string | null) {
  return (value ?? "").toLowerCase().replace(/ł/g, "l")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().replace(/\s+/g, " ");
}

export function newestFirst(a: SearchVideo, b: SearchVideo) {
  return (Date.parse(b.created_at ?? "") || 0) - (Date.parse(a.created_at ?? "") || 0);
}

export function popularity(a: SearchVideo, b: SearchVideo) {
  return (b.views_count ?? 0) - (a.views_count ?? 0) || newestFirst(a, b);
}

export function episodeOrder({ video: a }: SearchResult, { video: b }: SearchResult) {
  const missing = Number.MAX_SAFE_INTEGER;
  return (a.season ?? missing) - (b.season ?? missing) ||
    (a.episode ?? missing) - (b.episode ?? missing) || newestFirst(a, b);
}

export function resultLabel(result: SearchResult) {
  if (result.type === "series") {
    return `Serial · Liczba odcinków: ${result.count}`;
  }
  const { series_name, season, episode } = result.video;
  const name = series_name?.trim();
  if (!name) return "";
  return season != null && episode != null ? `${name} S${season}E${episode}` : name;
}
