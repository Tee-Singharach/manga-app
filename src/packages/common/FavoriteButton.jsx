import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button, cn } from "@/packages/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import IconButton from "./IconButton";
import { useFavorites, isFavorite } from "@/utils/favorites";

// `iconOnly` is the small version on covers. With a mouse it appears on hover; on touch it always shows.
export default function FavoriteButton({ id, iconOnly = false, className }) {
  const { favorites, toggleFavorite } = useFavorites();
  const { t } = useLanguage();
  const [justAdded, setJustAdded] = useState(false);
  const saved = isFavorite(favorites, id);
  const label = t(saved ? "removeFromLibrary" : "addToLibrary");

  const handleClick = () => {
    setJustAdded(!saved);
    const undo = toggleFavorite(id);
    // One id, so quick repeated clicks replace the message instead of stacking
    toast(t(saved ? "removedFromLibrary" : "addedToLibrary"), {
      id: "library",
      action: saved ? { label: t("undo"), onClick: undo } : undefined,
    });
  };

  const heart = (
    <Heart
      className={cn(iconOnly && "size-5", saved && justAdded && "animate-heart-pop")}
      fill={saved ? "currentColor" : "none"}
    />
  );

  if (iconOnly) {
    return (
      <IconButton
        label={label}
        variant="overlay"
        onClick={handleClick}
        className={cn(
          "dark border-0 bg-black/75 hover:bg-black/90",
          !saved && "[@media(hover:hover)]:not-focus-visible:not-group-hover:opacity-0",
          className
        )}
      >
        {heart}
      </IconButton>
    );
  }

  return (
    <Button type="button" variant="overlay" size="lg" onClick={handleClick} className={className}>
      {heart}
      {label}
    </Button>
  );
}
