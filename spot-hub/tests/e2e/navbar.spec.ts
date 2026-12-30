import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { button, fits, hamburger, menu, visit } from "./helpers";

test.beforeEach(async ({ page }) => visit(page, "/"));

test("Panel domyślnie ukryty @rwd", async ({ page }) => {
  await expect(menu(page)).toHaveCSS("visibility", "hidden");
  await expect(menu(page)).toHaveCSS("pointer-events", "none");
  await expect(menu(page)).toHaveCSS("opacity", "0");
});

test("Dostępność zamkniętego i otwartego menu", async ({ page }) => {
  for (const [step, open] of [false, true, false].entries()) {
    if (step) await hamburger(page).click();
    await expect(hamburger(page)).toHaveAttribute("aria-expanded", String(open));
    await expect(menu(page)).toHaveAttribute("aria-hidden", String(!open));
    await expect(menu(page)).toHaveJSProperty("inert", !open);
  }
});

async function outside(page: Page) {
  await page.locator("nav.sh-navbar").click({ position: { x: 2, y: 2 } });
}

for (const method of ["przycisk", "Escape", "klik poza panelem"]) {
  test(`Zamykanie menu: ${method}`, async ({ page }) => {
    await hamburger(page).click();
    await expect(menu(page)).toBeVisible();
    if (method === "Escape") await page.keyboard.press("Escape");
    else if (method === "przycisk") await hamburger(page).click();
    else await outside(page);
    await expect(menu(page)).toBeHidden();
    await expect(hamburger(page)).toHaveAttribute("aria-expanded", "false");
  });
}

test("Wybór linku zamyka menu", async ({ page }) => {
  await hamburger(page).click();
  await menu(page).getByRole("link", { name: "Wszystkie filmy" }).click();
  await expect(page).toHaveURL(url => url.pathname === "/all");
  await expect(hamburger(page)).toHaveAttribute("aria-expanded", "false");
  await expect(menu(page).filter({ visible: true })).toHaveCount(0);
});

async function categories(page: Page, width: number) {
  await expect(menu(page).getByText("Kategorie", { exact: true })).toBeVisible({ visible: width < 1280 });
  await expect(menu(page).locator('a[href^="/category/"]').first()).toBeVisible({ visible: width < 1280 });
  await expect(page.locator('nav.sh-navbar > div:first-child a[href^="/category/"]').first()).toBeVisible({ visible: width >= 1280 });
}

async function login(page: Page, width: number) {
  for (const label of ["Zaloguj się", "Zarejestruj się"]) {
    await expect(menu(page).getByText(label, { exact: true })).toBeVisible({ visible: width < 768 });
  }
  const bar = page.locator("nav.sh-navbar > div:nth-child(2)");
  await expect(bar.getByText("Zaloguj", { exact: true })).toBeVisible({ visible: width < 768 });
  for (const label of ["Zaloguj się", "Zarejestruj"]) await expect(bar.getByText(label, { exact: true })).toBeVisible({ visible: width >= 768 });
}

test("Kategorie @rwd", async ({ page }) => {
  await hamburger(page).click();
  await categories(page, page.viewportSize()!.width);
});

test("Linki logowania i rejestracji @rwd", async ({ page }) => {
  await hamburger(page).click();
  await login(page, page.viewportSize()!.width);
});

test("Szerokość panelu @rwd", async ({ page }) => {
  await fits(page);
  await hamburger(page).click();
  await fits(page, menu(page));
});

test("Granice md i xl @rwd", async ({ page }) => {
  await hamburger(page).click();
  for (const width of [767, 768, 1279, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await categories(page, width);
    await login(page, width);
    await fits(page, menu(page));
  }
});

test("Gość nie widzi konta", async ({ page }) => {
  await expect(button(page, "Konto")).toHaveCount(0);
});

test("Panel profilu @auth", async ({ page }) => {
  const account = button(page, "Konto");
  const panel = page.locator('.sh-dropdown:has(a[href="/profile/me"])');
  for (const escape of [true, false]) {
    await expect(account).toHaveAttribute("aria-expanded", "false");
    await account.click();
    await expect(panel.getByText("Mój profil")).toBeVisible();
    if (escape) await page.keyboard.press("Escape");
    else await outside(page);
    await expect(panel).toBeHidden();
  }
});