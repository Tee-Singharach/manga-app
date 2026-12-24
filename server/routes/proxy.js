import { Hono } from "hono";

const IMAGE = /^\/(covers|data|data-saver)\/[\w-]+\/[\w.-]+$/;
const API = /^\/(manga|chapter|at-home\/server)(\/[\w-]+)?$/;

// Read-only proxy for the parts of MangaDex the site uses
export function proxyRoutes(mangadex) {
  const app = new Hono();

  app.get("/*", async (c) => {
    const { pathname, search } = new URL(c.req.url);
    const path = pathname.replace(/^\/api/, "");

    if (IMAGE.test(path)) {
      const res = await mangadex.image(path, c.req.raw.signal);
      const type = res.headers.get("content-type") || "image/jpeg";
      if (!res.ok || !type.startsWith("image/")) {
        await res.body?.cancel();
        return c.body(null, res.status === 404 ? 404 : 502);
      }
      return c.body(res.body, 200, {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      });
    }
    if (API.test(path)) {
      const { status, body, type, retryAfter } = await mangadex.json(path + search);
      if (retryAfter) c.header("Retry-After", String(retryAfter));
      return c.body(body, status, { "Content-Type": type || "application/json" });
    }
    return c.json({ error: "not_found" }, 404);
  });

  app.onError((error, c) => {
    // Visitors leave all the time; that is not worth a log line
    if (!c.req.raw.signal.aborted) console.error(c.req.method, c.req.path, error.message);
    return c.json({ error: "upstream_error" }, 502);
  });

  return app;
}
