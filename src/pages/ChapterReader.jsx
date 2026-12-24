import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, House, List, MoveHorizontal, Scan } from "lucide-react";
import { Button, Skeleton, cn } from "@/packages/ui";
import {
  findNeighborChapter,
  getChapterInfo,
  getChapterPages,
  getChaptersByMangaId,
  orderChapters,
} from "@/api/mangadex";
import { ErrorNotice, IconButton, LoadingRegion } from "@/packages/common";
import ChapterSheet from "@/components/reader/ChapterSheet";
import EndPanel from "@/components/reader/EndPanel";
import PageSlider from "@/components/reader/PageSlider";
import PageStrip from "@/components/reader/PageStrip";
import { useBars } from "@/components/reader/useBars";
import { useLanguage } from "@/contexts/LanguageContext";
import { chapterName } from "@/utils/format";
import { recordRead } from "@/utils/history";

const FIT_KEY = "readerFit";
const FIRST_PAGE = 1;
const TOP_BAR = 56; // px, h-14

function loadFit() {
  try {
    return localStorage.getItem(FIT_KEY) === "original" ? "original" : "width";
  } catch {
    return "width"; // storage unavailable
  }
}

export default function ChapterReader() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [isListOpen, setIsListOpen] = useState(false);
  const [fit, setFit] = useState(loadFit);
  const { visible: barsVisible, show: showBars, toggle: toggleBars } = useBars();

  // Kept with its chapter, so another chapter starts from the first page
  const [position, setPosition] = useState({ id, page: FIRST_PAGE });
  const page = position.id === id ? position.page : FIRST_PAGE;
  const onReach = useCallback((number) => setPosition({ id, page: number }), [id]);

  const {
    data: info,
    isPending: infoIsPending,
    isError: infoIsError,
    refetch: refetchInfo,
  } = useQuery({
    queryKey: ["chapterInfo", id],
    queryFn: ({ signal }) => getChapterInfo(id, { signal }),
    enabled: !!id,
  });

  const mangaId = location.state?.mangaId || info?.mangaId || null;
  const title = location.state?.mangaTitle || info?.mangaTitle || "";
  // Stay in the language being read when moving between chapters
  const language = location.state?.language || info?.language || null;

  const hasListParams = !!mangaId && !!language;
  const {
    data: chaptersData,
    isPending: chaptersIsPending,
    isError: chaptersIsError,
    refetch: refetchChapters,
  } = useQuery({
    queryKey: ["chapterList", mangaId, language],
    queryFn: ({ signal }) =>
      getChaptersByMangaId(mangaId, { fetchAll: true, order: { chapter: "asc" }, translatedLanguage: [language], signal }),
    enabled: hasListParams,
  });

  const chapters = useMemo(() => orderChapters(chaptersData || []), [chaptersData]);
  const current = useMemo(() => chapters.find((c) => c.id === id) || null, [chapters, id]);

  // Without navigation state (a shared link), the list has to wait for the chapter info
  const chaptersLoading = hasListParams ? chaptersIsPending : infoIsPending;
  const chaptersFailed = hasListParams ? chaptersIsError && !chaptersData : infoIsError;

  // The chapter list or the info says whether the publisher hosts this chapter. Pages are
  // requested straight away until one of them does.
  const listed = current?.raw.attributes;
  const externalUrl = info?.externalUrl || listed?.externalUrl || null;
  const isExternal = !!externalUrl && !(info?.pages || listed?.pages);

  const {
    data: pagesData,
    isLoading: pagesIsLoading,
    isFetching: pagesIsFetching,
    isError: pagesIsError,
    refetch: refetchPages,
  } = useQuery({
    queryKey: ["chapterPages", id],
    queryFn: ({ signal }) => getChapterPages(id, { signal }),
    enabled: !!id && !isExternal,
  });

  // Disabling the query doesn't stop a request (or its retries) already under way
  useEffect(() => {
    if (isExternal) queryClient.cancelQueries({ queryKey: ["chapterPages", id] });
  }, [isExternal, id, queryClient]);

  const pages = pagesData?.pages?.length ? pagesData.pages : pagesData?.pagesDataSaver || [];
  const totalPages = pages.length;
  const showLink = !!externalUrl && totalPages === 0 && (isExternal || !pagesIsLoading);

  useLayoutEffect(() => {
    const reset = () => window.scrollTo({ top: 0, behavior: "auto" });
    reset();
    showBars();
    // Again after the browser has restored its own scroll position
    const frame = requestAnimationFrame(reset);
    return () => cancelAnimationFrame(frame);
  }, [id, showBars]);

  const chapterInfo = info || current;
  const chapterNumber = info?.chapter || current?.chapter || null;
  const chapterTitle = info?.title || current?.title;
  const chapterLabel = chapterInfo
    ? [chapterName(t, chapterNumber), chapterTitle].filter(Boolean).join(" · ")
    : "";

  const recordedId = useRef(null);
  useEffect(() => {
    if (!chapterInfo || !mangaId || !language || totalPages === 0 || recordedId.current === id) return;
    recordedId.current = id;
    recordRead({ mangaId, chapterId: id, chapter: chapterNumber, language });
  }, [id, mangaId, language, chapterInfo, chapterNumber, totalPages]);

  const goToChapter = useCallback((chapterId) => {
    navigate(`/chapter/${chapterId}`, { state: { mangaId, mangaTitle: title, language } });
  }, [navigate, mangaId, title, language]);

  const next = findNeighborChapter(chapters, id, 1);
  const prevId = findNeighborChapter(chapters, id, -1)?.id;
  const nextId = next?.id;

  // One chapter at a time: wait for the pages before moving on again
  const step = useCallback((chapterId) => {
    if (chapterId && !pagesIsFetching) goToChapter(chapterId);
  }, [pagesIsFetching, goToChapter]);

  useEffect(() => {
    if (isListOpen) return;
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      // Avoid interfering with typing and the page slider
      if (e.target.closest?.("input, textarea, [contenteditable]")) return;
      const key = e.key.toLowerCase();
      if (key === "arrowleft" || key === "j") step(prevId);
      else if (key === "arrowright" || key === "k") step(nextId);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isListOpen, prevId, nextId, step]);

  const toggleFit = () => {
    const value = fit === "width" ? "original" : "width";
    setFit(value);
    try {
      localStorage.setItem(FIT_KEY, value);
    } catch {
      // storage unavailable
    }
  };

  const jumpToPage = (number) => {
    onReach(number);
    const el = document.querySelector(`[data-page="${number}"]`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - TOP_BAR, behavior: "auto" });
  };

  const onPagesClick = (e) => {
    if (!e.target.closest("a, button")) toggleBars();
  };

  const retryChapters = () => (hasListParams ? refetchChapters() : refetchInfo());
  const seriesUrl = mangaId ? `/manga/${mangaId}` : "/";
  // Hidden bars come back when the keyboard moves into them
  const barClass =
    "fixed inset-x-0 z-30 bg-background transition-transform duration-300 ease-out has-focus-visible:translate-y-0";

  return (
    <div className="dark min-h-dvh bg-black text-foreground">
      <header className={cn(barClass, "top-0 border-b", !barsVisible && "-translate-y-full")}>
        <div className="flex h-14 items-center gap-2 px-2 sm:gap-3 sm:px-4 lg:px-6 2xl:px-10">
          <div className="flex flex-none items-center">
            <Button asChild variant="ghost" className="max-md:w-10 max-md:px-0">
              <Link to={seriesUrl}>
                <ArrowLeft className="max-md:size-5" />
                <span className="max-md:sr-only">{t("backToSeries")}</span>
              </Link>
            </Button>
            <IconButton label={t("backHome")} tooltipClassName="dark" type={undefined} asChild>
              <Link to="/">
                <House className="size-5" />
              </Link>
            </IconButton>
          </div>

          <div className="min-w-0 flex-1">
            {title || chapterLabel ? (
              <>
                <h1 className="truncate text-[15px] leading-normal font-semibold">{title}</h1>
                <p className="truncate text-[13px] leading-normal text-muted-foreground">{chapterLabel}</p>
              </>
            ) : (
              !infoIsError && <Skeleton className="h-4 w-40" />
            )}
          </div>

          <IconButton
            label={t(fit === "width" ? "originalSize" : "fitWidth")}
            tooltipClassName="dark"
            onClick={toggleFit}
            className="max-sm:hidden"
          >
            {fit === "width" ? <Scan className="size-5" /> : <MoveHorizontal className="size-5" />}
          </IconButton>
          <Button type="button" variant="ghost" onClick={() => setIsListOpen(true)} className="max-sm:w-10 max-sm:px-0">
            <List className="max-sm:size-5" />
            <span className="max-sm:sr-only">{t("chapters")}</span>
          </Button>
        </div>
      </header>

      <div onClick={onPagesClick} className="min-h-dvh pt-14">
        {totalPages > 0 ? (
          <PageStrip key={id} pages={pages} current={page} original={fit === "original"} onReach={onReach}>
            <EndPanel
              chapter={chapterInfo}
              next={next}
              isLast={!!current}
              seriesUrl={seriesUrl}
              loading={chaptersLoading}
              failed={chaptersFailed}
              onRetry={retryChapters}
              onNext={() => step(nextId)}
              onOpenList={() => setIsListOpen(true)}
            />
          </PageStrip>
        ) : pagesIsLoading && !showLink ? (
          <LoadingRegion className="mx-auto max-w-4xl">
            <Skeleton className="aspect-[900/1290] rounded-none bg-card" />
          </LoadingRegion>
        ) : (
          <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-center justify-center px-4 text-center">
            {showLink ? (
              <>
                <h2 className="text-2xl leading-[1.4] font-bold">{chapterLabel || title}</h2>
                <Button asChild className="mt-6 h-12 px-6 text-base">
                  <a href={externalUrl} target="_blank" rel="noreferrer">
                    {t("readAtPublisher")}
                    <ExternalLink />
                  </a>
                </Button>
              </>
            ) : pagesIsError ? (
              <ErrorNotice
                className="text-left"
                onRetry={() => {
                  refetchPages();
                  if (infoIsError) refetchInfo();
                }}
              />
            ) : (
              <p className="text-[15px] text-muted-foreground">{t("noPages")}</p>
            )}
          </div>
        )}
      </div>

      <footer
        className={cn(barClass, "bottom-0 border-t pb-[env(safe-area-inset-bottom)]", !barsVisible && "translate-y-full")}
      >
        <div className="flex h-14 items-center justify-between gap-2 px-2 sm:gap-4 sm:px-4 lg:px-6 2xl:px-10">
          <Button
            type="button"
            variant="ghost"
            disabled={!prevId}
            onClick={() => step(prevId)}
            title={`${t("previousChapter")} (← / J)`}
            className="max-sm:w-11 max-sm:px-0"
          >
            <ChevronLeft className="max-sm:size-5" />
            <span className="max-sm:sr-only">{t("previousChapter")}</span>
          </Button>

          {totalPages > 0 && <PageSlider page={page} total={totalPages} onChange={jumpToPage} />}

          <Button
            type="button"
            variant="ghost"
            disabled={!nextId}
            onClick={() => step(nextId)}
            title={`${t("nextChapter")} (→ / K)`}
            className="max-sm:w-11 max-sm:px-0"
          >
            <span className="max-sm:sr-only">{t("nextChapter")}</span>
            <ChevronRight className="max-sm:size-5" />
          </Button>
        </div>
      </footer>

      <ChapterSheet
        open={isListOpen}
        onOpenChange={setIsListOpen}
        title={title}
        chapters={chapters}
        currentId={id}
        loading={chaptersLoading}
        failed={chaptersFailed}
        onRetry={retryChapters}
        onSelect={(chapterId) => {
          setIsListOpen(false);
          if (chapterId !== id) goToChapter(chapterId);
        }}
      />
    </div>
  );
}
