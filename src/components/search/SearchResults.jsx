import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { CommandGroup } from "@/packages/ui";
import { searchManga } from "@/api/mangadex";
import { useLanguage } from "@/contexts/LanguageContext";
import { CoverRowSkeletons, ErrorNotice } from "@/packages/common";
import MangaRow from "./MangaRow";

// Mounted while there is a search term. `query` is the term once typing has paused.
export default function SearchResults({ term, query, onSelect, onReady }) {
  const { t } = useLanguage();
  // Results belong to their query's key, so a late answer never replaces a newer one
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ["search", query],
    queryFn: () => searchManga(query, { limit: 10 }),
    enabled: !!query,
    placeholderData: (previous) => previous,
    retry: 1,
  });
  const outdated = term !== query || isPlaceholderData;

  // Enter opens the best match
  const firstId = outdated ? null : data?.[0]?.id;
  useEffect(() => {
    if (firstId) onReady(firstId);
  }, [firstId, onReady]);

  if (isError && !outdated) return <ErrorNotice onRetry={refetch} className="m-4 w-auto" />;
  if (!data || (outdated && data.length === 0)) return <CoverRowSkeletons count={5} className="px-4 py-2" />;
  if (data.length === 0) {
    return (
      <div role="status" className="px-6 py-14 text-center">
        <p className="text-[17px] font-semibold">{t("noResults")}</p>
        <p className="mt-1 text-[15px] text-muted-foreground">{t("tryAnother")}</p>
      </div>
    );
  }
  return (
    <CommandGroup className="p-2">
      {data.map((manga) => (
        <MangaRow key={manga.id} manga={manga} disabled={outdated} onSelect={() => onSelect(manga.id)} />
      ))}
    </CommandGroup>
  );
}
