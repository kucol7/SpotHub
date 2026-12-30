import { expect, it } from "vitest";
import { favoriteTitle } from "@/components/FavoriteCard";

it.each([
  [1, 2, "Pilot", "S1E2 - Pilot"],
  [2, 10, "Finał", "S2E10 - Finał"],
  [null, 2, "Film", "Film"],
  [1, null, "Film", "Film"],
  [null, null, null, "Bez tytułu"],
  [1, 2, null, "S1E2 - Bez tytułu"],
  [0, 0, "Test", "S0E0 - Test"],
  [null, null, "", ""],
] as const)("favoriteTitle(%s, %s, '%s')", (season, episode, title, expected) => {
  expect(favoriteTitle({
    season, episode, title, id: "a", seriesName: null, thumbnailUrl: null, viewsCount: null, rating: 0,
  })).toBe(expected);
});