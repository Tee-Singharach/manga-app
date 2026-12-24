import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Pagination as PaginationNav, PaginationContent, PaginationItem } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Pagination({ page, hasNext, disabled, onChange }) {
  const { t } = useLanguage();
  const start = Math.max(1, page - 2);
  const pages = Array.from({ length: 5 }, (_, i) => start + i).filter((p) => p <= page || hasNext);

  const change = (next) => {
    // Blur first so the browser doesn't keep the button in view
    document.activeElement?.blur();
    onChange(next);
  };

  return (
    <PaginationNav className="mt-10 lg:mt-14">
      <PaginationContent className="flex-wrap justify-center gap-1 sm:gap-1.5">
        <PaginationItem>
          <Button variant="ghost" className="px-2.5 sm:px-3" onClick={() => change(page - 1)} disabled={disabled || page === 1} aria-label={t("previous")}>
            <ChevronLeft />
            <span className="hidden sm:inline">{t("previous")}</span>
          </Button>
        </PaginationItem>
        {pages.map((p) => (
          <PaginationItem key={p}>
            <Button
              variant="ghost"
              className="min-w-10 px-2 tabular-nums aria-[current]:bg-accent"
              onClick={() => change(p)}
              disabled={disabled}
              aria-current={p === page ? "page" : undefined}
            >
              {p}
            </Button>
          </PaginationItem>
        ))}
        <PaginationItem>
          <Button variant="ghost" className="px-2.5 sm:px-3" onClick={() => change(page + 1)} disabled={disabled || !hasNext} aria-label={t("next")}>
            <span className="hidden sm:inline">{t("next")}</span>
            <ChevronRight />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </PaginationNav>
  );
}
