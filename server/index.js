import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { openDatabase } from "./db.js";
import { createMangaDex } from "./mangadex.js";

const db = openDatabase(config.databasePath);
const app = createApp({
  db,
  mangadex: createMangaDex(),
  secureCookies: config.secureCookies,
  // After `npm run build`, the same server also serves the site
  siteRoot: existsSync("dist/index.html") ? "dist" : null,
});

const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, (info) =>
  console.log(`Server ready on http://${info.address}:${info.port}`)
);

// Let running responses finish, but not for longer than 5 seconds
function stop() {
  db.close();
  process.exit(0);
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(stop);
    setTimeout(stop, 5000).unref();
  });
}
