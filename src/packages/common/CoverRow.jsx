import { Skeleton } from "@/packages/ui";
import Cover from "./Cover";
import { LoadingRegion } from "./Skeletons";

// Contents of a row: a small cover, the title and a line or two below it
export function CoverRow({ src, title, children }) {
  return (
    <>
      <span className="cover-ratio w-14 flex-none overflow-hidden rounded-sm bg-skeleton">
        <Cover key={src} src={src} loading="lazy" />
      </span>
      <span className="min-w-0 text-[13px] text-muted-foreground">
        <span className="line-clamp-2 text-[15px] leading-normal font-medium break-words text-foreground">{title}</span>
        {children}
      </span>
    </>
  );
}

export function CoverRowSkeletons({ count, className }) {
  return (
    <LoadingRegion>
      <div className={className}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex items-center gap-4 py-2">
            <Skeleton className="cover-ratio w-14 flex-none rounded-sm" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
