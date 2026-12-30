import type { Locator, Page } from "@playwright/test";
import { expect } from "./fixtures";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const menu = (page: Page) => page.locator("nav.sh-navbar > .sh-dropdown");
export const hamburger = (page: Page) => button(page, "Menu nawigacyjne");

export async function visit(page: Page, path: string, status = 200) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(status);
  expect(new URL(page.url()).pathname).toBe(path);
  await expect(hamburger(page)).toBeVisible();
  await expect(page.locator('nav.sh-navbar > div:nth-child(2) :is(a[href="/login"],button[aria-label="Konto"]):visible')).toBeVisible();
}

export async function fits(page: Page, panel?: Locator) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  if (panel) {
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= document.documentElement.clientWidth;
    })).toBe(true);
  }
}

export async function discover(page: Page, kind: "watch" | "category") {
  await visit(page, kind === "watch" ? "/all" : "/");
  if (kind === "category" && page.viewportSize()!.width < 1280) await hamburger(page).click();
  const root = kind === "watch" ? "main" : "nav.sh-navbar";
  const link = page.locator(`${root} a[href^="/${kind}/"]:visible`).first();
  await expect(link, `Brak dostępnego linku /${kind}/`).toBeVisible();
  const url = new URL(await link.evaluate(a => (a as HTMLAnchorElement).href));
  expect(url.origin).toBe(new URL(page.url()).origin);
  expect(url.pathname).toMatch(new RegExp(`^/${kind}/[^/]+$`));
  return url.pathname;
}