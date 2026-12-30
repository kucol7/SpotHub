import { expect, it } from "vitest";
import { createSearchIndex, type SearchVideo } from "@/lib/search";

function video(id: string, fields: Partial<SearchVideo> = {}): SearchVideo {
  return {
    id, series_name: null, title: null, description: null, thumbnail_url: null,
    season: null, episode: null, views_count: null, created_at: null, ...fields,
  };
}

const series_name = "Nienawidzę Gotować";
const episodes = [
  video("final", { series_name, season: 2, episode: 2, views_count: 50 }),
  video("soup", { series_name, season: 1, episode: 2, title: "Żurek", description: "Pietruszka" }),
  video("pilot", { series_name, season: 1, episode: 1, views_count: 10 }),
];
const { search } = createSearchIndex(episodes);

it("pusty katalog", () => {
  const empty = createSearchIndex([]);
  expect(empty.popular).toEqual([]);
  expect(empty.search("film")).toEqual([]);
});

it("wybiera trzy najpopularniejsze bez zmiany kolejności wejścia", () => {
  const videos = [...episodes, video("extra", { views_count: 20 })];
  const before = structuredClone(videos);
  expect(createSearchIndex(videos).popular.map(r => r.video.id)).toEqual(["final", "extra", "pilot"]);
  expect(videos).toEqual(before);
});

it("koduje id i uzupełnia brak tytułu", () => {
  expect(createSearchIndex([video("a/b ?")]).popular[0]).toMatchObject({ href: "/watch/a%2Fb%20%3F", title: "Bez tytułu" });
});

it("znany serial rozwija się w uporządkowane odcinki bez duplikatów", () => {
  const results = search("nienawidze gotowac");
  expect(results[0]).toMatchObject({ type: "series", count: 3, href: "/category/nienawidze-gotowac" });
  expect(results.slice(1).map(r => r.video.id)).toEqual(["pilot", "soup", "final"]);
  expect(search(series_name, { limit: 2 })).toEqual(results.slice(0, 2));
});

it("nie tworzy kategorii dla nieznanego serialu", () => {
  const index = createSearchIndex([video("abc", { series_name: "Kosmos" })]);
  expect(index.search("kosmos").map(r => r.type)).toEqual(["video"]);
});

it.each(["", "   "])("pomija pustą frazę '%s'", query => {
  expect(search(query)).toEqual([]);
});

it.each(["ZUREK", "pietruszka", "S1E2", "S01E02", "sezon 1 odcinek 2"])("wyszukuje %s", query => {
  expect(search(query).map(r => r.video.id)).toEqual(["soup"]);
});

it("numer odcinka obejmuje różne sezony", () => {
  expect(search("odcinek 2").map(r => r.video.id).sort()).toEqual(["final", "soup"]);
});

it.each([["klucz", 1], ["123", 2]] as const)("dokładne ID %s", (id, count) => {
  const index = createSearchIndex([video(id), video("other", { title: id })]);
  const matches = index.search(id);
  expect(matches).toHaveLength(count);
  expect(matches.map(r => r.video.id)).toContain(id);
});

it.each([-1, 0, 1.8, 3, 32, 33])("limit %s zachowuje kolejność", limit => {
  const index = createSearchIndex(Array.from({ length: 40 }, (_, i) => video(String(i), { title: "Test", views_count: i })));
  expect(index.search("test", { limit })).toEqual(index.search("test").slice(0, Math.max(0, Math.floor(limit))));
});