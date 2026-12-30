import { afterEach, expect, it, vi } from "vitest";
import { coerceReviewRow, coerceVideoRow, getAllVideoIds, getMockNextVideo, getMockVideo } from "@/lib/watch";

const created_at = "2025-03-01T10:00:00.000Z";
afterEach(() => { vi.useRealTimers(); });

it.each([null, false, 1, "film"])("odrzuca niepoprawne dane %s", value => {
  expect(coerceVideoRow(value, "v")).toBeNull();
  expect(coerceReviewRow(value, "r")).toBeNull();
});

it.each([[-1, 0], [7, 5], ["3.5", 3.5], [NaN, 0], ["?", 0]] as const)("ocena filmu i recenzji: %s", (rating, expected) => {
  expect(coerceVideoRow({ rating }, "v")?.rating).toBe(expected);
  expect(coerceReviewRow({ rating, created_at }, "r")?.rating).toBe(expected);
});

it("uzupełnia brakujące pola filmu", () => {
  expect(coerceVideoRow({ title: " ", season: 1, series_name: "A" }, "v")).toMatchObject({
    id: "v", episodeLabel: "", episodeTitle: "Bez tytułu", description: "", views: "0", thumbnailUrl: null,
  });
});

it("formatuje metadane odcinka", () => {
  expect(coerceVideoRow({ series_name: " A ", title: " Pilot ", description: " Opis ", season: "1", episode: 2, views_count: 7 }, "v"))
    .toMatchObject({ seriesTitle: "A", episodeLabel: "S1E2", episodeTitle: "Pilot", description: "Opis", views: "7" });
});

it.each(["content", "body", "text"])("czyta treść z %s", key => {
  expect(coerceReviewRow({ [key]: " Ocena ", created_at }, "r")?.content).toBe("Ocena");
});

it.each([true, false])("profil w tablicy: %s", array => {
  const profile = { username: "Ada", avatar_url: "avatar" };
  const row = { created_at, profiles: array ? [profile] : profile, review_likes: [{ user_id: "a" }, { user_id: "b" }] };
  expect(coerceReviewRow(row, "r", "b")).toMatchObject({ nickname: "Ada", avatarUrl: "avatar", likeCount: 2, isLiked: true });
  expect(coerceReviewRow(row, "r")?.isLiked).toBe(false);
  expect(coerceReviewRow(row, "r", "c")?.isLiked).toBe(false);
});

it("ustawia domyślną datę i autora", () => {
  vi.useFakeTimers().setSystemTime(new Date(created_at));
  expect(coerceReviewRow({}, "r")).toMatchObject({ id: "r", createdAt: created_at, nickname: "Użytkownik" });
});

it("lokalne identyfikatory prowadzą do filmów", () => {
  const ids = getAllVideoIds();
  expect(ids).toContain("ceprowski-1");
  for (const id of ids) expect(getMockVideo(id)?.id).toBe(id);
  expect(getMockVideo("brak")).toBeNull();
});

it("przechodzi między sezonami, ale nie kategoriami", () => {
  expect(getMockNextVideo("ceprowski-4")).toMatchObject({ id: "ceprowski-5", episodeLabel: "S2E1" });
  expect(getMockNextVideo("ceprowski-5")).toBeNull();
});