// "Chapter 5", or "Oneshot" when the chapter has no number
export const chapterName = (t, chapter) => (chapter ? t("chapterN", { n: chapter }) : t("oneshot"));

// Relative for the last week, then a short date
export function formatDate(value, language) {
  if (!value) return "";
  const date = new Date(value);
  const days = Math.max(Math.floor((Date.now() - date) / 86400000), 0);
  if (days < 7) {
    const text = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(-days, "day");
    return text[0].toLocaleUpperCase(language) + text.slice(1);
  }
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(language, { day: "numeric", month: "short", year: sameYear ? undefined : "numeric" });
}
