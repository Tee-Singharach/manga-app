import { Link } from "react-router-dom";
import { Backdrop, Cover } from "@/packages/common";
import { Skeleton } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

const COUNT = 5;

// Title on the left; the most followed covers rise from the bottom edge
export default function BrowseHeader({ title, note, items, children }) {
  const { t, getTitle } = useLanguage();

  return (
    <header className="dark relative isolate overflow-hidden text-white">
      <Backdrop covers={items?.length ? [items[0].coverUrl] : []} />
      <div className="gutter flex flex-col gap-7 pt-20 sm:pt-24 lg:h-[330px] lg:flex-row lg:justify-between lg:gap-12 lg:pt-28 2xl:h-[380px]">
        <div className="min-w-0 lg:max-w-xl">
          <h1 className="text-[34px] leading-[1.4] font-bold sm:text-[44px] 2xl:text-[52px]">{title}</h1>
          {note && <p className="mt-1 max-w-md text-[15px] leading-relaxed text-white/85">{note}</p>}
          {children && <div className="mt-5">{children}</div>}
        </div>

        <ul aria-label={t("popular")} className="-mb-10 grid grid-cols-5 gap-2 sm:-mb-20 sm:gap-3 lg:-mb-40 lg:w-[56%] lg:flex-none lg:gap-4">
          {items
            ? items.slice(0, COUNT).map((manga, i) => (
                <li key={manga.id} className="animate-fade-up even:mt-4 sm:even:mt-8" style={{ animationDelay: `${i * 40}ms` }}>
                  <Link
                    to={`/manga/${manga.id}`}
                    title={getTitle(manga)}
                    className="block cover-ratio overflow-hidden rounded-md transition-transform duration-200 ease-out hover:-translate-y-2"
                  >
                    <Cover src={manga.coverUrl} alt={getTitle(manga)} />
                  </Link>
                </li>
              ))
            : Array.from({ length: COUNT }, (_, i) => (
                <li key={i} className="even:mt-4 sm:even:mt-8">
                  <Skeleton className="cover-ratio" />
                </li>
              ))}
        </ul>
      </div>
    </header>
  );
}
