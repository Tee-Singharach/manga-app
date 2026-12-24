import BrowsePage from "@/components/browse/BrowsePage";
import { useLanguage } from "@/contexts/LanguageContext";

const filter = { contentRating: ["erotica", "pornographic"] };
const genres = ["romance", "comedy", "fantasy", "drama", "boysLove", "girlsLove"];

export default function DoujinPage() {
  const { t } = useLanguage();
  return <BrowsePage title={t("doujinTitle")} note={t("adultWarning")} filter={filter} genres={genres} />;
}
