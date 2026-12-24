import { useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  ScrollArea,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
  cn,
} from "@/packages/ui";
import { ErrorNotice, LoadingRegion } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import { chapterName } from "@/utils/format";

const FILTER_FROM = 20; // shorter lists are quicker to scan than to search

function ChapterList({ chapters, currentId, onSelect }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("");
  const listRef = useRef(null);

  // Chapter numbers repeat when numbering restarts, so name the volume too
  const hasParts = chapters[chapters.length - 1].part > 0;
  const term = filter.trim().toLowerCase();
  const shown = term
    ? chapters.filter((c) => c.chapter?.startsWith(term) || c.title.toLowerCase().includes(term))
    : chapters;

  const onKeyDown = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = [...listRef.current.querySelectorAll("button")];
    const index = rows.indexOf(document.activeElement);
    const next = rows[e.key === "ArrowDown" ? index + 1 : index - 1];
    e.preventDefault();
    next?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      {chapters.length >= FILTER_FROM && (
        <div className="px-4 pb-3">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t("findChapter")}
            aria-label={t("findChapter")}
            className="h-11 w-full rounded-md border border-input bg-transparent px-3 text-base placeholder:text-muted-foreground sm:text-[15px]"
          />
        </div>
      )}
      <ScrollArea className="min-h-0 flex-1 border-t">
        <ul ref={listRef} className="p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {shown.map((c) => {
            const isCurrent = c.id === currentId;
            const number = chapterName(t, c.chapter);
            const external = c.raw.attributes.externalUrl && !c.pages;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  aria-current={isCurrent || undefined}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors focus-visible:-outline-offset-2",
                    isCurrent ? "bg-accent" : "hover:bg-muted"
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">
                      {hasParts && c.volume ? `${t("volumeN", { n: c.volume })} ${number}` : number}
                    </span>
                    {c.title && <span className="block truncate text-[13px] text-muted-foreground">{c.title}</span>}
                  </span>
                  {isCurrent && (
                    <span className="flex flex-none items-center gap-2 text-[13px] text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-brand" />
                      {t("current")}
                    </span>
                  )}
                  {external && (
                    <ExternalLink role="img" aria-label={t("readAtPublisher")} className="size-4 flex-none text-muted-foreground" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && <p className="px-4 py-10 text-center text-[15px] text-muted-foreground">{t("noResults")}</p>}
      </ScrollArea>
    </div>
  );
}

export default function ChapterSheet({ open, onOpenChange, title, chapters, currentId, loading, failed, onRetry, onSelect }) {
  const { t } = useLanguage();
  const contentRef = useRef(null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        ref={contentRef}
        className="dark w-[min(88vw,24rem)] gap-0 text-foreground sm:max-w-none"
        onOpenAutoFocus={(e) => {
          const row = contentRef.current.querySelector("[aria-current]");
          if (!row) return;
          e.preventDefault();
          row.scrollIntoView({ block: "center" });
          row.focus({ preventScroll: true });
        }}
      >
        <SheetHeader className="gap-0 pr-14">
          <SheetTitle className="text-lg leading-normal">
            {t("chapters")}
            {chapters.length > 0 && (
              <span className="ml-2 text-[15px] font-normal text-muted-foreground tabular-nums">{chapters.length}</span>
            )}
          </SheetTitle>
          <SheetDescription className="truncate text-[13px]">{title}</SheetDescription>
        </SheetHeader>

        {loading ? (
          <LoadingRegion className="border-t p-5">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="mb-6 h-5" style={{ width: `${70 - (i % 3) * 14}%` }} />
            ))}
          </LoadingRegion>
        ) : failed ? (
          <div className="px-4">
            <ErrorNotice onRetry={onRetry} />
          </div>
        ) : chapters.length === 0 ? (
          <p className="border-t px-4 py-10 text-center text-[15px] text-muted-foreground">{t("noChapters")}</p>
        ) : (
          <ChapterList chapters={chapters} currentId={currentId} onSelect={onSelect} />
        )}
      </SheetContent>
    </Sheet>
  );
}
