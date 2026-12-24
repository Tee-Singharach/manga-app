import { memo } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { chapterName } from "@/utils/format";
import { formatDate } from "@/utils/format";
import { isExternal, languageName } from "./chapters";

// One chapter. Other groups' releases of it are in a menu, so the list has no repeated rows.
function ChapterRow({ group, mangaId, mangaTitle, isRead, isLastRead, isTarget, showVolume, alignMenus }) {
  const { language, t } = useLanguage();
  const [main] = group.releases;

  const name = chapterName(t, group.chapter);
  const linkTo = (chapter) => ({
    to: `/chapter/${chapter.id}`,
    state: { mangaId, mangaTitle, language: chapter.translatedLanguage },
  });
  const length = (chapter) => {
    if (isExternal(chapter)) return t("readAtPublisher");
    return chapter.pages > 0 ? t("pagesN", { n: chapter.pages }) : null;
  };
  const date = formatDate(main.publishAt, language);
  const fullDate = main.publishAt
    ? new Date(main.publishAt).toLocaleDateString(language, { dateStyle: "long" })
    : undefined;
  const details = [
    showVolume && main.volume && t("volumeN", { n: main.volume }),
    languageName(main.translatedLanguage, language),
    length(main),
  ].filter(Boolean);

  return (
    <li className="flex min-w-0 items-center border-b">
      <Link
        {...linkTo(main)}
        id={`chapter-${group.key}`}
        aria-current={isLastRead ? "true" : undefined}
        className={cn(
          "-mx-2 flex min-h-[4.25rem] min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2.5 transition-colors duration-150 hover:bg-muted sm:gap-4",
          isTarget && "bg-muted"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "w-11 flex-none text-lg font-semibold tabular-nums sm:w-14 sm:text-xl",
            String(group.chapter || "").length > 4 && "text-base sm:text-lg",
            isRead && "font-normal text-muted-foreground"
          )}
        >
          {group.chapter || "–"}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn("block truncate text-[15px] leading-normal font-medium", isRead && "font-normal text-muted-foreground")}
          >
            {main.title && group.chapter && <span className="sr-only">{name} </span>}
            {main.title || name}
          </span>
          <span className="mt-0.5 block truncate text-[13px] leading-normal text-muted-foreground">
            {isLastRead && (
              <span className="font-medium text-foreground">
                <span className="mr-1.5 mb-0.5 inline-block size-1.5 rounded-full bg-brand" />
                {t("lastRead")} ·{" "}
              </span>
            )}
            {details.join(" · ")}
            {date && <span className="sm:hidden"> · {date}</span>}
          </span>
        </span>
        {isExternal(main) && <ExternalLink className="size-4 flex-none text-muted-foreground" aria-hidden="true" />}
        <time
          dateTime={main.publishAt || undefined}
          title={fullDate}
          className="hidden flex-none text-[13px] text-muted-foreground sm:block"
        >
          {date}
        </time>
      </Link>

      {group.releases.length > 1 ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="group/menu -mr-2 ml-2 flex-none justify-end gap-1 px-2 sm:w-24 text-[13px] font-normal text-muted-foreground"
              aria-label={`${name}: ${t("versionsN", { n: group.releases.length })}`}
            >
              {t("versionsN", { n: group.releases.length })}
              <ChevronDown className="transition-transform duration-150 group-data-[state=open]/menu:rotate-180" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-[min(22rem,calc(100vw-2rem))] min-w-60">
            {group.releases.map((chapter) => (
              <DropdownMenuItem key={chapter.id} asChild>
                <Link {...linkTo(chapter)} className="flex min-h-11 justify-between gap-6 px-3">
                  <span className="min-w-0 truncate">
                    {[languageName(chapter.translatedLanguage, language), length(chapter)].filter(Boolean).join(" · ")}
                  </span>
                  <span className="flex-none text-[13px] text-muted-foreground">{formatDate(chapter.publishAt, language)}</span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        // Keeps the dates in one column when other rows have the menu
        alignMenus && <span className="ml-2 hidden w-22 flex-none sm:block" />
      )}
    </li>
  );
}

export default memo(ChapterRow);
