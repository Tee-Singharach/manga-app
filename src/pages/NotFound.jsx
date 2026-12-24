import { Link } from "react-router-dom";
import { Button } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="gutter flex min-h-[70vh] flex-col justify-center">
      <img src="/logo.svg" alt="" className="mb-8 size-28 animate-bob rounded-2xl" />
      <p className="text-[clamp(7rem,28vw,18rem)] leading-[0.8] font-bold tracking-tighter" aria-hidden="true">404</p>
      <h1 className="page-title mt-8">{t("pageNotFound")}</h1>
      <p className="mt-1 text-muted-foreground">{t("pageNotFoundNote")}</p>
      <Button asChild size="lg" className="mt-6 w-fit">
        <Link to="/">{t("backHome")}</Link>
      </Button>
    </div>
  );
}
