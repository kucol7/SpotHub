import { expect, test } from "./fixtures";

for (const path of ["/profile/me", "/profile/settings", "/profile/edit"]) {
  test(`Gość: ${path} prowadzi do logowania`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(url => url.pathname === "/login");
    if (path !== "/profile/settings") expect(new URL(page.url()).searchParams.get("next")).toBe(path);
  });
}