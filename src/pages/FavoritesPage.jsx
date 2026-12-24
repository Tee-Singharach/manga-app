import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, ToggleGroup, ToggleGroupItem } from "@/packages/ui";
import { getMangaByIds } from "@/api/mangadex";
import { CoverRow, CoverRowSkeletons, ErrorNotice, GridSkeleton, MangaGrid } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFavorites } from "@/utils/favorites";
import { chapterName, formatDate } from "@/utils/format";
import { useHistory } from "@/utils/history";

const RECENT = 4; // continue-reading rows before "show more"
const SORTS = [
  { id: "added", label: "sortAdded" },
  { id: "name", label: "sortName" },
];
const rowsClass = "grid gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-4";

function ContinueRow({ manga, entry }) {
  const { getTitle, language, t } = useLanguage();
  const title = getTitle(manga);

  return (
    <Link
      to={`/chapter/${entry.chapterId}`}
      state={{ mangaId: entry.mangaId, mangaTitle: title, language: entry.language }}
      className="-mx-2 flex items-center gap-4 rounded-md p-2 transition-colors hover:bg-muted"
    >
      <CoverRow src={manga.coverUrl} title={title}>
        <span className="mt-0.5 block">
          {chapterName(t, entry.chapter)} · {formatDate(entry.readAt, language)}
        </span>
      </CoverRow>
    </Link>
  );
}

function EmptyLibrary() {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center py-14 text-center lg:py-20">
      <img src="/logo.svg" alt="" className="mb-6 size-28 animate-bob rounded-2xl" />
      <h2 className="text-xl leading-[1.5] font-semibold">{t("libraryEmpty")}</h2>
      <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">{t("libraryEmptyNote")}</p>
      <Button asChild size="lg" className="mt-6">
        <Link to="/">{t("findSeries")}</Link>
      </Button>
    </div>
  );
}

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  const history = useHistory();
  const { getTitle, language, t } = useLanguage();
  const [mangaList, setMangaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sort, setSort] = useState("added");
  const [showAllRecent, setShowAllRecent] = useState(false);
  const loadedIds = useRef(new Set());

  // Saved titles, plus the latest ones read even when they were never saved
  const wanted = useMemo(
    () => [...new Set([...favorites, ...history.slice(0, RECENT).map((h) => h.mangaId)])],
    [favorites, history]
  );

  useEffect(() => {
    // Nothing new to fetch when the list is empty or only had items removed
    if (wanted.every((id) => loadedIds.current.has(id))) {
      setLoading(false);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    getMangaByIds(wanted)
      .then((list) => {
        if (cancelled) return;
        loadedIds.current = new Set(wanted);
        setMangaList(list);
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [wanted, attempt]);

  const byId = useMemo(() => new Map(mangaList.map((m) => [m.id, m])), [mangaList]);

  const shown = useMemo(() => {
    const saved = favorites.map((id) => byId.get(id)).filter(Boolean);
    if (sort === "added") return saved.reverse(); // new ones are saved at the end
    const { compare } = new Intl.Collator(language, { numeric: true });
    return saved.sort((a, b) => compare(getTitle(a), getTitle(b)));
  }, [favorites, byId, sort, language, getTitle]);

  const recent = history.filter((h) => byId.has(h.mangaId));
  const waitingForRecent = loading && recent.length === 0 && history.length > 0;

  return (
    <div className="gutter min-h-[70vh] space-y-7 pt-8 lg:space-y-10 lg:pt-10">
      <h1 className="text-[28px] leading-[1.4] font-bold lg:text-4xl lg:leading-[1.4]">
        {t("myLibrary")}
        {favorites.length > 0 && (
          <span className="ml-3 text-xl font-normal text-muted-foreground tabular-nums lg:text-2xl">{favorites.length}</span>
        )}
      </h1>

      {failed && <ErrorNotice onRetry={() => setAttempt((n) => n + 1)} />}

      {(waitingForRecent || recent.length > 0) && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-xl leading-[1.5] font-semibold">{t("continueReading")}</h2>
            {recent.length > RECENT && (
              <Button type="button" variant="ghost" onClick={() => setShowAllRecent((v) => !v)} className="-mr-3 text-muted-foreground">
                {t(showAllRecent ? "readLess" : "loadMore")}
              </Button>
            )}
          </div>
          {waitingForRecent ? (
            <CoverRowSkeletons count={Math.min(history.length, RECENT)} className={rowsClass} />
          ) : (
            <div className={rowsClass}>
              {(showAllRecent ? recent : recent.slice(0, RECENT)).map((h) => (
                <ContinueRow key={h.mangaId} manga={byId.get(h.mangaId)} entry={h} />
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        {favorites.length > 1 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 className="text-xl leading-[1.5] font-semibold">{t("all")}</h2>
            <ToggleGroup
              type="single"
              variant="outline"
              value={sort}
              onValueChange={(value) => value && setSort(value)}
              aria-label={t("sortBy")}
            >
              {SORTS.map(({ id, label }) => (
                <ToggleGroupItem key={id} value={id} className="h-10 px-4">
                  {t(label)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}

        {favorites.length === 0 ? (
          <EmptyLibrary />
        ) : loading && shown.length === 0 ? (
          <GridSkeleton count={Math.min(favorites.length, 18)} />
        ) : (
          (shown.length > 0 || !failed) && <MangaGrid items={shown} />
        )}
      </section>
    </div>
  );
}
