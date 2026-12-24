import { join } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { meRoutes } from "./routes/me.js";
import { proxyRoutes } from "./routes/proxy.js";

const SQLITE_FULL = 13;

export function createApp({ db, mangadex, secureCookies, siteRoot }) {
  const app = new Hono();
  app.use("/api/*", secureHeaders());
  app.get("/api/health", (c) => c.json({ status: "ok" }));
  app.route("/api/me", meRoutes(db, { secureCookies }));
  app.all("/api/me/*", (c) => c.json({ error: "not_found" }, 404));
  app.route("/api", proxyRoutes(mangadex));
  if (siteRoot) serveSite(app, siteRoot);

  app.onError((error, c) => {
    console.error(c.req.method, c.req.path, error.message);
    if (error.errcode === SQLITE_FULL) return c.json({ error: "storage_full" }, 507);
    return c.json({ error: "server_error" }, 500);
  });
  return app;
}

// The built site. Its routes get index.html, but a missing file stays a 404.
function serveSite(app, root) {
  const isAsset = (path) => path.startsWith("/assets/"); // Vite puts a hash in these names
  const onFound = (_file, c) =>
    c.header("Cache-Control", isAsset(c.req.path) ? "public, max-age=31536000, immutable" : "no-cache");
  const index = serveStatic({ path: join(root, "index.html"), onFound });

  app.use("*", serveStatic({ root, onFound }));
  app.get("*", (c, next) =>
    isAsset(c.req.path) || /\.\w+$/.test(c.req.path) ? c.notFound() : index(c, next)
  );
}
