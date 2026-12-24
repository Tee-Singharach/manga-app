import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Button, Skeleton } from "@/packages/ui";
import { ErrorNotice } from "@/packages/common";
import { useLanguage } from "@/contexts/LanguageContext";
import { chapterName } from "@/utils/format";

// Shown after the last page
export default function EndPanel({ chapter, next, isLast, seriesUrl, loading, failed, onRetry, onNext, onOpenList }) {
  const { t } = useLanguage();

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center px-4 pt-16 pb-32 text-center sm:pt-24 sm:pb-40">
      {chapter && <p className="text-[15px] text-muted-foreground">{t("chapterEnd", { chapter: chapterName(t, chapter.chapter) })}</p>}
      {chapter?.groups?.length > 0 && (
        <p className="mt-1 text-[13px] text-muted-foreground">
          {t("translatedBy", { name: chapter.groups.map((g) => g.name).join(", ") })}
        </p>
      )}

      {loading ? (
        <>
          <Skeleton className="mt-3 h-9 w-48" />
          <Skeleton className="mt-7 h-12 w-full max-w-xs" />
        </>
      ) : failed ? (
        <ErrorNotice onRetry={onRetry} className="mt-5 text-left" />
      ) : next ? (
        <>
          <h2 className="mt-1 text-[28px] leading-[1.4] font-bold sm:text-[32px]">{chapterName(t, next.chapter)}</h2>
          {next.title && <p className="line-clamp-2 text-[15px] text-muted-foreground">{next.title}</p>}
          <Button type="button" onClick={onNext} className="group mt-6 h-12 w-full max-w-xs text-base">
            {t("nextChapter")}
            <ChevronRight className="transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </>
      ) : (
        <>
          {isLast && <h2 className="mt-1 text-2xl leading-[1.4] font-bold sm:text-[28px]">{t("caughtUp")}</h2>}
          <Button asChild className="mt-6 h-12 w-full max-w-xs text-base">
            <Link to={seriesUrl}>{t("backToSeries")}</Link>
          </Button>
        </>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-1">
        {next && (
          <Button asChild variant="ghost" className="text-muted-foreground">
            <Link to={seriesUrl}>{t("backToSeries")}</Link>
          </Button>
        )}
        <Button type="button" variant="ghost" className="text-muted-foreground" onClick={onOpenList}>
          {t("chapters")}
        </Button>
        <Button asChild variant="ghost" className="text-muted-foreground">
          <Link to="/">{t("backHome")}</Link>
        </Button>
      </div>
    </section>
  );
}
