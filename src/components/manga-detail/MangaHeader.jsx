import { Fragment, useEffect, useRef, useState } from "react";
import { BookOpen, LoaderCircle, RotateCw } from "lucide-react";
import { Button, Skeleton, cn } from "@/packages/ui";
import { Backdrop, Cover, FavoriteButton, LoadingRegion } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import { isFavorite, useFavorites } from "@/utils/favorites";
import { plainDescription } from "./chapters";

// The navbar lies over the top of this band
const BAND = "dark relative isolate overflow-hidden bg-background text-foreground";
// Phones start the text over the faded lower part of the cover
const INNER = "gutter pt-[min(78vw,42svh)] pb-14 sm:pt-20 lg:pt-28 lg:pb-25";
// Phones: one column. sm: cover beside the title, the rest below. From md: cover beside everything.
const LAYOUT =
  "grid grid-cols-[minmax(0,1fr)] gap-y-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-6 " +
  "md:grid-cols-[14rem_minmax(0,1fr)] md:grid-rows-[auto_auto_1fr] md:gap-x-8 md:gap-y-6 " +
  "lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-12 2xl:grid-cols-[20rem_minmax(0,1fr)] 2xl:gap-x-14";
const ENTER = "animate-fade-up [animation-duration:350ms]";

// On phones the cover is the header's artwork: full width from the very top, fading into the band.
// The scrims keep the navbar and the title at 4.5:1 or better over a white cover.
function CoverFrame({ children, className }) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 top-0 -z-10 h-[min(110vw,60svh)] overflow-hidden",
        "sm:static sm:z-auto sm:h-auto sm:cover-ratio sm:self-start sm:rounded-md md:row-span-3",
        className
      )}
    >
      {/* Slightly shorter than the scrim, so rounding never shows a line at its end */}
      <div className="h-[calc(100%-2px)] sm:h-full max-sm:[&>span]:after:hidden">{children}</div>
      <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/70 via-black/55 to-transparent sm:hidden" />
      <div className="absolute inset-0 bg-linear-to-t from-background from-8% via-background/75 via-32% to-transparent to-65% sm:hidden" />
    </div>
  );
}

function Description({ text }) {
  const { t } = useLanguage();
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (expanded) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className="max-w-[60ch]">
      <p
        ref={ref}
        id="manga-description"
        className={cn(
          "text-[15px] leading-[1.75] break-words whitespace-pre-line text-foreground/90 lg:text-base lg:leading-[1.75]",
          !expanded && "line-clamp-4 lg:line-clamp-5"
        )}
      >
        {/* Blank lines would use up the short version */}
        {expanded ? text : text.replace(/\n\s*\n/g, "\n")}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="manga-description"
          className="-mb-2 flex min-h-10 items-center rounded text-sm font-semibold underline-offset-4 hover:underline"
        >
          {t(expanded ? "readLess" : "readMore")}
        </button>
      )}
    </div>
  );
}

// Wraps between items only (Thai can break anywhere), and never starts a line with a dot
function DotList({ items }) {
  return items.map((item, i) => (
    <Fragment key={i}>
      <span className="inline-block">
        {item}
        {i < items.length - 1 && " ·"}
      </span>{" "}
    </Fragment>
  ));
}

function titleClass(title) {
  const long = title.length > 45;
  return cn(
    "font-bold text-balance break-words",
    long ? "text-2xl lg:text-[34px]" : "text-[28px] sm:text-3xl lg:text-[44px]",
    /[\u0E00-\u0E7F]/.test(title)
      ? "leading-[1.4] sm:leading-[1.4] lg:leading-[1.4]"
      : "leading-[1.25] sm:leading-[1.2] lg:leading-[1.15]"
  );
}

export default function MangaHeader({ manga, lastRead, starting, hideReading, onContinue, onStart }) {
  const { getTitle, getDescription, t } = useLanguage();
  const { favorites } = useFavorites();
  const title = getTitle(manga);
  // With nothing to read, saving the title is what is left to do
  const saveIsMain = hideReading && !lastRead && !isFavorite(favorites, manga.id);
  const demographic = manga.publicationDemographic;
  const facts = [
    manga.author || t("unknown"),
    manga.year,
    manga.status && t(`status.${manga.status}`),
    demographic && demographic[0].toUpperCase() + demographic.slice(1),
    manga.contentRating && t(`rating.${manga.contentRating}`),
  ].filter(Boolean);

  return (
    <section className={BAND}>
      <div className="hidden sm:block">
        <Backdrop covers={[manga.coverUrl]} fade />
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--page),var(--background)_3rem)] sm:hidden" />

      <div className={cn(INNER, LAYOUT)}>
        <CoverFrame className="sm:animate-fade-up sm:bg-skeleton sm:[animation-duration:350ms]">
          <Cover key={manga.coverUrl} src={manga.coverUrl} alt={title} fetchPriority="high" className="object-top" />
        </CoverFrame>

        <div className={cn(ENTER, "min-w-0 [animation-delay:50ms] sm:self-center md:self-start")}>
          <h1 className={titleClass(title)}>{title}</h1>
          {title !== manga.title && (
            <p className="mt-1.5 text-sm leading-normal break-words text-foreground/80 sm:text-base lg:mt-2 lg:text-lg">
              {manga.title}
            </p>
          )}
          <p className="mt-2.5 text-sm leading-relaxed text-foreground/85 lg:mt-4 lg:text-[15px]">
            <DotList items={facts} />
          </p>
        </div>

        <div
          className={cn(ENTER, "flex flex-wrap gap-2.5 *:grow [animation-delay:100ms] sm:col-span-2 sm:*:grow-0 md:col-span-1")}
        >
          {lastRead && (
            <Button type="button" size="lg" onClick={onContinue} className="basis-full text-[15px] sm:basis-auto sm:px-7">
              <BookOpen aria-hidden="true" />
              {t("continueReading")}
              {lastRead.chapter && <span className="font-medium">{t("chapterN", { n: lastRead.chapter })}</span>}
            </Button>
          )}
          {!hideReading && (
            <Button
              type="button"
              size="lg"
              variant={lastRead ? "overlay" : "default"}
              onClick={onStart}
              aria-busy={starting}
              className={cn(!lastRead && "basis-full text-[15px] sm:basis-auto sm:px-9")}
            >
              {starting ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                !lastRead && <BookOpen aria-hidden="true" />
              )}
              {t(lastRead ? "startFromBeginning" : "startReading")}
            </Button>
          )}
          <FavoriteButton
            id={manga.id}
            className={cn(
              hideReading && !lastRead && "basis-full text-[15px] sm:basis-auto sm:px-7",
              saveIsMain && "border-transparent bg-primary text-primary-foreground hover:bg-primary-dark"
            )}
          />
        </div>

        <div className={cn(ENTER, "[animation-delay:150ms] sm:col-span-2 md:col-span-1")}>
          <Description key={manga.id} text={plainDescription(getDescription(manga)) || t("noDescription")} />
          {manga.tags?.length > 0 && (
            <p className="mt-4 max-w-[68ch] text-sm leading-[1.8] text-foreground/80">
              <DotList items={manga.tags} />
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export function MangaHeaderSkeleton() {
  const bar = "bg-white/10";
  return (
    <section className={BAND}>
      <LoadingRegion>
        <div className={cn(INNER, LAYOUT)}>
          <CoverFrame>
            <Skeleton className={cn("size-full rounded-none", bar)} />
          </CoverFrame>
          <div className="sm:self-center md:self-start">
            <Skeleton className={cn("h-7 w-11/12 max-w-xl lg:h-12", bar)} />
            <Skeleton className={cn("mt-3 h-4 w-2/3 max-w-sm lg:mt-4 lg:h-5", bar)} />
            <Skeleton className={cn("mt-3 h-3.5 w-3/4 max-w-xs lg:mt-5", bar)} />
          </div>
          <div className="flex flex-wrap gap-2.5 sm:col-span-2 md:col-span-1">
            <Skeleton className={cn("h-11 w-full sm:w-36", bar)} />
            <Skeleton className={cn("h-11 w-full sm:w-36", bar)} />
          </div>
          <div className="max-w-[60ch] space-y-3.5 sm:col-span-2 md:col-span-1">
            <Skeleton className={cn("h-3.5 w-full", bar)} />
            <Skeleton className={cn("h-3.5 w-11/12", bar)} />
            <Skeleton className={cn("h-3.5 w-full", bar)} />
            <Skeleton className={cn("h-3.5 w-3/5", bar)} />
          </div>
        </div>
      </LoadingRegion>
    </section>
  );
}

// Error and not-found, on the same dark band because the navbar is transparent there
export function MangaMessage({ title, note, onRetry, retrying, children }) {
  const { t } = useLanguage();
  return (
    <section className={cn(BAND, "flex min-h-[70svh] items-center")}>
      <div className="gutter py-28">
        <h1 className="text-3xl leading-[1.4] font-bold lg:text-[44px] lg:leading-[1.4]">{title}</h1>
        <p className="mt-2 max-w-[60ch] text-base text-muted-foreground">{note}</p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          {onRetry && (
            <Button type="button" size="lg" onClick={onRetry} disabled={retrying}>
              <RotateCw aria-hidden="true" className={cn(retrying && "animate-spin")} />
              {t("retry")}
            </Button>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}
