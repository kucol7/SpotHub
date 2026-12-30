import { expect, it } from "vitest";
import { episodeOrder, newestFirst, normalizeSearch, popularity, resultLabel, type SearchResult, type SearchVideo } from "@/lib/search-utils";

function result(fields: Partial<SearchVideo>): SearchResult {
  return {
    type: "video", title: "Pilot", href: "/watch/a",
    video: {
      id: "a", title: "Pilot", description: null, thumbnail_url: null, series_name: " Serial ",
      season: 1, episode: 2, views_count: null, created_at: null, ...fields,
    },
  };
}

it.each([
  [null, ""], ["   ", ""], ["ŻÓŁĆ", "zolc"], ["Łódź", "lodz"], ["S01E02", "s01e02"],
  ["  Nienawidzę\t  Gotować\n", "nienawidze gotowac"], ["ĄĆĘŁŃÓŚŹŻ".normalize("NFD"), "acelnoszz"],
])("normalizeSearch(%s)", (input, output) => {
  expect(normalizeSearch(input)).toBe(output);
});

const newer = result({ created_at: "2025-01-02" });
const older = result({ created_at: "2025-01-01" });

it("newestFirst sortuje od najnowszego i obsługuje brak daty", () => {
  expect(newestFirst(newer.video, older.video)).toBeLessThan(0);
  expect(newestFirst(newer.video, newer.video)).toBe(0);
  expect(newestFirst(result({}).video, result({ created_at: "?" }).video)).toBe(0);
});

it("popularity rozstrzyga remis datą i traktuje null jak zero", () => {
  expect(popularity(newer.video, { ...older.video, views_count: 0 })).toBeLessThan(0);
  expect(popularity(newer.video, { ...older.video, views_count: 1 })).toBeGreaterThan(0);
});

it("episodeOrder sortuje liczbowo, następnie datą, braki na końcu grupy", () => {
  const expected = [newer, older, result({ episode: 10 }), result({ episode: null }), result({ season: 2 }), result({ season: null })];
  expect([...expected].reverse().sort(episodeOrder)).toEqual(expected);
});

it.each([
  [result({}), "Serial S1E2"], [result({ episode: null }), "Serial"],
  [result({ series_name: " " }), ""], [result({ series_name: null }), ""],
] as const)("resultLabel: %s", (item, expected) => {
  expect(resultLabel(item)).toBe(expected);
});

it("opis serialu zawiera liczbę odcinków", () => {
  expect(resultLabel({ ...newer, type: "series", count: 3, description: "" })).toBe("Serial · Liczba odcinków: 3");
});