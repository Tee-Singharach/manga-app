import { Skeleton } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

export function LoadingRegion({ children, className }) {
  const { t } = useLanguage();
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function GridSkeleton({ count = 30, row }) {
  return (
    <LoadingRegion>
      <div className={row ? "manga-row" : "manga-grid"}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i}>
            <Skeleton className="cover-ratio" />
            <Skeleton className="mt-3 h-4 w-11/12" />
            <Skeleton className="mt-2.5 h-4 w-2/3" />
            <Skeleton className="mt-2.5 h-3 w-1/2" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function HeroSkeleton() {
  return (
    <LoadingRegion className="dark bg-gray-950">
      <Skeleton className="h-[128vw] max-h-[78svh] rounded-none sm:hidden" />
      <div className="hero-height gutter hidden items-center gap-6 sm:flex lg:gap-8 xl:gap-10">
        <Skeleton className="cover-ratio w-44 flex-none lg:w-50 xl:w-60 2xl:w-66" />
        <div className="w-full max-w-lg space-y-4">
          <Skeleton className="h-8 w-11/12 xl:h-12" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>
    </LoadingRegion>
  );
}
