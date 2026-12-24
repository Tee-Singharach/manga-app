import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { openDatabase } from "./db.js";
import { createMangaDex } from "./mangadex.js";

const db = openDatabase(config.databasePath);
const app = createApp({ db, mangadex: createMangaDex(), secureCookies: config.secureCookies });

// After `npm run build`, the same server also serves the site
if (existsSync("dist/index.html")) {
  app.use("*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, (info) =>
  console.log(`Server ready on http://${info.address}:${info.port}`)
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close();
    db.close();
    process.exit(0);
  });
}
