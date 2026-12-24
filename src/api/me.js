import axios from "axios";

// The library and history stored on our own backend. Requests run one at a time:
// the first write creates the visitor cookie, and parallel ones would each get their own.
let queue = Promise.resolve();
let available = true;

function send(method, path, data) {
  const run = async () => {
    if (!available) throw new Error("No backend");
    try {
      return (await axios({ method, url: `/api/me${path}`, data, timeout: 10_000 })).data;
    } catch (error) {
      // Deployments without the database answer 404: keep to localStorage there
      if (error.response?.status === 404) available = false;
      throw error;
    }
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}

function listOf(data, key) {
  if (!Array.isArray(data?.[key])) throw new Error("Unexpected response");
  return data[key];
}

export const getLibrary = async () => listOf(await send("get", "/library"), "ids");
export const addToLibrary = (id) => send("put", `/library/${id}`);
export const removeFromLibrary = (id) => send("delete", `/library/${id}`);

export const getHistory = async () => listOf(await send("get", "/history"), "items");
export const saveHistory = ({ mangaId, chapterId, chapter, language }) =>
  send("put", `/history/${mangaId}`, { chapterId, chapter, language });
