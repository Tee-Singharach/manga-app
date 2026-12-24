import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowUpDown } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  ToggleGroup,
  ToggleGroupItem,
  cn,
} from "@/packages/ui";
import { ErrorNotice, GridSkeleton, MangaGrid, Pagination } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import { getMangaList } from "@/api/mangadex";
import BrowseHeader from "./BrowseHeader";
import { GENRES, SORTS } from "./filters";

const LIMIT = 30;

// A list of titles with a header, genres, sorting and pages. `filter` holds getMangaList options.
// Genre, sort and page live in the address, so links and the back button keep them.
export default function BrowsePage({ title, note, filter, genres, children }) {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const genre = genres.includes(params.get("genre")) ? params.get("genre") : "all";
  const sort = Object.hasOwn(SORTS, params.get("sort")) ? params.get("sort") : "latest";
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);

  const top = useQuery({
    queryKey: ["browse", filter, "top"],
    queryFn: () => getMangaList({ ...filter, limit: 5, order: SORTS.popular }),
  });
  const list = useQuery({
    queryKey: ["browse", filter, genre, sort, page],
    queryFn: () =>
      getMangaList({
        ...filter,
        limit: LIMIT,
        offset: (page - 1) * LIMIT,
        order: SORTS[sort],
        includedTags: genre === "all" ? [] : [GENRES[genre]],
      }),
    placeholderData: keepPreviousData,
  });

  // Changing the genre or sort starts again from page 1
  const change = (key, value, isDefault) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key !== "page") next.delete("page");
      if (isDefault) next.delete(key);
      else next.set(key, value);
      return next;
    });

  const listRef = useRef(null);
  const shownPage = useRef(page);
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    listRef.current.scrollIntoView();
  }, [page]);

  return (
    <div className="min-h-screen">
      <BrowseHeader title={title} note={note} items={top.isError ? [] : top.data}>
        {children}
      </BrowseHeader>

      <div ref={listRef} className="scroll-mt-14 lg:scroll-mt-16">
        <div className="sticky top-14 z-30 border-b bg-background lg:top-16">
          <div className="gutter flex items-center gap-3 py-3">
            <ToggleGroup
              type="single"
              spacing={1}
              value={genre}
              onValueChange={(value) => value && change("genre", value, value === "all")}
              aria-label={t("filterByGenre")}
              className="-ml-4 min-w-0 flex-1 justify-start overflow-x-auto pl-4 [scrollbar-width:none]"
            >
              {["all", ...genres].map((key) => (
                <ToggleGroupItem key={key} value={key} className="h-10 flex-none px-4">
                  {t(key)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" aria-label={`${t("sortBy")}: ${t(`sort.${sort}`)}`} className="max-sm:w-10 max-sm:px-0">
                  <ArrowUpDown />
                  <span className="max-sm:hidden">{t(`sort.${sort}`)}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuRadioGroup value={sort} onValueChange={(value) => change("sort", value, value === "latest")}>
                  {Object.keys(SORTS).map((key) => (
                    <DropdownMenuRadioItem key={key} value={key} className="data-[state=checked]:font-semibold">
                      {t(`sort.${key}`)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="gutter pt-6 lg:pt-8">
          {list.isPending ? (
            <GridSkeleton count={LIMIT} />
          ) : list.isError ? (
            <ErrorNotice onRetry={list.refetch} />
          ) : (
            // The old list stays, dimmed, while the next one loads
            <div className={cn("transition-opacity duration-200", list.isPlaceholderData && "opacity-40")}>
              <MangaGrid items={list.data} />
            </div>
          )}
          <Pagination
            page={page}
            hasNext={list.data?.length === LIMIT}
            disabled={list.isFetching}
            onChange={(next) => change("page", String(next), next === 1)}
          />
        </div>
      </div>
    </div>
  );
}
