import { CircleAlert } from "lucide-react";
import { Alert, AlertTitle, Button, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";

export default function ErrorNotice({ onRetry, className }) {
  const { t } = useLanguage();
  return (
    <Alert variant="destructive" className={cn("items-center", className)}>
      <CircleAlert className="translate-y-0!" />
      <div className="col-start-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <AlertTitle className="line-clamp-none">{t("loadFailed")}</AlertTitle>
        {onRetry && (
          <Button type="button" variant="outline" className="text-foreground" onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
      </div>
    </Alert>
  );
}
