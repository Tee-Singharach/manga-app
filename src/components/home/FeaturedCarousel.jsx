import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Play, Pause, BookOpen } from "lucide-react";
import { Button, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { Backdrop, Cover, EmptyState, FavoriteButton, IconButton } from "@/packages/common";
import HeroSlides from "./HeroSlides";

export default function FeaturedCarousel({ items = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const { t, getTitle, getDescription } = useLanguage();

  useEffect(() => {
    if (!isAutoPlaying || items.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, items.length]);

  if (items.length === 0) {
    return (
      <div className="dark hero-height flex items-center justify-center bg-gray-950">
        <EmptyState text={t("noResults")} className="py-0" />
      </div>
    );
  }

  const index = currentIndex < items.length ? currentIndex : 0;
  const currentItem = items[index];
  const title = getTitle(currentItem);

  const goToSlide = (next) => {
    setCurrentIndex((next + items.length) % items.length);
    setIsAutoPlaying(false);
  };

  return (
    <>
      <HeroSlides items={items} />
      <div className="dark relative isolate hidden overflow-hidden text-white sm:block">
        <Backdrop covers={items.map((item) => item.coverUrl)} active={index} fade />

        <div className="hero-height gutter flex flex-col justify-center gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10 xl:gap-14">
          {/* Title and description always reserve two lines, so every slide has the same layout */}
          <div
            key={currentItem.id}
            className="grid min-w-0 animate-hero grid-cols-[11rem_minmax(0,1fr)] gap-x-6 gap-y-4 lg:grid-cols-[12.5rem_minmax(0,40rem)] lg:gap-x-8 xl:grid-cols-[15rem_minmax(0,44rem)] xl:gap-x-10 xl:gap-y-6 2xl:grid-cols-[16.5rem_minmax(0,54rem)]"
          >
            <Link
              to={`/manga/${currentItem.id}`}
              tabIndex={-1}
              aria-hidden="true"
              className="block cover-ratio row-span-2 self-center overflow-hidden rounded-md bg-gray-800"
            >
              <Cover src={currentItem.coverUrl} />
            </Link>

            <div className="min-w-0 self-end">
              <h2 className="flex min-h-[2.8em] items-end text-3xl font-bold lg:text-4xl xl:text-5xl 2xl:text-[56px]">
                {/* Thai stacks marks above and below the letters, so it needs more leading */}
                <span className={cn("line-clamp-2 min-w-0 break-words", /[\u0E00-\u0E7F]/.test(title) ? "leading-[1.4]" : "leading-[1.2]")}>
                  {title}
                </span>
              </h2>
              <p className="mt-1 truncate text-[15px] text-white/85">
                {[currentItem.author, currentItem.status && t(`status.${currentItem.status}`)].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-2 line-clamp-2 min-h-[2lh] max-w-2xl text-[15px] leading-relaxed text-white/85 2xl:text-base 2xl:leading-relaxed">
                {getDescription(currentItem)}
              </p>
            </div>

            <div className="col-start-2 flex flex-wrap gap-3 self-start">
              <Button asChild size="lg" className="px-6">
                <Link to={`/manga/${currentItem.id}`}>
                  <BookOpen />
                  {t("readNow")}
                </Link>
              </Button>
              <FavoriteButton id={currentItem.id} className="px-5" />
            </div>
          </div>

          {items.length > 1 && (
            <div className="flex flex-none items-center justify-between gap-4 lg:flex-col lg:items-end">
              {/* Tablets */}
              <div className="-ml-2 flex lg:hidden">
                {items.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(i)}
                    aria-label={t("goToSlide", { n: i + 1 })}
                    aria-current={i === index ? "true" : undefined}
                    className="flex h-10 w-8 items-center justify-center rounded"
                  >
                    <span className={cn("h-2 rounded-full", i === index ? "w-5 bg-white" : "w-2 bg-white/50")} />
                  </button>
                ))}
              </div>

              {/* Desktop */}
              <div className="hidden gap-2 lg:flex xl:gap-2.5 2xl:gap-3">
                {items.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(i)}
                    title={getTitle(item)}
                    aria-label={`${t("goToSlide", { n: i + 1 })}: ${getTitle(item)}`}
                    aria-current={i === index ? "true" : undefined}
                    className="group w-12 rounded transition duration-150 active:scale-[0.97] xl:w-18 2xl:w-24"
                  >
                    <span
                      className={cn(
                        "block cover-ratio overflow-hidden rounded transition-opacity duration-200",
                        i !== index && "opacity-55 group-hover:opacity-100"
                      )}
                    >
                      <Cover src={item.coverUrl} />
                    </span>
                    <span className={cn("mt-2 block h-1 rounded-full bg-white transition-opacity duration-200", i !== index && "opacity-0")} />
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <IconButton variant="overlay" label={t("previousSlide")} onClick={() => goToSlide(index - 1)}>
                  <ChevronLeft className="size-5" />
                </IconButton>
                <IconButton variant="overlay" label={t(isAutoPlaying ? "pause" : "play")} onClick={() => setIsAutoPlaying((p) => !p)}>
                  {isAutoPlaying ? <Pause className="size-5" /> : <Play className="size-5" />}
                </IconButton>
                <IconButton variant="overlay" label={t("nextSlide")} onClick={() => goToSlide(index + 1)}>
                  <ChevronRight className="size-5" />
                </IconButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
