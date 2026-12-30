import { expect, test as base } from "@playwright/test";
import { GRID_SIZE } from "../../lib/pytong/config";

export { expect };

const state = process.env.PLAYWRIGHT_AUTH_STATE;
const isolated = process.env.PLAYWRIGHT_ISOLATED_ORIGIN;

export const test = base.extend({
  storageState: async ({ baseURL }, provide, info) => {
    const auth = info.tags.includes("@auth");
    if (auth && (!state || !baseURL || isolated !== new URL(baseURL).origin)) {
      const reason = "Wymagane PLAYWRIGHT_AUTH_STATE i PLAYWRIGHT_ISOLATED_ORIGIN dla testowej bazy";
      if (process.env.PLAYWRIGHT_REQUIRE_AUTH === "1" || state) throw new Error(reason);
      info.skip(true, reason);
    }
    await provide(auth ? state : undefined);
  },
  page: async ({ page, context, baseURL }, provide, info) => {
    const errors: string[] = [];
    const origin = new URL(baseURL!).origin;
    await context.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      const method = request.method();
      if (url.origin === origin && method === "POST") {
        if (/^\/api\/videos\/[^/]+\/view$/.test(path)) return route.fulfill({ json: { viewsCount: 1 } });
        if (path === "/api/games/pytong/start" && info.tags.includes("@auth")) {
          return route.fulfill({ json: { seed: 42, gridSize: GRID_SIZE, sessionId: "e2e" } });
        }
      }
      if (path.startsWith("/api/account/delete") || !["GET", "HEAD", "OPTIONS"].includes(method)) {
        errors.push(`Zablokowano ${method} ${path}`);
        return route.abort();
      }
      return route.continue();
    });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() !== "error") return;
      if (info.tags.includes("@404") && message.location().url === page.url() && /^Failed to load resource:.*404/.test(message.text())) return;
      errors.push(`${message.text()} ${message.location().url.split("?")[0]}`);
    });
    await provide(page);
    expect(errors).toEqual([]);
  },
});