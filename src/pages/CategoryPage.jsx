import { Navigate, NavLink, useParams } from "react-router-dom";
import { cn } from "@/packages/ui";
import BrowsePage from "@/components/browse/BrowsePage";
import { GENRES } from "@/components/browse/filters";
import { useLanguage } from "@/contexts/LanguageContext";

const contentRating = ["safe", "suggestive"];
const CATEGORIES = {
  manga: { originalLanguage: ["ja"], contentRating },
  manhwa: { originalLanguage: ["ko"], contentRating },
  manhua: { originalLanguage: ["zh", "zh-hk"], contentRating },
};
const genres = Object.keys(GENRES);

export default function CategoryPage() {
  const { category } = useParams();
  const { t } = useLanguage();

  if (!Object.hasOwn(CATEGORIES, category)) return <Navigate to="/" replace />;

  return (
    <BrowsePage key={category} title={t(category)} note={t(`${category}Note`)} filter={CATEGORIES[category]} genres={genres}>
      <nav aria-label={t("categories")} className="inline-flex gap-1 rounded-md bg-white/12 p-1">
        {Object.keys(CATEGORIES).map((id) => (
          <NavLink
            key={id}
            to={`/category/${id}`}
            className={({ isActive }) =>
              cn(
                "flex h-10 items-center rounded px-4 text-sm font-semibold transition-colors sm:px-5",
                isActive ? "bg-primary text-primary-foreground" : "text-white/90 hover:bg-white/12"
              )
            }
          >
            {t(id)}
          </NavLink>
        ))}
      </nav>
    </BrowsePage>
  );
}
