import { useSyncExternalStore } from "react";
import { addToLibrary, getLibrary, removeFromLibrary } from "@/api/me";
import { createPersistedList } from "./persistedList";

const store = createPersistedList("favorites", (items) => [...new Set(items.map(String))]);

// The backend identifies a browser, not a person, so this browser's own list wins.
// The server copy is only taken over when there is no local list at all.
async function sync() {
  try {
    const saved = await getLibrary();
    if (!store.hasData()) {
      if (saved.length) store.update(() => saved);
      return;
    }
    const wanted = store.get();
    for (const id of wanted.filter((id) => !saved.includes(id))) await addToLibrary(id);
    for (const id of saved.filter((id) => !wanted.includes(id))) await removeFromLibrary(id);
  } catch {
    // backend unavailable: the next change or visit tries again
  }
}

let syncTimer;
function change(update) {
  store.update(update);
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, 500);
}

// Returns a function that puts a removed title back in its old place
function toggleFavorite(mangaId) {
  const id = String(mangaId);
  const index = store.get().indexOf(id);
  change((list) => (list.includes(id) ? list.filter((f) => f !== id) : [...list, id]));
  return () => change((list) => (index < 0 || list.includes(id) ? list : list.toSpliced(index, 0, id)));
}

export function isFavorite(currentList, mangaId) {
  return Array.isArray(currentList) && currentList.map(String).includes(String(mangaId));
}

export function useFavorites() {
  return { favorites: useSyncExternalStore(store.subscribe, store.get), toggleFavorite };
}

sync();
