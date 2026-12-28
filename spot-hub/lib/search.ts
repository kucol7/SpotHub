import Fuse from "fuse.js";
import { SERIES_BY_SLUG } from "./series";

import { episodeOrder, normalizeSearch, popularity, type SearchResult, type SearchVideo } from "./search-utils";

export * from "./search-utils";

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

  function search(text: string, { limit }: { limit?: number } = {}) {
    const max = Math.floor(limit ?? Infinity);
    const query = normalizeSearch(text);
    if (!query || !(max > 0)) return [];
    const code = query.match(/^s(?:ezon )?(\d+)\s*(?:e|odcinek )(\d+)$/);
    const episodeNumber = query.match(/^odcinek (\d+)$/);
    const phrase = code ? `s${Number(code[1])}e${Number(code[2])}` :
      episodeNumber ? String(Number(episodeNumber[1])) : query;
    const matches = fuse.search(phrase);
    const exactId = matches.find(({ item }) => item.id === query);
    if (exactId && !/^\d+$/.test(query)) return [results[exactId.refIndex]];
    const matchedNames = new Set<string>();
    for (const { refIndex, item } of matches) {
      if (results[refIndex].type === "series") matchedNames.add(item.series_name);
    }

    type Match = (typeof matches)[number];
    function isDirect({ refIndex, item }: Match) {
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
    }
    const compare = (a: Match, b: Match) => (a.score ?? 1) - (b.score ?? 1) ||
      popularity(results[a.refIndex].video, results[b.refIndex].video);
    let ranked: Match[];
    if (max >= matches.length || max > 32) {
      ranked = matches.filter(isDirect).sort(compare);
      if (ranked.length > max) ranked.length = max;
    } else {
      ranked = [];
      for (const match of matches) {
        if (!isDirect(match)) continue;
        const position = ranked.findIndex(other => compare(match, other) < 0);
        if (position >= 0) ranked.splice(position, 0, match);
        else if (ranked.length < max) ranked.push(match);
        if (ranked.length > max) ranked.pop();
      }
    }
    const direct = ranked.map(({ refIndex }) => results[refIndex]);
    if (direct.length === max) return direct;

    const series = direct.filter(item => item.type === "series");
    if (!series.length) return direct;

    const seen = new Set(direct.filter(item => item.type === "video").map(item => item.video.id));
    for (const item of series) {
      const episodes = groups.get(normalizeSearch(item.video.series_name));
      for (const episode of episodes ?? []) {
        if (seen.has(episode.video.id)) continue;
        seen.add(episode.video.id);
        direct.push(episode);
        if (direct.length === max) return direct;
      }
    }
    return direct;
  }
  return { popular, search };
}