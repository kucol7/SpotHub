import Fuse from "fuse.js";
import { SERIES_BY_SLUG } from "./series";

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

function newestFirst(a: SearchVideo, b: SearchVideo) {
  return (Date.parse(b.created_at ?? "") || 0) - (Date.parse(a.created_at ?? "") || 0);
}

function popularity(a: SearchVideo, b: SearchVideo) {
  return (b.views_count ?? 0) - (a.views_count ?? 0) || newestFirst(a, b);
}

function episodeOrder({ video: a }: SearchResult, { video: b }: SearchResult) {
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

export function createSearchIndex(videos: SearchVideo[]) {
  const results: SearchResult[] = [...videos].sort(popularity).map(video => ({
    type: "video",
    video,
    href: `/watch/${encodeURIComponent(video.id)}`,
    title: video.title || "Bez tytułu",
  }));
  const popular = results.slice(0, 3);
  const groups = new Map<string, SearchResult[]>();
  const routes = new Map(Object.entries(SERIES_BY_SLUG).map(([slug, meta]) =>
    [normalizeSearch(meta.seriesName), { slug, meta }] as const));

  for (const result of results) {
    const name = normalizeSearch(result.video.series_name);
    if (!routes.has(name)) continue;
    const group = groups.get(name);
    if (group) group.push(result);
    else groups.set(name, [result]);
  }
  for (const [name, episodes] of groups) {
    const route = routes.get(name);
    if (!route) continue;
    results.push({
      type: "series", video: episodes[0].video, count: episodes.length,
      title: route.meta.seriesName,
      description: route.meta.description,
      href: `/category/${route.slug}`,
    });
    episodes.sort(episodeOrder);
  }

  const documents = results.map(result => {
    const video = result.video;
    const series_name = normalizeSearch(video.series_name);
    if (result.type === "series") return { series_name };
    const { season, episode } = video;
    return {
      series_name: groups.has(series_name) ? "" : series_name,
      title: normalizeSearch(video.title),
      id: normalizeSearch(String(video.id)),
      description: normalizeSearch(video.description),
      episode: season !== null && episode !== null
        ? `s${season}e${episode} sezon ${season} odcinek ${episode}`
        : String(episode ?? ""),
    };
  });
  const fuse = new Fuse(documents, {
    keys: [
      { name: "series_name", weight: 5 },
      { name: "title", weight: 4 },
      { name: "episode", weight: 2 },
      { name: "id", weight: 2 },
      { name: "description", weight: 1 },
    ],
    threshold: 0.35,
    minMatchCharLength: 1,
    ignoreLocation: true,
    includeScore: true,
    shouldSort: false,
  });

  function search(text: string) {
    const query = normalizeSearch(text);
    if (!query) return [];
    const code = query.match(/^s(?:ezon )?(\d+)\s*(?:e|odcinek )(\d+)$/);
    const episodeNumber = query.match(/^odcinek (\d+)$/);
    const phrase = code ? `s${Number(code[1])}e${Number(code[2])}` :
      episodeNumber ? String(Number(episodeNumber[1])) : query;
    const matches = fuse.search(phrase);
    const exactId = matches.find(({ item }) => item.id === query);
    if (exactId && !/^\d+$/.test(query)) return [results[exactId.refIndex]];
    const matchedNames = new Set(matches.flatMap(({ refIndex, item }) =>
      results[refIndex].type === "series" ? [item.series_name] : []));

    const direct = matches.filter(({ refIndex, item }) => {
      const result = results[refIndex];
      const { season, episode, series_name } = result.video;
      if (episodeNumber) return result.type === "video" && episode === Number(phrase);
      if (code) return result.type === "video" &&
        (phrase === `s${season}e${episode}` || item.id === query || item.title === query);
      if (result.type === "series") return true;
      const name = normalizeSearch(series_name);
      if (!matchedNames.has(name)) return true;
      if (name.includes(query)) return false;
      return [item.title, item.id, item.episode, item.description].some(field => field?.includes(query));
    }).sort((a, b) => (a.score ?? 1) - (b.score ?? 1) ||
      popularity(results[a.refIndex].video, results[b.refIndex].video))
      .map(({ refIndex }) => results[refIndex]);

    const series = direct.filter(item => item.type === "series");
    if (!series.length) return direct;

    const seen = new Set(direct.filter(item => item.type === "video").map(item => item.video.id));
    for (const item of series) {
      const episodes = groups.get(normalizeSearch(item.video.series_name));
      for (const episode of episodes ?? []) {
        if (seen.has(episode.video.id)) continue;
        seen.add(episode.video.id);
        direct.push(episode);
      }
    }
    return direct;
  }
  return { popular, search };
}