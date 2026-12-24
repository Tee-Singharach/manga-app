const USER_AGENT = "manga-reader/1.0";
const TTL_MS = 60_000;
const MAX_ENTRIES = 300;
const MIN_GAP_MS = 220; // MangaDex allows about 5 requests a second

// MangaDex client with a short cache, shared in-flight requests and pacing.
export function createMangaDex({ fetch = globalThis.fetch, minGap = MIN_GAP_MS } = {}) {
  const cache = new Map();
  const inFlight = new Map();
  let nextSlot = 0;

  const request = (url) =>
    fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });

  async function load(path) {
    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    nextSlot = now + wait + minGap;
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));

    const res = await request(`https://api.mangadex.org${path}`);
    const result = { status: res.status, body: await res.text(), type: res.headers.get("content-type") };
    if (res.ok) {
      cache.set(path, { ...result, expires: Date.now() + TTL_MS });
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
    }
    return result;
  }

  return {
    async json(path) {
      const hit = cache.get(path);
      if (hit && hit.expires > Date.now()) return hit;
      cache.delete(path);
      if (!inFlight.has(path)) {
        inFlight.set(path, load(path).finally(() => inFlight.delete(path)));
      }
      return inFlight.get(path);
    },
    image: (path) => request(`https://uploads.mangadex.org${path}`),
  };
}
