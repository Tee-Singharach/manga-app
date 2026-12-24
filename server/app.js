import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { meRoutes } from "./routes/me.js";
import { proxyRoutes } from "./routes/proxy.js";

export function createApp({ db, mangadex, secureCookies }) {
  const app = new Hono();
  app.use("/api/*", secureHeaders());
  app.get("/api/health", (c) => c.json({ status: "ok" }));
  app.route("/api/me", meRoutes(db, { secureCookies }));
  app.all("/api/me/*", (c) => c.json({ error: "not_found" }, 404));
  app.route("/api", proxyRoutes(mangadex));
  app.onError((error, c) => {
    console.error(c.req.method, c.req.path, error.message);
    return c.json({ error: "upstream_or_server_error" }, 502);
  });
  return app;
}
