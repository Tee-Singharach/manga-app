import { useSyncExternalStore } from "react";

const subscribe = (onChange) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

export function useScrolled(offset = 8) {
  return useSyncExternalStore(subscribe, () => window.scrollY > offset);
}
