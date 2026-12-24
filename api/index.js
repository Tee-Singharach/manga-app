import { Hono } from "hono";
import { createMangaDex } from "../server/mangadex.js";
import { proxyRoutes } from "../server/routes/proxy.js";

// The only Vercel Function: vercel.json rewrites every /api/* request here.
// It leaves out /api/me because SQLite can't persist on Vercel, so the site
// falls back to localStorage. Don't import server/app.js, which loads SQLite.
const app = new Hono();

// Image file names change with their content, so the CDN can keep them.
const IMAGE_TTL = "max-age=2592000";
const JSON_TTL = "max-age=60, stale-while-revalidate=300";

app.use("/api/*", async (c, next) => {
  await next();
  if (c.res.status !== 200) return;
  const isImage = c.res.headers.get("content-type")?.startsWith("image/");
  c.header("Vercel-CDN-Cache-Control", isImage ? IMAGE_TTL : JSON_TTL);
});

app.route("/api", proxyRoutes(createMangaDex()));

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((error, c) => {
  console.error(c.req.method, c.req.path, error.message);
  return c.json({ error: "upstream_error" }, 502);
});

export default { fetch: (request) => app.fetch(request) };
