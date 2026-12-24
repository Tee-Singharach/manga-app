import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowDownWideNarrow, ArrowRight, ArrowUpNarrowWide, ChevronDown } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
  cn,
} from "@/packages/ui";
import { ErrorNotice, IconButton, LoadingRegion } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import ChapterRow from "./ChapterRow";
import { findProgress, groupChapters, languageName, languageOf } from "./chapters";

const FIRST = 30;
const STEP = 60;
const LIST = "grid xl:grid-cols-2 xl:gap-x-14";

function LanguageFilter({ languages, value, onChange }) {
  const { language, t } = useLanguage();
  const options = [{ code: "all", name: t("all") }, ...languages.map((code) => ({ code, name: languageName(code, language) }))];

  if (languages.length <= 3) {
    return (
      <ToggleGroup type="single" variant="outline" value={value} onValueChange={(v) => v && onChange(v)} aria-label={t("language")}>
        {options.map(({ code, name }) => (
          <ToggleGroupItem key={code} value={code}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    );
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" className="font-medium">
          {t("language")}: {options.find((o) => o.code === value).name}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 min-w-48">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map(({ code, name }) => (
            <DropdownMenuRadioItem key={code} value={code} className="min-h-10">
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function JumpForm({ onJump }) {
  const { t } = useLanguage();
  const [value, setValue] = useState("");
  const number = parseFloat(value.replace(",", "."));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isNaN(number)) onJump(number);
      }}
      className="flex h-10 min-w-36 flex-1 items-center rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring sm:w-44 sm:flex-none"
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="decimal"
        enterKeyHint="go"
        autoComplete="off"
        placeholder={t("jumpToChapter")}
        aria-label={t("jumpToChapter")}
        className="h-full min-w-0 flex-1 bg-transparent pl-3 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
      />
      <IconButton type="submit" label={t("jumpToChapter")} disabled={Number.isNaN(number)}>
        <ArrowRight className="size-5" />
      </IconButton>
    </form>
  );
}

function ChapterSkeleton() {
  return (
    <LoadingRegion>
      <div className={LIST}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex h-[69px] items-center gap-3 border-b sm:gap-4">
            <Skeleton className="mr-3 h-5 w-8 sm:mr-6" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
            <Skeleton className="hidden h-3 w-16 sm:block" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

// Give it a key per title: filter, order and position belong to one list
export default function ChapterSection({
  chapters,
  isLoading,
  isError,
  onRetry,
  mangaId,
  mangaTitle,
  lastRead,
  preferredLanguages,
}) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("all");
  const [newestFirst, setNewestFirst] = useState(true);
  const [range, setRange] = useState({ start: 0, end: FIRST });
  const [target, setTarget] = useState(null);

  const languages = useMemo(() => [...new Set(chapters.map(languageOf))].filter(Boolean).sort(), [chapters]);
  const activeFilter = languages.includes(filter) ? filter : "all";
  const groups = useMemo(
    () =>
      groupChapters(
        activeFilter === "all" ? chapters : chapters.filter((c) => languageOf(c) === activeFilter),
        preferredLanguages,
        lastRead
      ),
    [chapters, activeFilter, preferredLanguages, lastRead]
  );
  const progress = useMemo(() => findProgress(groups, lastRead), [groups, lastRead]);

  const total = groups.length;
  const toIndex = (position) => (newestFirst ? total - 1 - position : position);
  const end = Math.min(range.end, total);
  const hasFilters = languages.length > 1 || total > FIRST;
  const showVolume = total > 0 && groups[total - 1].part > 0;

  useEffect(() => {
    if (!target) return;
    const row = document.getElementById(`chapter-${target.key}`);
    if (!row) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [target]);

  const restart = () => {
    setRange({ start: 0, end: FIRST });
    setTarget(null);
  };

  const jump = (number) => {
    let best = 0;
    groups.forEach((g, i) => {
      if (Math.abs(g.number - number) < Math.abs(groups[best].number - number)) best = i;
    });
    const position = toIndex(best);
    if (position < range.start || position >= end) {
      const start = Math.max(position - 10, 0);
      setRange({ start, end: start + STEP });
    }
    setTarget({ key: groups[best].key });
  };

  const showEarlier = () => {
    // Keep the rows on screen where they are while others are added above them
    const row = document.getElementById(`chapter-${groups[toIndex(range.start)].key}`);
    const before = row.getBoundingClientRect().top;
    flushSync(() => setRange((r) => ({ ...r, start: Math.max(r.start - STEP, 0) })));
    window.scrollBy({ top: row.getBoundingClientRect().top - before, behavior: "instant" });
  };

  const visible = [];
  for (let position = range.start; position < end; position++) visible.push(toIndex(position));
  const alignMenus = visible.some((index) => groups[index].releases.length > 1);

  return (
    <section aria-labelledby="chapters-heading">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h2 id="chapters-heading" className="page-title">
            {t("chapters")}
          </h2>
          {total > 0 && (
            <p className="mt-0.5 text-sm text-muted-foreground">{t("chapterCount", { n: total.toLocaleString() })}</p>
          )}
          {isLoading && <Skeleton className="mt-1.5 h-4 w-20" />}
        </div>
        {total > 1 && (
          <div className={cn("flex flex-wrap gap-2.5", hasFilters && "w-full sm:w-auto")}>
            {languages.length > 1 && (
              <LanguageFilter
                languages={languages}
                value={activeFilter}
                onChange={(value) => {
                  setFilter(value);
                  restart();
                }}
              />
            )}
            <Button
              type="button"
              variant="outline"
              className="font-medium"
              onClick={() => {
                setNewestFirst((v) => !v);
                restart();
              }}
            >
              {newestFirst ? <ArrowDownWideNarrow /> : <ArrowUpNarrowWide />}
              {t(newestFirst ? "newestFirst" : "oldestFirst")}
            </Button>
            {total > FIRST && <JumpForm onJump={jump} />}
          </div>
        )}
      </div>

      <div className="mt-5 border-t lg:mt-6">
        {isLoading ? (
          <ChapterSkeleton />
        ) : isError ? (
          <ErrorNotice onRetry={onRetry} className="mt-6" />
        ) : total === 0 ? (
          <p className="pt-5 text-[15px] text-muted-foreground">{t("noChaptersNote")}</p>
        ) : (
          <>
            {range.start > 0 && (
              <div className="border-b py-4 text-center">
                <Button type="button" variant="outline" onClick={showEarlier}>
                  {t("showEarlierRows")}
                </Button>
              </div>
            )}
            <ol key={`${activeFilter}-${newestFirst}`} className={`${LIST} animate-fade-up`}>
              {visible.map((index) => (
                <ChapterRow
                  key={groups[index].key}
                  group={groups[index]}
                  mangaId={mangaId}
                  mangaTitle={mangaTitle}
                  isRead={index < progress.readCount}
                  isLastRead={index === progress.index}
                  isTarget={groups[index].key === target?.key}
                  showVolume={showVolume}
                  alignMenus={alignMenus}
                />
              ))}
            </ol>
            {end < total && (
              <div className="mt-6 flex flex-col items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-56"
                  onClick={() => setRange((r) => ({ ...r, end: r.end + STEP }))}
                >
                  {t("loadMore")}
                </Button>
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  {(end - range.start).toLocaleString()} / {total.toLocaleString()}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
