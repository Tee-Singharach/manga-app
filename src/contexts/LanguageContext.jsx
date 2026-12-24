import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANGUAGE, LANGUAGES, translate } from "@/i18n/translations";

const LanguageContext = createContext(null);
const STORAGE_KEY = "language";

function loadLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // storage unavailable
  }
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(loadLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // storage unavailable
    }
  }, [language]);

  const t = useCallback((key, vars) => translate(language, key, vars), [language]);

  const value = useMemo(
    () => ({
      language,
      changeLanguage: setLanguage,
      t,
      // MangaDex keeps most translated titles in altTitles
      getTitle: (manga) => {
        const { title = {}, altTitles = [] } = manga?.raw?.attributes || {};
        return title[language] || altTitles.find((a) => a[language])?.[language] || manga?.title || "";
      },
      getDescription: (manga) =>
        manga?.raw?.attributes?.description?.[language] || manga?.description || t("noDescription"),
    }),
    [language, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within a LanguageProvider");
  return context;
}
