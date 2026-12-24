import { useCallback, useEffect, useState } from "react";

const TRAVEL = 24; // px in one direction before the bars react

// Reader bars: away while scrolling down, back when scrolling up or near the top
export function useBars() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let anchor = window.scrollY; // where the current direction started
    let height = document.documentElement.scrollHeight;
    let last = anchor;

    const onScroll = () => {
      const y = window.scrollY;
      const newHeight = document.documentElement.scrollHeight;
      if (newHeight !== height || document.activeElement?.type === "range") {
        // Not the reader scrolling: a page took its real height and moved the document,
        // or the page slider in the bottom bar is in use
        height = newHeight;
        anchor = last = y;
        return;
      }
      if (y > last !== last > anchor) anchor = last;
      last = y;
      if (y < 80) setVisible(true);
      else if (y - anchor > TRAVEL) setVisible(false);
      else if (anchor - y > TRAVEL) setVisible(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const show = useCallback(() => setVisible(true), []);
  const toggle = useCallback(() => setVisible((v) => !v), []);
  return { visible, show, toggle };
}
