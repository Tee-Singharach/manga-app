import { useQuery } from "@tanstack/react-query";
import { getMangaByIds } from "@/api/mangadex";
import { useLanguage } from "@/contexts/LanguageContext";
import { useHistory } from "@/utils/history";
import { GridSkeleton, MangaCard } from "@/packages/common";

// Keeps the section to one row on tablets, where only 3 cards fit
const ONE_ROW = "sm:max-lg:[&_.manga-row>*:nth-child(n+4)]:hidden";

export default function ContinueReading() {
  const { t } = useLanguage();
  const recent = useHistory().slice(0, 6);
  const ids = recent.map((h) => h.mangaId);

  const { data, isPending } = useQuery({
    queryKey: ["mangaByIds", ids],
    queryFn: () => getMangaByIds(ids),
    enabled: ids.length > 0,
  });

  const byId = new Map((data || []).map((m) => [m.id, m]));
  const shown = recent.filter((h) => byId.has(h.mangaId));
  if (ids.length === 0 || (!isPending && shown.length === 0)) return null;

  return (
    <section className={ONE_ROW}>
      <h2 className="page-title mb-5 lg:mb-6">{t("continueReading")}</h2>
      {isPending ? (
        <GridSkeleton count={ids.length} row />
      ) : (
        <div className="manga-row">
          {shown.map((h) => (
            <div key={h.mangaId} className="min-w-0 animate-fade-up">
              <MangaCard manga={byId.get(h.mangaId)} resume={h} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
