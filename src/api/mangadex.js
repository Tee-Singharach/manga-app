import axios from "axios";

const API_BASE = "/api";
const ALL_RATINGS = ["safe", "suggestive", "erotica", "pornographic"];
const UPLOADS_BASE = "/api";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Titles with these tags sexualise minors and are never listed
const BLOCKED_TAGS = [
  "2d1f5d56-a1e5-4d0d-a961-2193588b08ec",
  "ddefd648-5140-4e5f-ba18-4eca4071d19b",
];

// Turn a MangaDex manga record into the shape the UI uses
function toManga(manga, coverSize) {
  const { attributes, relationships } = manga;
  const find = (type) => relationships.find((r) => r.type === type)?.attributes;
  const cover = find("cover_art");
  const author = find("author")?.name || null;
  const { title, description } = attributes;

  return {
    id: manga.id,
    title: title.en || title["ja-ro"] || title.ja || Object.values(title)[0] || "",
    description: description?.en || Object.values(description || {})[0] || "",
    coverUrl: cover
      ? `${UPLOADS_BASE}/covers/${manga.id}/${cover.fileName}.${coverSize}.jpg`
      : "/no-cover.svg",
    author,
    artist: find("artist")?.name || author,
    status: attributes.status,
    year: attributes.year,
    lastChapter: attributes.lastChapter,
    contentRating: attributes.contentRating,
    publicationDemographic: attributes.publicationDemographic,
    tags: attributes.tags.map((tag) => tag.attributes.name.en),
    createdAt: attributes.createdAt,
    updatedAt: attributes.updatedAt,
    raw: manga,
  };
}

// Get manga list with various filters
export async function getMangaList(options = {}) {
  const {
    limit = 20,
    offset = 0,
    order = { createdAt: "desc" },
    includes = ["cover_art", "author", "artist"],
    contentRating = ["safe", "suggestive", "erotica"],
    publicationDemographic = [],
    status = [],
    tags = [],
    originalLanguage,
    includedTags = [],
    excludedTags = [],
    ids = [],
  } = options;

  try {
    const res = await axios.get(`${API_BASE}/manga`, {
      params: {
        limit,
        offset,
        order,
        includes,
        contentRating,
        publicationDemographic,
        status,
        tags,
        originalLanguage,
        // Axios encodes arrays as includedTags[]=<id>
        ...(includedTags && includedTags.length ? { includedTags } : {}),
        excludedTags: [...BLOCKED_TAGS, ...excludedTags],
        ids,
      },
    });

    return res.data.data.map((manga) => toManga(manga, 512));
  } catch (error) {
    console.error("Error fetching manga list:", error);
    throw new Error("Failed to fetch manga list");
  }
}

// Titles for the home page and search suggestions
export function getGeneralManga(options) {
  return getMangaList({ contentRating: ["safe", "suggestive"], ...options });
}

// Get manga by ID with detailed information
export async function getMangaById(id) {
  try {
    const res = await axios.get(`${API_BASE}/manga/${id}`, {
      params: {
        includes: ["cover_art", "author", "artist", "tag"],
      },
    });
    
    return toManga(res.data.data, 512);
  } catch (error) {
    console.error(`Error fetching manga ${id}:`, error);
    throw new Error(`Failed to fetch manga details: ${error.message}`);
  }
}

// Get chapters by manga ID
export async function getChaptersByMangaId(id, options = {}) {
  const {
    limit = 100,
    offset = 0,
    order = { chapter: "asc" },
    translatedLanguage = ["en", "th"], // Include Thai by default
    groups = [],
    fetchAll = false, // New option to fetch all chapters
    signal,
  } = options;

  try {
    // If fetchAll is true, we'll implement pagination to get all chapters
    if (fetchAll) {
      let allChapters = [];
      let currentOffset = 0;
      let hasMore = true;
      const PAGE_LIMIT = 100; // MangaDex API max per page for chapters
      
      async function fetchPage(offset) {
        const baseParams = {
          manga: id,
          limit: PAGE_LIMIT,
          offset,
          order,
          groups,
          contentRating: ALL_RATINGS,
        };

        const params =
          translatedLanguage && translatedLanguage.length
            ? { ...baseParams, translatedLanguage }
            : baseParams;

        try {
          return await axios.get(`${API_BASE}/chapter`, {
            params,
            timeout: 10000,
            signal,
          });
        } catch (err) {
          if (axios.isCancel(err)) throw err;
          return await axios.get(`${API_BASE}/chapter`, {
            params,
            timeout: 15000,
            signal,
          });
        }
      }

      while (hasMore) {
        const res = await fetchPage(currentOffset);

        const chapters = res.data.data.map((chapter) => ({
          id: chapter.id,
          title: chapter.attributes.title || "",
          chapter: chapter.attributes.chapter,
          volume: chapter.attributes.volume,
          translatedLanguage: chapter.attributes.translatedLanguage,
          pages: chapter.attributes.pages,
          createdAt: chapter.attributes.createdAt,
          updatedAt: chapter.attributes.updatedAt,
          publishAt: chapter.attributes.publishAt,
          // Keep original data for reference
          raw: chapter,
        }));

        allChapters = [...allChapters, ...chapters];
        
        // Check if there are more chapters to fetch using API totals
        const total = res.data?.total ?? allChapters.length;
        const pageSize = res.data?.limit ?? PAGE_LIMIT;
        currentOffset += pageSize;
        hasMore = currentOffset < total && chapters.length > 0;
      }
      
      return allChapters;
    } else {
      // Original behavior for non-fetchAll requests
      async function fetchOnce() {
        const baseParams = { manga: id, limit, offset, order, groups, contentRating: ALL_RATINGS };

        const params =
          translatedLanguage && translatedLanguage.length
            ? { ...baseParams, translatedLanguage }
            : baseParams;

        try {
          return await axios.get(`${API_BASE}/chapter`, {
            params,
            timeout: 10000,
            signal,
          });
        } catch (err) {
          if (axios.isCancel(err)) throw err;
          return await axios.get(`${API_BASE}/chapter`, {
            params,
            timeout: 15000,
            signal,
          });
        }
      }
      const res = await fetchOnce();

      return res.data.data.map((chapter) => ({
        id: chapter.id,
        title: chapter.attributes.title || "",
        chapter: chapter.attributes.chapter,
        volume: chapter.attributes.volume,
        translatedLanguage: chapter.attributes.translatedLanguage,
        pages: chapter.attributes.pages,
        createdAt: chapter.attributes.createdAt,
        updatedAt: chapter.attributes.updatedAt,
        publishAt: chapter.attributes.publishAt,
        // Keep original data for reference
        raw: chapter,
      }));
    }
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      throw error;
    }
    console.error(`Error fetching chapters for manga ${id}:`, error);
    throw new Error(`Failed to fetch chapters: ${error.message}`);
  }
}

// Get a single chapter's metadata, including the manga it belongs to
export async function getChapterInfo(chapterId, options = {}) {
  const res = await axios.get(`${API_BASE}/chapter/${chapterId}`, {
    params: { includes: ["manga", "scanlation_group"] },
    timeout: 15000,
    signal: options.signal,
  });
  const { attributes, relationships } = res.data.data;
  const manga = relationships.find((r) => r.type === "manga");
  const titles = manga?.attributes?.title || {};
  return {
    mangaId: manga?.id || null,
    mangaTitle: titles.en || Object.values(titles)[0] || "",
    chapter: attributes.chapter,
    title: attributes.title || "",
    language: attributes.translatedLanguage,
    externalUrl: attributes.externalUrl,
    pages: attributes.pages,
    groups: relationships
      .filter((r) => r.type === "scanlation_group")
      .map((r) => ({ id: r.id, name: r.attributes?.name || "?" })),
  };
}

const toNumber = (value) => {
  const n = parseFloat(value);
  return Number.isNaN(n) ? null : n;
};

// Does this volume start counting again, given the chapter numbers seen before it?
// One stray label (a chapter filed under the wrong volume) must not count as a restart.
function restartsNumbering(numbers, seen) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const seenMin = Math.min(...seen);
  const seenMax = Math.max(...seen);
  const [first, second] = sorted;
  if (first <= Math.max(seenMin, 1) && first <= seenMax) {
    if (second === undefined ? first <= 1 : second <= Math.max(seenMax, first + 1)) return true;
  }
  // Early chapters may be missing, but a whole volume of repeated numbers is a new count
  return sorted.length >= 3 && sorted.every((n) => seen.has(n));
}

// Sort one language's chapters into reading order. Each gets a `part`, which goes up
// whenever numbering restarts, so part + chapter number identifies a chapter.
// Volumes that number on continuously share a part and are sorted by number alone,
// because groups often leave the volume out or disagree about it.
export function orderChapters(chapters) {
  const volumes = new Map(); // volume -> its distinct chapter numbers
  for (const c of chapters) {
    const volume = toNumber(c.volume);
    const number = toNumber(c.chapter);
    if (volume === null) continue;
    if (!volumes.has(volume)) volumes.set(volume, new Set());
    if (number !== null) volumes.get(volume).add(number);
  }

  const partOfVolume = new Map();
  let part = 0;
  let seen = new Set(); // numbers in the current part
  for (const [volume, numbers] of [...volumes].sort((a, b) => a[0] - b[0])) {
    if (numbers.size && seen.size && restartsNumbering(numbers, seen)) {
      part += 1;
      seen = new Set();
    }
    numbers.forEach((n) => seen.add(n));
    partOfVolume.set(volume, part);
  }

  // Where numbering restarts, a chapter without a volume is ambiguous. A labelled chapter
  // with the same number and title settles it. The rest are usually the newest ones, so they
  // continue the last part, or follow it as their own part if their numbers are already taken.
  const key = (c) => `${c.chapter}|${c.title.trim().toLowerCase()}`;
  const partOfTitle = new Map();
  if (part > 0) {
    for (const c of chapters) {
      const volume = toNumber(c.volume);
      if (volume !== null && c.title.trim()) partOfTitle.set(key(c), partOfVolume.get(volume));
    }
  }
  const unplaced = (c) => toNumber(c.volume) === null && !partOfTitle.has(key(c));
  const overlapsLast = part > 0 && chapters.some((c) => unplaced(c) && seen.has(toNumber(c.chapter)));
  const unplacedPart = overlapsLast ? part + 1 : part;

  return chapters
    .map((c) => ({
      ...c,
      part: unplaced(c) ? unplacedPart : partOfVolume.get(toNumber(c.volume)) ?? partOfTitle.get(key(c)),
    }))
    .sort((a, b) => {
      if (a.part !== b.part) return a.part - b.part;
      const na = toNumber(a.chapter) ?? Infinity;
      const nb = toNumber(b.chapter) ?? Infinity;
      if (na !== nb) return na - nb;
      return String(a.chapter).localeCompare(String(b.chapter));
    });
}

// Closest chapter before (step -1) or after (step 1) the given one in an ordered list,
// skipping other groups' releases of the same chapter
export function findNeighborChapter(ordered, id, step) {
  const index = ordered.findIndex((c) => c.id === id);
  if (index < 0) return null;
  const current = ordered[index];
  for (let i = index + step; i >= 0 && i < ordered.length; i += step) {
    const other = ordered[i];
    if (!current.chapter || other.part !== current.part || other.chapter !== current.chapter) return other;
  }
  return null;
}

// Get manga by a list of IDs, keeping the order of the list. Batches that fail are
// left out; it only throws when every batch failed.
export async function getMangaByIds(ids) {
  const valid = ids.filter((id) => UUID.test(id)); // one malformed id fails its whole batch
  const byId = new Map();
  let lastError = null;
  let loaded = 0;
  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100);
    try {
      const list = await getMangaList({ ids: chunk, limit: 100, contentRating: ALL_RATINGS });
      list.forEach((m) => byId.set(m.id, m));
      loaded += 1;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError && loaded === 0) throw lastError;
  return valid.map((id) => byId.get(id)).filter(Boolean);
}

// Get chapter pages for reading
export async function getChapterPages(chapterId, options = {}) {
  const { signal } = options;
  try {
    // Get the at-home server URL for this chapter
    async function fetchServer() {
      try {
        return await axios.get(`${API_BASE}/at-home/server/${chapterId}`, { timeout: 10000, signal });
      } catch (err) {
          if (axios.isCancel(err)) throw err;
        return await axios.get(`${API_BASE}/at-home/server/${chapterId}`, { timeout: 15000, signal });
      }
    }
    const res = await fetchServer();
    
    const { baseUrl, chapter } = res.data;
    const { hash, data, dataSaver } = chapter;
    
    const buildUrl = (kind, filename) => `/api/${kind}/${hash}/${filename}`;

    const pagesFull = (data || []).map((f) => buildUrl('data', f));
    const pagesSaver = (dataSaver || []).map((f) => buildUrl('data-saver', f));

    return {
      baseUrl,
      hash,
      pages: pagesFull,
      pagesDataSaver: pagesSaver,
      quality: {
        full: pagesFull,
        dataSaver: pagesSaver,
      },
    };
  } catch (error) {
    if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') {
      throw error;
    }
    console.error(`Error fetching pages for chapter ${chapterId}:`, error);
    throw new Error(`Failed to fetch chapter pages: ${error.message}`);
  }
}

// Search manga by title or tags
export async function searchManga(query, options = {}) {
  const {
    limit = 20,
    offset = 0,
    order = { relevance: "desc" },
    includes = ["cover_art", "author", "artist"],
    contentRating = ["safe", "suggestive", "erotica"],
    tags = [],
  } = options;

  try {
    const res = await axios.get(`${API_BASE}/manga`, {
      params: {
        title: query,
        limit,
        offset,
        order,
        includes,
        contentRating,
        tags,
        excludedTags: BLOCKED_TAGS,
      },
    });

    return res.data.data.map((manga) => toManga(manga, 256));
  } catch (error) {
    console.error(`Error searching manga with query "${query}":`, error);
    throw new Error(`Failed to search manga: ${error.message}`);
  }
}

// (cleaned) Removed unused helpers: getPopularManga, getRecentlyUpdatedManga, getCompletedManga.
