import BrowsePage from "@/components/browse/BrowsePage";
import { GENRES } from "@/components/browse/filters";
import { useLanguage } from "@/contexts/LanguageContext";

const filter = { status: ["completed"], contentRating: ["safe", "suggestive"] };
const genres = Object.keys(GENRES);

export default function CompletedPage() {
  const { t } = useLanguage();
  return <BrowsePage title={t("completedTitle")} note={t("completedNote")} filter={filter} genres={genres} />;
}
