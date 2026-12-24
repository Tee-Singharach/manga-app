import { MangaCard } from "@/packages/common";

// The most followed titles, numbered in the order given
export default function Ranking({ items }) {
  return (
    <ol className="manga-row">
      {items.map((manga, i) => (
        <li key={manga.id} className="min-w-0 animate-fade-up" style={{ animationDelay: `${i * 30}ms` }}>
          <MangaCard manga={manga} rank={i + 1} />
        </li>
      ))}
    </ol>
  );
}
