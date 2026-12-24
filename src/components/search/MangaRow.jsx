import { CommandItem } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { CoverRow } from "@/packages/common";

const ADULT = ["erotica", "pornographic"];

export default function MangaRow({ manga, disabled, onSelect }) {
  const { getTitle, t } = useLanguage();
  const meta = [
    manga.author,
    manga.status && t(`status.${manga.status}`),
    ADULT.includes(manga.contentRating) && t(`rating.${manga.contentRating}`),
  ];
  return (
    <CommandItem value={manga.id} disabled={disabled} onSelect={onSelect} className="gap-4 rounded-md p-2">
      <CoverRow src={manga.coverUrl} title={getTitle(manga)}>
        <span className="mt-0.5 block truncate">{meta.filter(Boolean).join(" · ")}</span>
      </CoverRow>
    </CommandItem>
  );
}
