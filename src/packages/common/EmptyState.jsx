import { cn } from "@/packages/ui";

// The Sealnex seal above a short message. Extra content (a button) goes in children.
export default function EmptyState({ text, children, className }) {
  return (
    <div className={cn("flex flex-col items-center py-16 text-center", className)}>
      <img src="/logo.svg" alt="" className="size-24 animate-bob rounded-2xl" />
      <p className="mt-5 text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
