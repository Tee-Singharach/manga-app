import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "../app.js";
import { openDatabase } from "../db.js";
import { createMangaDex } from "../mangadex.js";

const A = "aa6c76f7-5f5f-46b6-a800-911145f81b9b";
const B = "4ed1d3ff-dcd4-4038-8c86-e4433b4a01e9";

function setup(fetch = async () => Response.json({ ok: true }), options = {}) {
  const calls = [];
  const db = openDatabase(":memory:");
  const mangadex = createMangaDex({
    minGap: 0,
    ...options,
    fetch: (url, init) => {
      calls.push({ url, init });
      return fetch(url, init);
    },
  });
  return { app: createApp({ db, mangadex }), calls, db };
}
const cookieOf = (res) => res.headers.get("set-cookie").split(";")[0];

test("library is kept per visitor", async () => {
  const { app } = setup();
  const first = await app.request(`/api/me/library/${A}`, { method: "PUT" });
  assert.equal(first.status, 204);
  assert.match(first.headers.get("set-cookie"), /HttpOnly/i);
  const headers = { cookie: cookieOf(first) };
  await app.request(`/api/me/library/${B}`, { method: "PUT", headers });
  await app.request(`/api/me/library/${B}`, { method: "PUT", headers });
  const list = async (h) => (await (await app.request("/api/me/library", { headers: h })).json()).ids;
  assert.deepEqual(await list(headers), [A, B]);
  assert.deepEqual(await list({}), []);
  await app.request(`/api/me/library/${A}`, { method: "DELETE", headers });
  assert.deepEqual(await list(headers), [B]);
});

test("deleting without a visitor cookie is harmless", async () => {
  const { app } = setup();
  assert.equal((await app.request(`/api/me/library/${A}`, { method: "DELETE" })).status, 204);
});

test("history keeps the latest chapter for each manga", async () => {
  const { app } = setup();
  const put = (chapterId, headers = {}) =>
    app.request(`/api/me/history/${A}`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ chapterId, chapter: "1", language: "th" }),
    });
  const headers = { cookie: cookieOf(await put(A)) };
  await put(B, headers);
  const { items } = await (await app.request("/api/me/history", { headers })).json();
  assert.equal(items.length, 1);
  assert.equal(items[0].chapterId, B);
});

test("bad input is rejected", async () => {
  const { app } = setup();
  assert.equal((await app.request("/api/me/library/nope", { method: "PUT" })).status, 400);
  assert.equal((await app.request(`/api/me/history/${A}`, { method: "PUT", body: "x" })).status, 400);
});

test("API responses are cached, shared and sent without browser headers", async () => {
  const { app, calls } = setup();
  const get = () => app.request("/api/manga?limit=1&includes[]=cover_art", { headers: { "user-agent": "Mozilla/5.0", referer: "http://localhost/" } });
  await Promise.all([get(), get()]);
  await get();
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].init.headers, { "User-Agent": "manga-reader/1.0" });
  assert.match(calls[0].url, /^https:\/\/api\.mangadex\.org\/manga\?limit=1&includes/);
});

test("errors are passed on and not cached", async () => {
  const { app, calls } = setup(async () => Response.json({}, { status: 500 }));
  assert.equal((await app.request("/api/manga")).status, 500);
  await app.request("/api/manga");
  assert.equal(calls.length, 2);
});

test("only known paths are proxied", async () => {
  const { app, calls } = setup();
  for (const path of ["/api/user/me", "/api/covers/a/../../x", "/api/me/unknown", "/api/covers/a/b/c"]) {
    assert.equal((await app.request(path)).status, 404, path);
  }
  assert.equal((await app.request("/api/manga", { method: "POST" })).status, 404);
  assert.equal(calls.length, 0);
});

test("network failure gives 502", async () => {
  const { app } = setup(async () => {
    throw new Error("offline");
  });
  assert.equal((await app.request("/api/manga")).status, 502);
});

const imageOf = (body) => new Response(body, { headers: { "content-type": "image/png" } });
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const tempDir = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "manga-server-"));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
};

test("oversized and mistyped bodies are client errors", async () => {
  const { app } = setup();
  const put = (body) => app.request(`/api/me/history/${A}`, { method: "PUT", body });
  assert.equal((await put("x".repeat(3000))).status, 413);
  assert.equal((await put(JSON.stringify({ chapterId: [A] }))).status, 400);
});

test("a visitor can keep 1000 manga in each list", async () => {
  const { app, db } = setup();
  const headers = { cookie: `visitor=${A}` };
  const put = (list, n, body) =>
    app.request(`/api/me/${list}/${uuid(n)}`, { method: "PUT", headers, body });
  const add = db.prepare("INSERT INTO library VALUES (?, ?, 1)");
  const read = db.prepare("INSERT INTO history VALUES (?, ?, 'c', NULL, NULL, ?)");
  for (let n = 1; n <= 1000; n++) {
    add.run(A, uuid(n));
    read.run(A, uuid(n), n);
  }
  read.run(B, uuid(1), 1);

  assert.equal((await put("library", 1001)).status, 409);
  assert.equal((await put("library", 1000)).status, 204, "already saved");
  assert.equal((await put("history", 1001, JSON.stringify({ chapterId: A }))).status, 204);
  const ids = db.prepare("SELECT manga_id AS id FROM history WHERE visitor_id = ?").all(A).map((r) => r.id);
  assert.equal(ids.length, 1000);
  assert.ok(ids.includes(uuid(1001)) && !ids.includes(uuid(1)), "the oldest goes first");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM history WHERE visitor_id = ?").get(B).n, 1);
});

test("a full database refuses new saves but still answers", async () => {
  const { app, db } = setup();
  assert.equal(db.prepare("PRAGMA max_page_count").get().max_page_count, 25600);
  db.exec("PRAGMA max_page_count = 1"); // SQLite uses the current size when it is larger
  let status = 204;
  for (let n = 0; n < 500 && status === 204; n++) {
    status = (await app.request(`/api/me/library/${uuid(n)}`, { method: "PUT" })).status;
  }
  assert.equal(status, 507);
  assert.equal((await app.request("/api/me/library")).status, 200);
});

test("server faults are 500 and reveal nothing", async () => {
  const { app, db } = setup();
  db.exec("DROP TABLE library");
  const res = await app.request(`/api/me/library/${A}`, { method: "PUT" });
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: "server_error" });
});

test("the database has a busy timeout for locks held by another process", (t) => {
  const path = join(tempDir(t), "app.db");
  const db = openDatabase(path);
  assert.equal(db.prepare("PRAGMA busy_timeout").get().timeout, 2000);
  db.close();
});

test("after a 429 MangaDex is left alone for as long as it asks", async () => {
  const limited = { "/manga": { "retry-after": "7" }, "/at-home/server/x": { "x-ratelimit-retry-after": String(Date.now() / 1000 + 30) } };
  const { app, calls } = setup(async (url) => {
    const headers = limited[new URL(url).pathname];
    return Response.json({}, headers && { status: 429, headers });
  });
  const get = (path) => app.request(path);

  const atHome = await get("/api/at-home/server/x");
  assert.equal(atHome.status, 429);
  assert.ok(Math.abs(Number(atHome.headers.get("retry-after")) - 30) <= 1);
  assert.equal((await get("/api/at-home/server/y")).status, 503);
  assert.equal((await get("/api/chapter")).status, 200, "at-home has its own limit");

  assert.equal((await get("/api/manga")).headers.get("retry-after"), "7");
  const before = calls.length;
  const blocked = await get("/api/manga?other=1");
  assert.equal(blocked.status, 503);
  assert.equal(blocked.headers.get("retry-after"), "7");
  assert.equal(calls.length, before);
});

test("a 429 also stops requests that are already queued", async () => {
  const { app, calls } = setup(async () => Response.json({}, { status: 429 }), { minGap: 50 });
  const get = (n) => app.request(`/api/manga?n=${n}`).then((res) => res.status);
  assert.deepEqual(await Promise.all([get(1), get(2), get(3)]), [429, 503, 503]);
  assert.equal(calls.length, 1);
});

test("requests that would wait too long are turned away", async () => {
  const { app } = setup(undefined, { minGap: 40, maxWait: 100 });
  const all = await Promise.all(Array.from({ length: 20 }, (_, n) => app.request(`/api/manga?n=${n}`)));
  const refused = all.filter((res) => res.status === 503);
  assert.ok(refused.length >= 15 && refused.length < 20);
  assert.ok(refused[0].headers.get("retry-after"));
});

test("the cache keeps at most 100 responses", async () => {
  const { app, calls } = setup();
  for (let n = 0; n <= 100; n++) await app.request(`/api/manga?n=${n}`);
  await app.request("/api/manga?n=100");
  assert.equal(calls.length, 101);
  await app.request("/api/manga?n=0");
  assert.equal(calls.length, 102);
});

test("only images are passed on as images", async () => {
  const { app } = setup(async () => new Response("<script>", { headers: { "content-type": "text/html" } }));
  assert.equal((await app.request("/api/covers/a/b.png")).status, 502);
});

test("the image timeout covers the start, not a slow download", async () => {
  const slow = (url, { signal }) => {
    if (url.endsWith("hang.png")) {
      return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
    }
    return imageOf(new ReadableStream({
      async start(controller) {
        signal.addEventListener("abort", () => controller.error(signal.reason));
        await sleep(200);
        controller.enqueue(new TextEncoder().encode("done"));
        controller.close();
      },
    }));
  };
  const { app } = setup(slow, { timeout: 50 });
  assert.equal(await (await app.request("/api/covers/a/slow.png")).text(), "done");
  assert.equal((await app.request("/api/covers/a/hang.png")).status, 502);
});

test("leaving before an image starts cancels the upstream request", async (t) => {
  let started, cancelled;
  const hasStarted = new Promise((resolve) => (started = resolve));
  const isCancelled = new Promise((resolve) => (cancelled = resolve));
  const { app } = setup((url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => { cancelled(true); reject(signal.reason); });
    started();
  }));
  const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 });
  t.after(() => server.close());
  await once(server, "listening");

  const visitor = new AbortController();
  const request = fetch(`http://127.0.0.1:${server.address().port}/api/covers/a/b.png`, { signal: visitor.signal });
  await hasStarted;
  visitor.abort();
  await assert.rejects(request);
  assert.equal(await Promise.race([isCancelled, sleep(2000)]), true);
});

test("the site answers its routes, not missing files or API paths", async (t) => {
  const siteRoot = tempDir(t);
  mkdirSync(join(siteRoot, "assets"));
  writeFileSync(join(siteRoot, "index.html"), "home");
  writeFileSync(join(siteRoot, "assets", "app-1.js"), "js");
  const app = createApp({ db: openDatabase(":memory:"), mangadex: createMangaDex(), siteRoot });
  const get = (path) => app.request(path);

  for (const path of ["/", `/manga/${A}`]) {
    const res = await get(path);
    assert.equal(await res.text(), "home");
    assert.equal(res.headers.get("cache-control"), "no-cache");
  }
  assert.match((await get("/assets/app-1.js")).headers.get("cache-control"), /immutable/);
  for (const path of ["/assets/app-0.js", "/assets/gone", "/gone.png", "/api/nope", "/api", "/assets/..%5c..%5cindex.html"]) {
    assert.equal((await get(path)).status, 404, path);
  }
});

test("stopping lets a running response finish", async (t) => {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");

  // Windows cannot send SIGINT to a child, so a message raises it inside the process
  const preload = `
    globalThis.fetch = () => new Promise((resolve) => setTimeout(resolve, 400,
      new Response("done", { headers: { "content-type": "image/png" } })));
    process.on("message", () => process.emit("SIGINT"));`;
  const dir = tempDir(t);
  const child = fork(fileURLToPath(new URL("../index.js", import.meta.url)), {
    cwd: dir,
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), DATABASE_PATH: join(dir, "app.db") },
    execArgv: ["--import", `data:text/javascript,${encodeURIComponent(preload)}`],
    silent: true,
  });
  t.after(() => child.kill());
  await once(child.stdout, "data");

  const exited = once(child, "exit");
  const response = fetch(`http://127.0.0.1:${port}/api/covers/a/b.png`, { headers: { connection: "close" } });
  await sleep(150);
  child.send("stop");
  assert.equal(await (await response).text(), "done");
  assert.deepEqual(await exited, [0, null]);
});
