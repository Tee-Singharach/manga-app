import { useCallback, useState } from "react";
import { cn } from "@/packages/ui";

const FALLBACK = "/no-cover.svg";

// Cover image that fades in when it is ready and falls back to a placeholder. Fills its parent,
// which should use the cover-ratio class. Covers far from that ratio are shown whole over a blurred copy.
// Pass key={src} where the same element can show different covers.
export default function Cover({ src, alt = "", className, ...props }) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [oddShape, setOddShape] = useState(false);

  const handleReady = (img) => {
    const ratio = img.naturalHeight / img.naturalWidth;
    setOddShape(ratio < 1.25 || ratio > 1.65);
    setReady(true);
  };

  // Cached images can finish before React attaches onLoad
  const ref = useCallback((img) => {
    if (img?.complete) handleReady(img);
  }, []);

  const shownSrc = failed || !src ? FALLBACK : src;

  return (
    <span className="relative block size-full overflow-hidden rounded-[inherit] after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/10 after:ring-inset dark:after:ring-white/10">
      {oddShape && <img src={shownSrc} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-125 object-cover blur-lg" />}
      <img
        ref={ref}
        src={shownSrc}
        alt={alt}
        onLoad={(e) => handleReady(e.currentTarget)}
        onError={() => {
          setFailed(true);
          setReady(true);
        }}
        className={cn(
          "relative size-full transition-opacity duration-300",
          oddShape ? "object-contain" : "object-cover",
          !ready && "opacity-0",
          className
        )}
        {...props}
      />
    </span>
  );
}
