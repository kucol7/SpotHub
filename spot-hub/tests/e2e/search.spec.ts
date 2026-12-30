import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { button, fits, visit } from "./helpers";

const input = (page: Page) => page.getByRole("combobox", { name: "Szukaj filmów i seriali" });

test.beforeEach(async ({ page }) => {
  await visit(page, "/");
  await button(page, "Wyszukaj").click();
  await expect(input(page)).toBeFocused();
});

test("Otwarcie wyszukiwarki", async ({ page }) => {
  await expect(button(page, "Wyszukaj")).toHaveAttribute("aria-expanded", "true");
});

test("Wynik dla dostępnego tytułu", async ({ page }) => {
  const response = await page.request.get("/api/search-index");
  expect(response.ok()).toBe(true);
  const videos: { title: string | null }[] = await response.json();
  const title = videos.find(video => video.title?.trim())?.title?.trim();
  if (!title) throw new Error("Brak tytułów w indeksie");
  await input(page).fill(title);
  await expect(page.getByRole("option").filter({ hasText: title }).first()).toBeVisible();
});

test("Wybór wyniku klawiaturą", async ({ page }) => {
  const first = page.getByRole("option").first();
  await expect(first).toBeVisible();
  const target = await first.getAttribute("href");
  await input(page).press("ArrowDown");
  await expect(first).toHaveAttribute("aria-selected", "true");
  await input(page).press("Enter");
  await expect(page).toHaveURL(url => url.pathname === target);
  await expect(input(page)).toBeHidden();
});

test("Zatwierdzenie frazy", async ({ page }) => {
  const query = "film i serial";
  await input(page).fill(query);
  await input(page).press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/search" && url.searchParams.get("q") === query);
});

test("Czyszczenie", async ({ page }) => {
  await input(page).fill("film");
  await button(page, "Wyczyść wyszukiwanie").click();
  await expect(input(page)).toHaveValue("");
});

test("Escape przywraca fokus", async ({ page }) => {
  await input(page).press("Escape");
  await expect(input(page)).toBeHidden();
  await expect(button(page, "Wyszukaj")).toBeFocused();
});

test("Kliknięcie poza popupem", async ({ page }) => {
  await page.locator("nav.sh-navbar").click({ position: { x: 2, y: 2 } });
  await expect(input(page)).toBeHidden();
});

test("Popup mieści się na ekranie @rwd", async ({ page }) => {
  await expect(page.getByRole("option").first()).toBeVisible();
  await fits(page, page.getByRole("search"));
});