import { useEffect, useRef, useState } from "react";
import { getGeneralManga } from "@/api/mangadex";
import { ErrorNotice, GridSkeleton, HeroSkeleton, MangaGrid, Pagination } from "@/packages/common";
import ContinueReading from "@/components/home/ContinueReading";
import FeaturedCarousel from "@/components/home/FeaturedCarousel";
import Ranking from "@/components/home/Ranking";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Home() {
  const { t } = useLanguage();
  const [topManga, setTopManga] = useState([]);
  const [latestManga, setLatestManga] = useState([]);
  const [loadingTop, setLoadingTop] = useState(true);
  const [loadingLatest, setLoadingLatest] = useState(true);
  const [error, setError] = useState("");
  const PAGE_SIZE = 30;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function fetchTop() {
      try {
        setLoadingTop(true);
        setError("");
        const data = await getGeneralManga({ limit: 6, order: { followedCount: "desc" } });
        if (!cancelled) setTopManga(data);
      } catch {
        if (!cancelled) setError("loadFailed");
      } finally {
        if (!cancelled) setLoadingTop(false);
      }
    }
    fetchTop();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchLatest() {
      try {
        setLoadingLatest(true);
        const data = await getGeneralManga({
          limit: PAGE_SIZE,
          offset: (currentPage - 1) * PAGE_SIZE,
          order: { updatedAt: "desc" },
        });
        if (!cancelled) setLatestManga(data);
      } catch {
        if (!cancelled) setError("loadFailed");
      } finally {
        if (!cancelled) setLoadingLatest(false);
      }
    }
    fetchLatest();
    return () => {
      cancelled = true;
    };
  }, [currentPage]);

  // Return to the start of the list when the page changes, not on first load
  const latestRef = useRef(null);
  const shownPageRef = useRef(1);
  useEffect(() => {
    if (loadingLatest || shownPageRef.current === currentPage) return;
    shownPageRef.current = currentPage;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    latestRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }, [loadingLatest, currentPage]);

  return (
    <div className="min-h-screen">
      <section>
        {loadingTop ? (
          <HeroSkeleton />
        ) : (
          <FeaturedCarousel items={topManga.slice(0, 5)} />
        )}
      </section>
      <div className="gutter space-y-10 pt-9 lg:space-y-16 lg:pt-12">
        {error && <ErrorNotice />}

        <ContinueReading />

        <section>
          <h2 className="page-title mb-5 lg:mb-6">{t("popular")}</h2>
          {loadingTop ? (
            <GridSkeleton count={6} row />
          ) : (
            <Ranking items={topManga} />
          )}
        </section>

        <section ref={latestRef} className="scroll-mt-20">
          <h2 className="page-title mb-5 lg:mb-6">{t("latest")}</h2>
          {loadingLatest ? (
            <GridSkeleton count={PAGE_SIZE} />
          ) : (
            <MangaGrid items={latestManga} />
          )}

          <Pagination
            page={currentPage}
            hasNext={latestManga.length === PAGE_SIZE}
            disabled={loadingLatest}
            onChange={setCurrentPage}
          />
        </section>
      </div>
    </div>
  );
}
