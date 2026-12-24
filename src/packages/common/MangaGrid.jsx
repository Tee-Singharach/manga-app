import EmptyState from "./EmptyState";
import MangaCard from "./MangaCard";
import { useLanguage } from "@/contexts/LanguageContext";

const PAGE = 30;

export default function MangaGrid({ items = [] }) {
  const { t } = useLanguage();
  if (items.length === 0) {
    return <EmptyState text={t("noResults")} />;
  }
  return (
    <div className="manga-grid">
      {items.map((m, i) => (
        // 200ms fade-up plus at most 180ms of stagger
        <div key={m.id} className="min-w-0 animate-fade-up" style={{ animationDelay: `${Math.min(i % PAGE, 12) * 15}ms` }}>
          <MangaCard manga={m} />
        </div>
      ))}
    </div>
  );
}
