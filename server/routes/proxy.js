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
      const res = await mangadex.image(path);
      if (!res.ok) return c.body(null, res.status === 404 ? 404 : 502);
      return c.body(res.body, 200, {
        "Content-Type": res.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      });
    }
    if (API.test(path)) {
      const { status, body, type } = await mangadex.json(path + search);
      return c.body(body, status, { "Content-Type": type || "application/json" });
    }
    return c.json({ error: "not_found" }, 404);
  });

  return app;
}
