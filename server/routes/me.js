import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getCookie, setCookie } from "hono/cookie";
import { randomUUID } from "node:crypto";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX_ITEMS = 1000; // per visitor, in each list
const YEAR = 60 * 60 * 24 * 365;

// Library and reading history. There are no accounts: each browser gets a random
// ID in an HttpOnly cookie, created the first time it saves something.
export function meRoutes(db, { secureCookies = false } = {}) {
  const sql = {
    library: db.prepare("SELECT manga_id FROM library WHERE visitor_id = ? ORDER BY added_at, rowid"),
    add: db.prepare("INSERT OR IGNORE INTO library (visitor_id, manga_id, added_at) VALUES (?, ?, ?)"),
    others: db.prepare("SELECT COUNT(*) AS n FROM library WHERE visitor_id = ? AND manga_id <> ?"),
    remove: db.prepare("DELETE FROM library WHERE visitor_id = ? AND manga_id = ?"),
    history: db.prepare(
      `SELECT manga_id AS mangaId, chapter_id AS chapterId, chapter, language, read_at AS readAt
       FROM history WHERE visitor_id = ? ORDER BY read_at DESC LIMIT 100`
    ),
    read: db.prepare(
      `INSERT INTO history (visitor_id, manga_id, chapter_id, chapter, language, read_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (visitor_id, manga_id) DO UPDATE SET
         chapter_id = excluded.chapter_id, chapter = excluded.chapter,
         language = excluded.language, read_at = excluded.read_at`
    ),
    trim: db.prepare(
      `DELETE FROM history WHERE visitor_id = ?1 AND manga_id NOT IN
         (SELECT manga_id FROM history WHERE visitor_id = ?1 ORDER BY read_at DESC, rowid DESC LIMIT ${MAX_ITEMS})`
    ),
    forget: db.prepare("DELETE FROM history WHERE visitor_id = ? AND manga_id = ?"),
  };

  const visitor = (c) => {
    const id = getCookie(c, "visitor");
    return UUID.test(id || "") ? id : null;
  };
  const ensureVisitor = (c) => {
    const id = visitor(c) || randomUUID();
    setCookie(c, "visitor", id, { path: "/", httpOnly: true, sameSite: "Lax", secure: secureCookies, maxAge: YEAR });
    return id;
  };
  const tooLarge = (c) => c.json({ error: "too_large" }, 413);
  const shortText = (value) => (typeof value === "string" ? value.slice(0, 32) : null);

  const app = new Hono();

  app.use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });
  app.use("/:list/:mangaId", async (c, next) => {
    if (!UUID.test(c.req.param("mangaId"))) return c.json({ error: "invalid_id" }, 400);
    await next();
  });

  app.get("/library", (c) => c.json({ ids: sql.library.all(visitor(c)).map((row) => row.manga_id) }));
  app.put("/library/:mangaId", (c) => {
    if (sql.others.get(visitor(c), c.req.param("mangaId")).n >= MAX_ITEMS) {
      return c.json({ error: "library_full" }, 409);
    }
    sql.add.run(ensureVisitor(c), c.req.param("mangaId"), Date.now());
    return c.body(null, 204);
  });
  app.delete("/library/:mangaId", (c) => {
    sql.remove.run(visitor(c), c.req.param("mangaId"));
    return c.body(null, 204);
  });

  app.get("/history", (c) => c.json({ items: sql.history.all(visitor(c)) }));
  app.put("/history/:mangaId", bodyLimit({ maxSize: 2048, onError: tooLarge }), async (c) => {
    const body = await c.req.json().catch(() => null);
    if (typeof body?.chapterId !== "string" || !UUID.test(body.chapterId)) return c.json({ error: "invalid_chapter" }, 400);
    const id = ensureVisitor(c);
    sql.read.run(
      id, c.req.param("mangaId"), body.chapterId,
      shortText(body.chapter), shortText(body.language), Date.now()
    );
    sql.trim.run(id);
    return c.body(null, 204);
  });
  app.delete("/history/:mangaId", (c) => {
    sql.forget.run(visitor(c), c.req.param("mangaId"));
    return c.body(null, 204);
  });

  return app;
}
