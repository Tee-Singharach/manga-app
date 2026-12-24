// A list held in memory. localStorage only persists it and carries it between tabs,
// so it keeps working for the session when storage is blocked or full.
export function createPersistedList(key, parseItems) {
  const listeners = new Set();
  let list = [];
  let lastRaw = null; // storage text that `list` already reflects
  let hasData = false; // something was stored or changed here, even an empty list

  // Take over what another tab wrote
  function read() {
    let raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return;
    }
    if (raw === lastRaw) return;
    lastRaw = raw;
    hasData = raw !== null;
    let next = [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) next = parseItems(parsed);
    } catch {
      // corrupt value: treat as empty
    }
    // Keep the same array when nothing changed, so effects don't rerun
    if (JSON.stringify(next) !== JSON.stringify(list)) list = next;
  }

  const notify = () => listeners.forEach((listener) => listener());

  function onStorage(event) {
    // key is null when the whole storage was cleared
    if (event.key !== key && event.key !== null) return;
    read();
    notify();
  }

  read();

  return {
    get: () => list,
    hasData: () => hasData,
    update(change) {
      read();
      list = change(list);
      hasData = true;
      try {
        const raw = JSON.stringify(list);
        window.localStorage.setItem(key, raw);
        lastRaw = raw;
      } catch {
        // storage unavailable
      }
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
        read(); // catch up on writes missed while nothing was listening
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
  };
}
