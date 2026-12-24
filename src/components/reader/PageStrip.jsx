import { useCallback, useEffect, useRef, useState } from "react";
import { ImageOff, RotateCw } from "lucide-react";
import { Button, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

const AHEAD = 3; // pages requested before the reader reaches them
const TYPICAL_PAGE = { width: 900, height: 1290 };

// Calls onReach(number) when the element crosses the middle of the screen
function useReached(ref, number, onReach) {
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onReach(number), {
      rootMargin: "-50% 0px -50% 0px",
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, number, onReach]);
}

// One page. It keeps its place on screen from the start: `guess` is the size of another page
// of the chapter, used until this one has loaded and shows its own.
function Page({ src, number, near, guess, original, onSize, onReach }) {
  const { t } = useLanguage();
  const ref = useRef(null);
  const [wanted, setWanted] = useState(near);
  const [size, setSize] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (near && !wanted) setWanted(true); // stays requested once the reader has moved on

  useReached(ref, number, onReach);

  const { width, height } = size || guess;

  return (
    <div
      ref={ref}
      data-page={number}
      className="relative mx-auto max-w-full"
      style={{ width: original ? width : "100%", aspectRatio: `${width} / ${height}` }}
    >
      {!size && !failed && (
        <div className="absolute inset-0 flex justify-center bg-card pt-[40vh] text-[13px] text-muted-foreground tabular-nums">
          {number}
        </div>
      )}
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card px-4 text-center">
          <ImageOff className="size-6 text-muted-foreground" />
          <p className="text-[15px]">{t("pageFailed", { n: number })}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw />
            {t("retry")}
          </Button>
        </div>
      ) : (
        wanted && (
          <img
            key={attempt}
            src={src}
            alt={t("pageN", { n: number })}
            decoding="async"
            fetchPriority={number === 1 ? "high" : "auto"}
            draggable={false}
            onLoad={({ target }) => {
              const loaded = { width: target.naturalWidth, height: target.naturalHeight };
              setSize(loaded);
              onSize(loaded);
            }}
            onError={() => setFailed(true)}
            className={cn("relative block size-full transition-opacity duration-300 select-none", !size && "opacity-0")}
          />
        )
      )}
    </div>
  );
}

// Mounted anew for every chapter (key={id}). `children` follow the last page and count as it,
// so jumping straight to the end still loads the last pages.
export default function PageStrip({ pages, current, original, onReach, children }) {
  const endRef = useRef(null);
  useReached(endRef, pages.length, onReach);
  const [guess, setGuess] = useState(null);
  const onSize = useCallback((size) => setGuess((known) => known || size), []);
  const isLongStrip = !!guess && guess.height > guess.width * 2.2;

  return (
    <>
      <div className={cn("mx-auto flex flex-col", !original && "max-w-4xl", !isLongStrip && "gap-1 sm:gap-2")}>
        {pages.map((src, i) => (
          <Page
            key={src}
            src={src}
            number={i + 1}
            near={i + 1 >= current - 1 && i + 1 <= current + AHEAD}
            guess={guess || TYPICAL_PAGE}
            original={original}
            onSize={onSize}
            onReach={onReach}
          />
        ))}
      </div>
      <div ref={endRef}>{children}</div>
    </>
  );
}
