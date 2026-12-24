import { getRequestListener } from "@hono/node-server";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { openDatabase } from "./db.js";
import { createMangaDex } from "./mangadex.js";

// Runs the backend inside `npm run dev`, so one command starts everything.
// Changes in server/ need a restart.
export function backendForDev(vite) {
  const db = openDatabase(config.databasePath);
  const app = createApp({ db, mangadex: createMangaDex(), secureCookies: false });
  const listener = getRequestListener(app.fetch, { overrideGlobalObjects: false });

  vite.middlewares.use((req, res, next) => (req.url.startsWith("/api/") ? listener(req, res) : next()));
  vite.httpServer?.once("close", () => db.close());
}
