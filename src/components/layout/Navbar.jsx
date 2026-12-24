import { useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Heart, House, Menu, Moon, Search, Sun } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  buttonVariants,
  cn,
} from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { useScrolled } from "@/hooks/useScrolled";
import { IconButton } from "@/packages/common";
import LanguageToggle from "./LanguageToggle";

const LINKS = [
  { to: "/", key: "home" },
  { to: "/doujin", key: "doujin" },
  { to: "/completed", key: "completed" },
  { to: "/favorites", key: "library" },
];
const CATEGORIES = ["manga", "manhwa", "manhua"];

// These pages start with a dark header the navbar can lie on
const HAS_HERO = /^\/($|popular$|new$|doujin$|completed$|category\/|manga\/)/;

const navItemClass = (isActive) =>
  cn(
    buttonVariants({ variant: "ghost" }),
    "relative h-9 px-3.5 text-[15px] font-medium text-foreground/75 hover:bg-transparent hover:text-foreground",
    isActive && "text-foreground"
  );

const tabClass = (isActive) =>
  cn(
    "flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-medium text-muted-foreground transition-colors",
    isActive && "text-foreground [&>svg]:text-brand"
  );

// Position of the active link, so one highlight can slide between the links
function useActiveMark(pathname) {
  const navRef = useRef(null);
  const [mark, setMark] = useState(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const measure = () => {
      const el = nav.querySelector('[aria-current="page"], [data-current="true"]');
      setMark(el ? { width: el.offsetWidth, transform: `translateX(${el.offsetLeft}px)` } : null);
    };
    measure();
    // Link widths change with the language and when the font loads
    const observer = new ResizeObserver(measure);
    for (const link of nav.children) observer.observe(link);
    return () => observer.disconnect();
  }, [pathname]);

  return [navRef, mark];
}

export default function Navbar({ openSearch, isDarkMode, toggleDarkMode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const scrolled = useScrolled();
  const [navRef, mark] = useActiveMark(pathname);

  const hasHero = HAS_HERO.test(pathname);
  const overlay = hasHero && !scrolled;
  const inCategory = CATEGORIES.some((c) => pathname === `/category/${c}`);

  const mobileLink = (to, key) => (
    <NavLink
      key={to}
      to={to}
      end
      onClick={() => setIsMenuOpen(false)}
      className={({ isActive }) =>
        cn(
          buttonVariants({ variant: "ghost" }),
          "h-12 w-full justify-start px-3 text-base font-normal",
          isActive && "bg-secondary font-semibold"
        )
      }
    >
      {t(key)}
    </NavLink>
  );

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 h-14 border-b text-foreground transition-colors duration-200 lg:h-16",
          hasHero && "-mb-14 lg:-mb-16",
          overlay ? "dark border-transparent bg-transparent" : "bg-background"
        )}
      >
        <div className="gutter flex h-full items-center justify-between gap-1 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-5">
          <Link to="/" className="flex flex-none items-center gap-2 justify-self-start rounded text-xl font-bold tracking-tight sm:text-[22px]">
            <img src="/logo.svg" alt="" className="size-8 rounded-md" />
            Sealnex
          </Link>

          <nav ref={navRef} className="relative hidden items-center lg:flex">
            {mark && (
              <span
                aria-hidden="true"
                style={mark}
                className="absolute inset-y-0 left-0 rounded-md bg-foreground/10 transition-[transform,width] duration-300 ease-out"
              />
            )}
            {LINKS.map(({ to, key }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => navItemClass(isActive)}>
                {t(key)}
              </NavLink>
            ))}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger data-current={inCategory} className={cn(navItemClass(inCategory), "group gap-1")}>
                {t("categories")}
                <ChevronDown className="transition-transform duration-150 group-data-[state=open]:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                {CATEGORIES.map((id) => (
                  <DropdownMenuItem key={id} asChild>
                    <Link to={`/category/${id}`} className={cn(pathname === `/category/${id}` && "bg-accent font-semibold")}>
                      {t(id)}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="flex min-w-0 items-center gap-0.5 lg:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={openSearch}
              className={cn(
                "mr-1 hidden max-w-64 min-w-0 flex-1 shrink justify-start px-3 font-normal text-foreground/75 lg:flex",
                overlay && "bg-white/12 text-white/90 hover:bg-white/20"
              )}
            >
              <Search />
              <span className="truncate">{t("searchPlaceholder")}</span>
              <kbd className="ml-auto hidden font-sans text-xs opacity-80 xl:inline">Ctrl K</kbd>
            </Button>
            <LanguageToggle />
            <IconButton label={t(isDarkMode ? "lightMode" : "darkMode")} onClick={toggleDarkMode}>
              {isDarkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </IconButton>
          </div>
        </div>
      </header>

      {/* Phones and tablets: main places within reach of the thumb */}
      <nav className="gutter fixed inset-x-0 bottom-0 z-40 flex border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
        <NavLink to="/" end className={({ isActive }) => tabClass(isActive)}>
          <House className="size-5" />
          {t("home")}
        </NavLink>
        <button type="button" onClick={openSearch} className={tabClass(false)}>
          <Search className="size-5" />
          {t("search")}
        </button>
        <NavLink to="/favorites" className={({ isActive }) => tabClass(isActive)}>
          <Heart className="size-5" />
          {t("library")}
        </NavLink>
        <button type="button" onClick={() => setIsMenuOpen(true)} aria-expanded={isMenuOpen} className={tabClass(false)}>
          <Menu className="size-5" />
          {t("menu")}
        </button>
      </nav>

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent className="gap-0 overflow-y-auto lg:hidden">
          <SheetHeader className="h-14 justify-center px-6 py-0">
            <SheetTitle>{t("menu")}</SheetTitle>
            <SheetDescription className="sr-only">{t("browse")}</SheetDescription>
          </SheetHeader>
          <nav className="px-3 pb-6">
            {LINKS.map(({ to, key }) => mobileLink(to, key))}
            <p className="mt-4 mb-1 border-t px-3 pt-5 text-[13px] text-muted-foreground">{t("categories")}</p>
            {CATEGORIES.map((id) => mobileLink(`/category/${id}`, id))}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
