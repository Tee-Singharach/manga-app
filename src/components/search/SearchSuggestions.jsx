import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { Button, CommandGroup, CommandItem } from "@/packages/ui";
import { getGeneralManga } from "@/api/mangadex";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSearchHistory } from "@/utils/searchHistory";
import { CoverRowSkeletons } from "@/packages/common";
import MangaRow from "./MangaRow";

const groupClass = "p-2 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[13px]";

// Before anything is typed: recent searches, then popular titles
export default function SearchSuggestions({ onSearch, onClear, onSelect }) {
  const { t } = useLanguage();
  const history = useSearchHistory();
  const { data, isPending } = useQuery({
    queryKey: ["popularTitles"],
    queryFn: () => getGeneralManga({ limit: 6, order: { followedCount: "desc" } }),
    staleTime: 3600000,
  });

  return (
    <>
      {history.length > 0 && (
        <div className="relative">
          <CommandGroup heading={t("searchHistory")} className={groupClass}>
            {history.map((query) => (
              <CommandItem key={query} value={`recent ${query}`} onSelect={() => onSearch(query)} className="min-h-11 gap-3 rounded-md px-2 text-[15px]">
                <Clock />
                <span className="truncate">{query}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {/* Keys pressed on this button must not reach the list */}
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            onKeyDown={(e) => e.stopPropagation()}
            className="absolute top-1 right-2 px-2 text-[13px] font-normal text-muted-foreground"
          >
            {t("clearAll")}
          </Button>
        </div>
      )}
      {isPending ? (
        <CoverRowSkeletons count={5} className="px-4 py-2" />
      ) : (
        data?.length > 0 && (
          <CommandGroup heading={t("popular")} className={groupClass}>
            {data.map((manga) => (
              <MangaRow key={manga.id} manga={manga} onSelect={() => onSelect(manga.id)} />
            ))}
          </CommandGroup>
        )
      )}
    </>
  );
}
