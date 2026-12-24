import { useSyncExternalStore } from "react";
import { getHistory, saveHistory } from "@/api/me";
import { createPersistedList } from "./persistedList";

const MAX_ITEMS = 100;

// Latest chapter opened per manga, newest first:
// { mangaId, chapterId, chapter, language, readAt }
const store = createPersistedList("history", (items) => items.filter((i) => i?.mangaId && i?.chapterId));

export function recordRead({ mangaId, chapterId, chapter = null, language = null }) {
  if (!mangaId || !chapterId) return;
  const item = { mangaId, chapterId, chapter, language, readAt: Date.now() };
  store.update((list) => [item, ...list.filter((i) => i.mangaId !== mangaId)].slice(0, MAX_ITEMS));
  saveHistory(item).catch(() => {});
}

export function useHistory() {
  return useSyncExternalStore(store.subscribe, store.get);
}

getHistory()
  .then((items) => {
    if (!store.hasData() && items.length) store.update(() => items);
  })
  .catch(() => {});
