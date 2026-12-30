import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { button, discover, visit } from "./helpers";

function monitor(page: Page, markers: string[]) {
  const checks: Promise<string | null>[] = [];
  const indexes: string[] = [];
  page.on("request", request => {
    const path = new URL(request.url()).pathname;
    if (path === "/api/search-index") indexes.push(path);
    if (!path.includes("/_next/static/") || !path.endsWith(".js")) return;
    checks.push(request.response().then(async response => {
      if (response && !response.ok()) throw new Error(path);
      let source = await response?.text().catch(() => undefined);
      if (source === undefined) {
        const asset = await page.request.get(request.url(), { maxRedirects: 0 });
        if (!asset.ok()) throw new Error(path);
        source = await asset.text();
      }
      return markers.every(marker => source.includes(marker)) ? path : null;
    }).catch(() => `Nie odczytano ${path}`));
  });
  return {
    indexes,
    async matches() {
      expect(checks.length).toBeGreaterThan(0);
      const paths = (await Promise.all(checks)).filter((path): path is string => !!path);
      expect(paths.filter(path => path.startsWith("Nie odczytano"))).toEqual([]);
      return paths;
    },
  };
}

test("Fuse dopiero po otwarciu wyszukiwarki", async ({ page }) => {
  const chunks = monitor(page, ["fieldNormWeight", "ignoreFieldNorm", "useExtendedSearch"]);
  await visit(page, "/");
  await expect(page.locator('main a[href^="/watch/"]').first()).toBeVisible();
  expect(await chunks.matches()).toEqual([]);
  expect(chunks.indexes).toEqual([]);
  await button(page, "Wyszukaj").click();
  await expect(page.getByRole("option").first()).toBeVisible();
  expect(chunks.indexes.length).toBeGreaterThan(0);
  expect((await chunks.matches()).length).toBeGreaterThan(0);
});

test("HLS dopiero po kliknięciu Play", async ({ page }, info) => {
  const catalog = await page.context().newPage();
  const path = await discover(catalog, "watch");
  await catalog.close();
  const chunks = monitor(page, ["hlsManifestParsed", "hlsMediaAttached", "hlsLevelLoaded"]);
  await visit(page, path);
  await page.waitForFunction(() => localStorage.getItem("spothub_player_volume") !== null);
  const play = button(page, "Odtwórz");
  await expect(play).toBeVisible();
  const media = await page.locator("video").first().evaluateHandle(element => {
    if (!(element instanceof HTMLVideoElement)) throw new Error("Brak odtwarzacza");
    const state = { direct: false };
    const observer = new MutationObserver(records => {
      for (const src of [element.src, ...records.map(record => record.oldValue)]) {
        if (!src || src.startsWith("blob:")) continue;
        if (/\.mp4$/i.test(new URL(src, document.baseURI).pathname) || element.canPlayType("application/vnd.apple.mpegurl")) {
          state.direct = true;
          observer.disconnect();
        }
      }
    });
    observer.observe(element, { attributeFilter: ["src"], attributeOldValue: true });
    return state;
  });
  expect(await chunks.matches()).toEqual([]);
  await play.click();
  await expect.poll(async () => (await chunks.matches()).length > 0 || await media.evaluate(state => state.direct)).toBe(true);
  if (!(await chunks.matches()).length) info.annotations.push({ type: "media", description: "MP4 lub natywny HLS" });
});