import { useSyncExternalStore } from "react";
import { createPersistedList } from "./persistedList";

const MAX_ITEMS = 5;

const store = createPersistedList("searchHistory", (items) => items.filter((q) => typeof q === "string" && q));

export function recordSearch(query) {
  store.update((list) => [query, ...list.filter((q) => q !== query)].slice(0, MAX_ITEMS));
}

export function clearSearchHistory() {
  store.update(() => []);
}

export function useSearchHistory() {
  return useSyncExternalStore(store.subscribe, store.get);
}
