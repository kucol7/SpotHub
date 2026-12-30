import { expect, test } from "./fixtures";
import { button, discover, visit } from "./helpers";

test.beforeEach(async ({ page }) => visit(page, await discover(page, "watch")));

test("Przycisk udostępniania", async ({ page }) => {
  await expect(button(page, "Udostępnij")).toBeVisible();
});

for (const success of [true, false]) {
  test(success ? "Kopiuje adres odcinka" : "Odmowa dostępu do schowka", async ({ page }) => {
    const writes: string[] = [];
    await page.exposeFunction("copyLink", (value: string) => {
      writes.push(value);
      if (!success) throw new Error("Odmowa");
    });
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
      value: { writeText: Reflect.get(window, "copyLink") }, configurable: true,
    }) && true);
    await button(page, "Udostępnij").click();
    await expect(page.getByText(success ? "Skopiowano do schowka" : "Nie udało się skopiować", { exact: true })).toBeVisible();
    expect(writes).toEqual([page.url()]);
    const name = success ? "Link skopiowany" : "Udostępnij";
    await expect(button(page, name)).toHaveAttribute("title", name);
  });
}