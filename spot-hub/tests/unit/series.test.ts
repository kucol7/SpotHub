import { expect, it } from "vitest";
import { getSeriesBySlug, SERIES_BY_SLUG } from "@/lib/series";

it.each([
  ["wojciech-ceprowski", "Wojciech Ceprowski"], ["nienawidze-gotowac", "Nienawidzę Gotować"],
  ["detektyw-stefanowicz", "Detektyw Stefanowicz"], ["inne", "Inne Filmy"],
])("odnajduje serię %s", (slug, name) => {
  expect(getSeriesBySlug(slug)?.seriesName).toBe(name);
});

it.each(["", "nieznany"])("brak serii dla '%s'", slug => {
  expect(getSeriesBySlug(slug)).toBeNull();
});

it("każda seria ma nazwę, tytuł i opis", () => {
  for (const { seriesName, title, description } of Object.values(SERIES_BY_SLUG)) {
    for (const field of [seriesName, title, description]) expect(field.trim()).not.toBe("");
  }
});