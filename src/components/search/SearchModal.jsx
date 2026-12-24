import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { Button, Command, CommandInput, CommandList, Dialog, DialogContent, DialogTitle } from "@/packages/ui";
import { IconButton } from "@/packages/common";
import SearchResults from "./SearchResults";
import SearchSuggestions from "./SearchSuggestions";
import { useLanguage } from "@/contexts/LanguageContext";
import { clearSearchHistory, recordSearch } from "@/utils/searchHistory";

const DEBOUNCE = 400;

// The part of the screen left above the on-screen keyboard, which 100dvh ignores
function useVisibleArea() {
  const [area, setArea] = useState({});
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () =>
      setArea({ "--visible-top": `${viewport.offsetTop}px`, "--visible-height": `${viewport.height}px` });
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return area;
}

function SearchPanel({ text, setText, onClose }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const term = text.trim();
  const [query, setQuery] = useState(term);
  const [active, setActive] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(term), term ? DEBOUNCE : 0);
    return () => clearTimeout(timer);
  }, [term]);

  const openManga = (id) => {
    if (term) recordSearch(term);
    setText("");
    onClose();
    navigate(`/manga/${id}`);
  };

  const onInputKeyDown = (e) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing || !term) return;
    recordSearch(term);
    // Still typing: search right away instead of opening a result of the previous term
    if (term !== query) {
      e.preventDefault();
      setQuery(term);
    }
  };

  return (
    <Command
      shouldFilter={false}
      vimBindings={false}
      label={t("searchPlaceholder")}
      value={active}
      onValueChange={setActive}
      className="min-h-0 flex-1 rounded-[inherit] bg-transparent"
    >
      <div className="relative flex-none">
        <CommandInput
          ref={inputRef}
          value={text}
          onValueChange={setText}
          onKeyDown={onInputKeyDown}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          autoCapitalize="off"
          className="pr-24"
        />
        <div className="absolute inset-y-0 right-2 flex items-center" onKeyDown={(e) => e.stopPropagation()}>
          {text && (
            <Button
              type="button"
              variant="ghost"
              className="px-2 text-[13px] font-normal text-muted-foreground"
              onClick={() => {
                setText("");
                inputRef.current.focus();
              }}
            >
              {t("clear")}
            </Button>
          )}
          <IconButton label={t("close")} onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
      </div>

      <CommandList className="max-h-none min-h-0 flex-1 overscroll-contain sm:max-h-[min(60vh,36rem)]">
        {term ? (
          <SearchResults term={term} query={query} onSelect={openManga} onReady={setActive} />
        ) : (
          <SearchSuggestions
            onClear={() => {
              clearSearchHistory();
              inputRef.current.focus();
            }}
            onSearch={(value) => {
              setText(value);
              setQuery(value);
              recordSearch(value);
            }}
            onSelect={openManga}
          />
        )}
      </CommandList>
    </Command>
  );
}

export default function SearchModal({ isOpen, onClose }) {
  const { t } = useLanguage();
  const [openedByKey, setOpenedByKey] = useState(false);
  const [text, setText] = useState("");
  const visibleArea = useVisibleArea();

  const close = () => {
    setOpenedByKey(false);
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      e.preventDefault(); // the browser's own search shortcut
      setOpenedByKey(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog open={isOpen || openedByKey} onOpenChange={(next) => !next && close()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        style={visibleArea}
        className="top-[var(--visible-top,0px)] flex h-[var(--visible-height,100dvh)] max-w-none translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:top-[10vh] sm:h-auto sm:max-w-2xl sm:rounded-lg sm:border"
      >
        <DialogTitle className="sr-only">{t("searchPlaceholder")}</DialogTitle>
        <SearchPanel text={text} setText={setText} onClose={close} />
      </DialogContent>
    </Dialog>
  );
}
