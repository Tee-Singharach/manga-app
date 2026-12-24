import { orderChapters } from "@/api/mangadex";

export const languageOf = (chapter) => (chapter.translatedLanguage || "").toLowerCase();

export const isExternal = (chapter) => !!chapter.raw?.attributes?.externalUrl;

// One entry per chapter in reading order, holding every release of it. The release to open
// first is the one last read, else one in the reader's best language (the one being read, if
// any) and, within that, readable here and newest.
export function groupChapters(chapters, preferredLanguages, lastRead) {
  const languages = lastRead?.language ? [lastRead.language.toLowerCase(), ...preferredLanguages] : preferredLanguages;
  const byLanguage = new Map();
  for (const chapter of chapters) {
    const lang = languageOf(chapter);
    if (!byLanguage.has(lang)) byLanguage.set(lang, []);
    byLanguage.get(lang).push(chapter);
  }

  const groups = new Map();
  for (const list of byLanguage.values()) {
    for (const chapter of orderChapters(list)) {
      // Chapters without a number can't be told to be the same one
      const key = chapter.chapter ? `${chapter.part}-${chapter.chapter}` : chapter.id;
      if (!groups.has(key)) groups.set(key, { key, part: chapter.part, chapter: chapter.chapter, releases: [] });
      groups.get(key).releases.push(chapter);
    }
  }

  const rank = (chapter) => {
    if (chapter.id === lastRead?.chapterId) return -1;
    const index = languages.indexOf(languageOf(chapter));
    return index < 0 ? languages.length : index;
  };
  const time = (chapter) => new Date(chapter.publishAt || 0).getTime();

  const result = [...groups.values()];
  for (const group of result) {
    const number = parseFloat(group.chapter);
    group.number = Number.isNaN(number) ? Infinity : number;
    group.releases.sort((a, b) => rank(a) - rank(b) || isExternal(a) - isExternal(b) || time(b) - time(a));
  }
  return result.sort((a, b) => {
    if (a.part !== b.part) return a.part - b.part;
    if (a.number !== b.number) return a.number - b.number;
    return time(a.releases[0]) - time(b.releases[0]);
  });
}

// Only the latest chapter opened is stored, so everything before it counts as read.
// Returns its index (-1 when it is not in this list) and how many entries come before it.
export function findProgress(groups, lastRead) {
  if (!lastRead) return { index: -1, readCount: 0 };
  const hasParts = groups.some((g) => g.part > 0);
  let index = groups.findIndex((g) => g.releases.some((c) => c.id === lastRead.chapterId));
  if (index < 0 && lastRead.chapter && !hasParts) {
    index = groups.findIndex((g) => g.chapter === String(lastRead.chapter));
  }
  if (index >= 0) return { index, readCount: groups[index].number === Infinity ? 0 : index };

  const number = parseFloat(lastRead.chapter);
  if (hasParts || Number.isNaN(number)) return { index: -1, readCount: 0 };
  return { index: -1, readCount: groups.filter((g) => g.number < number).length };
}

export function languageName(code, language) {
  try {
    return new Intl.DisplayNames([language], { type: "language" }).of(code) || code;
  } catch {
    return code;
  }
}

// MangaDex descriptions are Markdown, often followed by a rule and a list of links
export function plainDescription(text) {
  return text
    .split(/\r?\n\s*(?:-{3,}|\*{3,}|_{3,})\s*(?:\r?\n|$)/)[0]
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
