import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../app.js";
import { openDatabase } from "../db.js";
import { createMangaDex } from "../mangadex.js";

const A = "aa6c76f7-5f5f-46b6-a800-911145f81b9b";
const B = "4ed1d3ff-dcd4-4038-8c86-e4433b4a01e9";

function setup(fetch = async () => Response.json({ ok: true })) {
  const calls = [];
  const mangadex = createMangaDex({
    minGap: 0,
    fetch: (url, init) => {
      calls.push({ url, init });
      return fetch(url, init);
    },
  });
  return { app: createApp({ db: openDatabase(":memory:"), mangadex }), calls };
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
  const { app, calls } = setup(async () => Response.json({}, { status: 429 }));
  assert.equal((await app.request("/api/manga")).status, 429);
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
