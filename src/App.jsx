import { BrowserRouter as Router, Link, Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Toaster, TooltipProvider } from "@/packages/ui";
import Navbar from "@/components/layout/Navbar";
import SearchModal from "@/components/search/SearchModal";
import Home from "@/pages/Home";
import { useLanguage } from "@/contexts/LanguageContext";

// Loaded when first opened
const CategoryPage = lazy(() => import("@/pages/CategoryPage"));
const MangaDetail = lazy(() => import("@/pages/MangaDetail"));
const ChapterReader = lazy(() => import("@/pages/ChapterReader"));
const DoujinPage = lazy(() => import("@/pages/DoujinPage"));
const CompletedPage = lazy(() => import("@/pages/CompletedPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const FavoritesPage = lazy(() => import("@/pages/FavoritesPage"));

const footerLinkClass =
  "inline-flex min-h-10 items-center rounded text-muted-foreground transition-colors hover:text-foreground";

function AppLayout({ children, openSearch, closeSearch, isSearchOpen, isDarkMode, toggleDarkMode }) {
  const location = useLocation();
  const { t } = useLanguage();
  const isChapterRoute = location.pathname.startsWith("/chapter/");
  const mainRef = useRef(null);

  // Restart the fade without remounting the page
  useLayoutEffect(() => {
    const main = mainRef.current;
    main.classList.remove("route-fade");
    void main.offsetWidth;
    main.classList.add("route-fade");
  }, [location.pathname]);

  return (
    <div className={isChapterRoute ? "dark min-h-screen bg-black text-white" : "min-h-screen pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0"}>
      {!isChapterRoute && (
        <>
          {/* Navbar */}
          <Navbar openSearch={openSearch} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />

          {/* Search Modal */}
          <SearchModal isOpen={isSearchOpen} onClose={closeSearch} />
        </>
      )}

      {/* Main Content */}
      <main ref={mainRef}>
        <Suspense fallback={<div className="min-h-dvh" />}>{children}</Suspense>
      </main>

      {!isChapterRoute && (
        /* Footer */
        <footer className="mt-14 border-t lg:mt-20">
          <div className="gutter flex flex-col gap-8 py-10 lg:flex-row lg:justify-between lg:py-14">
            <div className="max-w-md">
              <p className="flex items-center gap-2 text-xl font-bold tracking-tight">
                <img src="/logo.svg" alt="" className="size-8 rounded-md" />
                Sealnex
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("footerNote")}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-[15px] lg:gap-20">
              <div>
                <h2 className="mb-1 font-semibold">{t("browse")}</h2>
                <ul>
                  <li><Link to="/" className={footerLinkClass}>{t("home")}</Link></li>
                  <li><Link to="/favorites" className={footerLinkClass}>{t("myLibrary")}</Link></li>
                  <li><Link to="/completed" className={footerLinkClass}>{t("completedTitle")}</Link></li>
                  <li><Link to="/doujin" className={footerLinkClass}>{t("doujin")}</Link></li>
                </ul>
              </div>
              <div>
                <h2 className="mb-1 font-semibold">{t("categories")}</h2>
                <ul>
                  <li><Link to="/category/manga" className={footerLinkClass}>{t("manga")}</Link></li>
                  <li><Link to="/category/manhwa" className={footerLinkClass}>{t("manhwa")}</Link></li>
                  <li><Link to="/category/manhua" className={footerLinkClass}>{t("manhua")}</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="gutter flex flex-wrap justify-between gap-x-6 gap-y-1 pb-8 text-[13px] text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} Sealnex. All rights reserved.</p>
            <p>
              {t("dataCredit")}{" "}
              <a href="https://mangadex.org" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
                MangaDex
              </a>
            </p>
            <p>Solilnex X TeeMo</p>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const stored = window.localStorage.getItem("theme");
      if (stored === "dark") return true;
      if (stored === "light") return false;
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        return true;
      }
    } catch { /* storage unavailable */ }
    return false;
  });

  const openSearch = () => setIsSearchOpen(true);
  const closeSearch = () => setIsSearchOpen(false);
  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (isDarkMode) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
      // Browser toolbar on phones
      const page = getComputedStyle(root).getPropertyValue("--page").trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", page);
    }
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("theme", isDarkMode ? "dark" : "light");
      } catch { /* storage unavailable */ }
    }
  }, [isDarkMode]);

  return (
    <TooltipProvider>
      <Router>
        <AppLayout
          openSearch={openSearch}
          closeSearch={closeSearch}
          isSearchOpen={isSearchOpen}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/category/:category" element={<CategoryPage />} />
            <Route path="/manga/:id" element={<MangaDetail />} />
            <Route path="/chapter/:id" element={<ChapterReader />} />
            <Route path="/doujin" element={<DoujinPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/popular" element={<Home />} />
            <Route path="/new" element={<Home />} />
            <Route path="/completed" element={<CompletedPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppLayout>
      </Router>
      <Toaster theme={isDarkMode ? "dark" : "light"} position="bottom-center" offset={76} mobileOffset={{ bottom: 76 }} />
    </TooltipProvider>
  );
}
