import { expect, test } from "./fixtures";
import { button, discover, fits, visit } from "./helpers";

for (const path of ["/", "/all", "/category", "/search", "/about-us", "/privacy-policy", "/terms-of-service", "/games/spotle", "/games/pytong", "/watch"]) {
  test(`200 ${path} @rwd`, async ({ page }) => {
    const target = path === "/category" ? await discover(page, "category") : path === "/watch" ? await discover(page, "watch") : path;
    await visit(page, target);
    if (path === "/watch") await expect(button(page, "Odtwórz")).toBeVisible();
    else if (path === "/search") await expect(page.locator("main input")).toBeVisible();
    else if (path === "/" || path === "/all") await expect(page.locator('main a[href^="/watch/"]').first()).toBeVisible();
    else await expect(page.locator("main h1").first()).toBeVisible();
    if (path.startsWith("/games/")) await expect(page.locator(`main a[href="/login?next=${path}"]`)).toBeVisible();
    await fits(page);
  });
}

test("Nieznana trasa @404 @rwd", async ({ page }) => {
  await visit(page, `/e2e-${crypto.randomUUID()}`, 404);
  await expect(page.getByRole("heading", { name: "Nie znaleziono strony" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Wszystkie filmy" })).toHaveAttribute("href", "/all");
  await fits(page);
});