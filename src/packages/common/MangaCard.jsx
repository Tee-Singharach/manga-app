import { Link } from "react-router-dom";
import { cn } from "@/packages/ui";
import Cover from "./Cover";
import FavoriteButton from "./FavoriteButton";
import { useLanguage } from "@/contexts/LanguageContext";
import { chapterName, formatDate } from "@/utils/format";

// `resume` (an entry from useHistory) makes the card open the chapter last read.
// `rank` puts a large numeral partly behind the cover.
export default function MangaCard({ manga, resume, rank }) {
  const { getTitle, language, t } = useLanguage();

  const id = manga.id || manga._id;
  const title = getTitle(manga);

  const meta = resume
    ? [chapterName(t, resume.chapter), resume.language?.toUpperCase()]
    : [manga.status && t(`status.${manga.status}`), formatDate(manga.updatedAt, language)];

  const link = resume
    ? { to: `/chapter/${resume.chapterId}`, state: { mangaTitle: title, mangaId: id, language: resume.language } }
    : { to: `/manga/${id}` };

  return (
    <article className="group relative">
      <div className={cn("relative", rank && "@container")}>
        {rank && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 text-[64cqw] leading-[0.74] font-bold tracking-tighter select-none text-numeral"
          >
            {rank}
          </span>
        )}
        <div className={cn("relative transition-transform duration-200 ease-out group-hover:-translate-y-1", rank && "ml-[27%]")}>
          <Link {...link} tabIndex={-1} aria-hidden="true" className="relative block cover-ratio overflow-hidden rounded-md bg-skeleton">
            <Cover key={manga.coverUrl} src={manga.coverUrl} loading="lazy" />
            <span className="absolute inset-0 bg-white/15 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          </Link>
          <FavoriteButton id={id} iconOnly className="absolute top-2 right-2" />
        </div>
      </div>
      <h3 className="mt-3 text-[15px] leading-normal font-medium">
        <Link {...link} title={manga.title} className="line-clamp-2 rounded break-words hover:underline">
          {title}
        </Link>
      </h3>
      <p className="mt-1 truncate text-[13px] text-muted-foreground">{meta.filter(Boolean).join(" · ")}</p>
    </article>
  );
}
