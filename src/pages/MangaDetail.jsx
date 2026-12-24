import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useNavigationType, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/packages/ui";
import { getChaptersByMangaId, getMangaById, getMangaList, orderChapters } from "@/api/mangadex";
import { ErrorNotice, GridSkeleton, MangaGrid } from "@/packages/common";
import ChapterSection from "@/components/manga-detail/ChapterSection";
import MangaHeader, { MangaHeaderSkeleton, MangaMessage } from "@/components/manga-detail/MangaHeader";
import { languageOf } from "@/components/manga-detail/chapters";
import { useLanguage } from "@/contexts/LanguageContext";
import { useHistory } from "@/utils/history";

const NO_CHAPTERS = [];
const RELATED = 6;

// MangaDex answers 400 for an id that isn't a UUID
const isNotFound = (error) => /status code 40[04]/.test(error?.message || "");

async function getRelated(manga) {
  const tags = manga.raw?.attributes?.tags || [];
  // Genres say more about a story than formats such as "Long Strip"
  const ids = [...tags]
    .sort((a, b) => (b.attributes.group === "genre") - (a.attributes.group === "genre"))
    .map((tag) => tag.id);
  const found = new Map();
  // Three shared tags first; one is enough when that finds too few
  for (const includedTags of [ids.slice(0, 3), ids.slice(0, 1)]) {
    const list = await getMangaList({
      limit: RELATED * 2,
      order: { followedCount: "desc" },
      contentRating: ["safe", "suggestive"],
      includedTags,
    });
    list.forEach((item) => item.id !== manga.id && found.set(item.id, item));
    if (found.size >= RELATED) break;
  }
  return [...found.values()].slice(0, RELATED);
}

// The first chapter in the best language there is
function firstChapter(chapters, preferredLanguages) {
  if (chapters.length === 0) return null;
  const best = preferredLanguages.find((lang) => chapters.some((c) => languageOf(c) === lang)) ?? languageOf(chapters[0]);
  return orderChapters(chapters.filter((c) => languageOf(c) === best))[0];
}

export default function MangaDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { getTitle, language, t } = useLanguage();
  const history = useHistory();
  const lastRead = history.find((item) => item.mangaId === id);
  const preferredLanguages = useMemo(() => [...new Set([language, "th", "en"])], [language]);

  // Back and forward keep the position the browser restores
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [id, navigationType]);

  // Every query has the title in its key, so answers for the title just left are never shown
  const mangaQuery = useQuery({
    queryKey: ["manga", id],
    queryFn: () => getMangaById(id),
    retry: (count, error) => !isNotFound(error) && count < 2,
  });
  const manga = mangaQuery.data;

  // Adult titles are rarely translated to Thai or English, so they list every language
  const isAdult = ["erotica", "pornographic"].includes(manga?.contentRating);
  const translatedLanguage = isAdult ? [] : preferredLanguages;
  const chaptersQuery = useQuery({
    queryKey: ["mangaChapters", id, translatedLanguage],
    queryFn: ({ signal }) => getChaptersByMangaId(id, { fetchAll: true, translatedLanguage, signal }),
    enabled: !!manga,
  });
  const chapters = chaptersQuery.data || NO_CHAPTERS;

  const relatedQuery = useQuery({
    queryKey: ["related", id],
    queryFn: () => getRelated(manga),
    enabled: !!manga,
    staleTime: 300000,
  });

  // "Start" works before the chapters are in: it opens the first one as soon as they are
  const [startingId, setStartingId] = useState(null);
  const starting = startingId === id && chaptersQuery.isPending;

  const mangaTitle = getTitle(manga);
  const openChapter = useCallback(
    (chapterId, chapterLanguage) =>
      navigate(`/chapter/${chapterId}`, { state: { mangaId: id, mangaTitle, language: chapterLanguage } }),
    [navigate, id, mangaTitle]
  );

  useEffect(() => {
    if (startingId !== id || chaptersQuery.isPending) return;
    setStartingId(null);
    const first = firstChapter(chapters, preferredLanguages);
    if (first) openChapter(first.id, first.translatedLanguage);
  }, [startingId, id, chaptersQuery.isPending, chapters, preferredLanguages, openChapter]);

  if (mangaQuery.isPending) {
    return (
      <>
        <MangaHeaderSkeleton />
        <div className="gutter pt-4 lg:pt-6">
          <ChapterSection chapters={NO_CHAPTERS} isLoading preferredLanguages={preferredLanguages} />
        </div>
      </>
    );
  }

  if (!manga) {
    const notFound = isNotFound(mangaQuery.error);
    return (
      <MangaMessage
        title={t(notFound ? "mangaNotFound" : "somethingWrong")}
        note={t(notFound ? "pageNotFoundNote" : "loadFailed")}
        onRetry={notFound ? undefined : () => mangaQuery.refetch()}
        retrying={mangaQuery.isFetching}
      >
        <Button asChild size="lg" variant={notFound ? "default" : "overlay"}>
          <Link to="/">{t("backHome")}</Link>
        </Button>
      </MangaMessage>
    );
  }

  const related = relatedQuery.data;

  return (
    <>
      <MangaHeader
        manga={manga}
        lastRead={lastRead}
        starting={starting}
        hideReading={!chaptersQuery.isPending && chapters.length === 0}
        onContinue={() => openChapter(lastRead.chapterId, lastRead.language)}
        onStart={() => setStartingId(id)}
      />

      {/* Overlaps by a pixel so rounding never leaves a dark line under the faded header */}
      <div className="gutter relative -mt-px space-y-10 bg-background pt-4 lg:space-y-16 lg:pt-6">
        <ChapterSection
          key={`${id}-${language}`}
          chapters={chapters}
          isLoading={chaptersQuery.isPending}
          isError={chaptersQuery.isError && !chaptersQuery.data}
          onRetry={() => chaptersQuery.refetch()}
          mangaId={id}
          mangaTitle={mangaTitle}
          lastRead={lastRead}
          preferredLanguages={preferredLanguages}
        />

        {(!relatedQuery.isSuccess || related.length > 0) && (
          <section aria-labelledby="related-heading">
            <h2 id="related-heading" className="page-title mb-5 lg:mb-6">
              {t("related")}
            </h2>
            {related ? (
              <MangaGrid items={related} />
            ) : relatedQuery.isError ? (
              <ErrorNotice onRetry={() => relatedQuery.refetch()} />
            ) : (
              <GridSkeleton count={RELATED} />
            )}
          </section>
        )}
      </div>
    </>
  );
}
