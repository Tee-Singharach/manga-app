import { useLanguage } from "@/contexts/LanguageContext";

// Page counter with a thin progress line. The line is also a slider for jumping to a page:
// a native range input lies over it, unseen, so touch, mouse and keyboard all work.
export default function PageSlider({ page, total, onChange }) {
  const { t } = useLanguage();
  const progress = total > 1 ? (page - 1) / (total - 1) : 1;

  // translate="no": a browser translating the page would freeze the counter
  return (
    <div className="flex min-w-0 max-w-2xl flex-1 items-center gap-3 sm:gap-4">
      <div className="relative h-10 min-w-0 flex-1">
        <input
          type="range"
          min={1}
          max={total}
          value={page}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerUp={(e) => e.currentTarget.blur()}
          aria-label={t("pageN", { n: "" }).trim()}
          aria-valuetext={`${page} / ${total}`}
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-input">
          <div
            className="h-full origin-left bg-brand transition-transform duration-200 ease-out"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        {/* As wide as the line, so moving it by its own width puts the dot at the page */}
        <div
          className="pointer-events-none absolute inset-0 transition-transform duration-200 ease-out peer-focus-visible:[&>span]:outline-2"
          style={{ transform: `translateX(${progress * 100}%)` }}
        >
          <span className="absolute top-1/2 left-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand outline-offset-2 outline-ring" />
        </div>
      </div>
      <span translate="no" className="flex-none text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
        <span className="text-foreground">{page}</span> / {total}
      </span>
    </div>
  );
}
