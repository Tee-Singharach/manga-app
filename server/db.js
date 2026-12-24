import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 2000;
    PRAGMA max_page_count = 25600; -- about 100 MB, then saving fails with SQLITE_FULL
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS library (
      visitor_id TEXT NOT NULL,
      manga_id   TEXT NOT NULL,
      added_at   INTEGER NOT NULL,
      PRIMARY KEY (visitor_id, manga_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS history (
      visitor_id TEXT NOT NULL,
      manga_id   TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      chapter    TEXT,
      language   TEXT,
      read_at    INTEGER NOT NULL,
      PRIMARY KEY (visitor_id, manga_id)
    ) STRICT;
  `);
  return db;
}
