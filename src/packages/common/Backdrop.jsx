import { cn } from "@/packages/ui";

// Covers blurred into plain colour, darker on the left where the text is.
// The scrim is at least 55% (65% under text), which keeps white text above 4.5:1 even over a white cover.
// `fade` blends the bottom edge into the page.
export default function Backdrop({ covers, active = 0, fade = false }) {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-gray-950" aria-hidden="true">
      {covers.map((src, i) => (
        <img
          key={`${i}-${src}`}
          src={src}
          alt=""
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          className={cn(
            "absolute inset-0 size-full scale-150 object-cover blur-3xl saturate-150 transition-opacity duration-400",
            i !== active && "opacity-0"
          )}
        />
      ))}
      <div className="absolute inset-0 bg-black/65 lg:bg-transparent lg:bg-linear-to-r lg:from-black/75 lg:via-black/65 lg:to-black/55" />
      {fade && <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-page to-transparent lg:h-24" />}
    </div>
  );
}
