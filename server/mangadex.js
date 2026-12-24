const USER_AGENT = "manga-reader/1.0";
const TTL_MS = 60_000;
const MAX_ENTRIES = 100; // 100 manga in one response are about 0.7 MB
const MIN_GAP_MS = 220; // MangaDex allows about 5 requests a second
const MAX_WAIT_MS = 10_000; // the site gives up on most requests after this
const TIMEOUT_MS = 15_000;

const busy = (seconds) => ({
  status: 503,
  body: '{"error":"busy"}',
  type: "application/json",
  retryAfter: Math.ceil(seconds),
});

// Seconds to stay away after a 429. X-RateLimit-Retry-After is a Unix timestamp.
function backOff(headers) {
  const until = Number(headers.get("x-ratelimit-retry-after"));
  const seconds = Number(headers.get("retry-after")) || until - Date.now() / 1000 || 1;
  return Math.min(300, Math.max(1, Math.ceil(seconds)));
}

// MangaDex client with a short cache, shared in-flight requests and pacing.
export function createMangaDex({
  fetch = globalThis.fetch, minGap = MIN_GAP_MS, maxWait = MAX_WAIT_MS, timeout = TIMEOUT_MS,
} = {}) {
  const cache = new Map();
  const inFlight = new Map();
  const resumeAt = { api: 0, atHome: 0 }; // at-home/server has its own, lower limit
  let nextSlot = 0;

  const headers = { "User-Agent": USER_AGENT };

  async function load(path) {
    const limit = path.startsWith("/at-home/") ? "atHome" : "api";
    const paused = () => resumeAt[limit] - Date.now();
    if (paused() > 0) return busy(paused() / 1000);

    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    if (wait > maxWait) return busy(wait / 1000);
    nextSlot = now + wait + minGap;
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    if (paused() > 0) return busy(paused() / 1000); // a 429 came in while waiting

    const res = await fetch(`https://api.mangadex.org${path}`, { headers, signal: AbortSignal.timeout(timeout) });
    const result = {
      status: res.status,
      body: new Uint8Array(await res.arrayBuffer()),
      type: res.headers.get("content-type"),
    };
    if (res.status === 429) {
      result.retryAfter = backOff(res.headers);
      resumeAt[limit] = Date.now() + result.retryAfter * 1000;
    }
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
    // The timeout ends when the response starts, so slow connections can finish the
    // download. `signal` stops the request when the visitor leaves before that.
    async image(path, signal) {
      const abort = new AbortController();
      const leave = () => abort.abort(signal.reason);
      const timer = setTimeout(() => abort.abort(new Error("image timed out")), timeout);
      signal.addEventListener("abort", leave);
      try {
        return await fetch(`https://uploads.mangadex.org${path}`, {
          headers,
          signal: abort.signal,
        });
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", leave); // from here the server cancels the body itself
      }
    },
  };
}
