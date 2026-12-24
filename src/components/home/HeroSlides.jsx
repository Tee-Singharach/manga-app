import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { Button, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { FavoriteButton } from "@/packages/common";

// Phone version of the hero: full-width cover art to swipe through, fading into the page
export default function HeroSlides({ items }) {
  const [index, setIndex] = useState(0);
  const { t, getTitle } = useLanguage();

  const handleScroll = (e) => {
    const { scrollLeft, clientWidth } = e.currentTarget;
    setIndex(Math.round(scrollLeft / clientWidth));
  };

  return (
    <div className="sm:hidden">
      <ul onScroll={handleScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
        {items.map((item, i) => {
          const title = getTitle(item);
          return (
            <li key={item.id} className="relative isolate flex h-[128vw] max-h-[78svh] w-full flex-none snap-center snap-always flex-col justify-end">
              <img
                src={item.coverUrl}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                className="absolute inset-0 -z-10 size-full bg-skeleton object-cover object-top"
              />
              {/* Dark at the top for the navbar, page colour at the bottom for the text */}
              <div className="absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-black/70 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-linear-to-t from-page from-45% via-page/85 via-70% to-transparent" />

              <div className="gutter pb-3">
                <h2
                  className={cn(
                    "line-clamp-2 text-[28px] font-bold break-words",
                    /[\u0E00-\u0E7F]/.test(title) ? "leading-[1.4]" : "leading-[1.2]"
                  )}
                >
                  <Link to={`/manga/${item.id}`}>{title}</Link>
                </h2>
                <p className="mt-1 truncate text-sm text-foreground/80">
                  {[item.author, item.status && t(`status.${item.status}`)].filter(Boolean).join(" · ")}
                </p>
                <div className="mt-4 flex gap-3">
                  <Button asChild size="lg" className="flex-1 px-3">
                    <Link to={`/manga/${item.id}`}>
                      <BookOpen />
                      {t("readNow")}
                    </Link>
                  </Button>
                  <FavoriteButton id={item.id} className="flex-1 border-input bg-transparent px-3 text-foreground hover:bg-accent" />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className="flex justify-center gap-1.5 pt-2">
        {items.map((item, i) => (
          <span
            key={item.id}
            className={cn("h-1.5 rounded-full transition-[width] duration-200", i === index ? "w-5 bg-foreground" : "w-1.5 bg-foreground/30")}
          />
        ))}
      </div>
    </div>
  );
}
