import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { button, visit } from "./helpers";

function styles(page: Page) {
  return page.evaluate(() => [document.documentElement, document.body].map(element => {
    const { overflow, overscrollBehavior } = element.style;
    return { overflow, overscrollBehavior };
  }));
}

for (const stage of ["start", "blokada", "pauza", "wznowienie"]) {
  test(`Pytong: ${stage} @auth`, async ({ page }) => {
    await visit(page, "/games/pytong");
    await page.bringToFront();
    await expect.poll(() => page.evaluate(() => document.hasFocus())).toBe(true);
    const board = page.locator('canvas[aria-label="Plansza Pytonga"]');
    await expect(board).toBeVisible();
    const before = await styles(page);
    const touch = await board.evaluate(el => getComputedStyle(el).touchAction);
    const pause = button(page, "Pauza");
    const locked = async () => {
      await expect(board).toHaveCSS("touch-action", "none");
      await expect.poll(() => styles(page)).toEqual(Array(2).fill({ overflow: "hidden", overscrollBehavior: "none" }));
    };
    await button(page, "Graj").click();
    await expect(pause).toBeEnabled();
    if (stage === "start") return;
    await locked();
    if (stage === "blokada") return;
    await pause.click();
    const resume = page.locator('button[aria-label="Wznów"]');
    await expect(resume).toBeEnabled();
    await expect.poll(() => styles(page)).toEqual(before);
    await expect(board).toHaveCSS("touch-action", touch);
    if (stage === "pauza") return;
    await resume.click();
    await locked();
  });
}

for (const edit of [false, true]) {
  test(`Spotle: ${edit ? "korekta" : "wpisywanie"} @auth`, async ({ page, isMobile }) => {
    await visit(page, "/games/spotle");
    const row = page.locator('[aria-label="Plansza"] > div').filter({ has: page.locator('[aria-label^="Puste"]') }).first();
    await expect(row).toBeVisible();
    const index = await row.evaluate(el => Array.from(el.parentElement!.children).indexOf(el));
    const draft = page.locator('[aria-label="Plansza"] > div').nth(index);
    const key = (letter: string) => page.locator(`button[data-key="${letter}"]`);
    if (isMobile) for (const letter of "KOTKI") await key(letter).click();
    else await page.keyboard.type("kotki");
    await expect(draft).toHaveText("KOTKI");
    if (edit) {
      await key("Backspace").click();
      await expect(draft).toHaveText("KOTK");
      await key("I").click();
      await expect(draft).toHaveText("KOTKI");
    }
  });
}