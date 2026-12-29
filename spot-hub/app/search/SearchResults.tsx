"use client";

import { useMemo, useRef, useState } from "react";
import CatalogRow from "@/components/CatalogRow";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useSearchIndex } from "@/components/useSearchIndex";
import { resultLabel, type SearchResult } from "@/lib/search-utils";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
const statusStyle = "rounded-xl border border-sh-line bg-sh-card p-6 text-center text-sm text-sh-secondary wrap-anywhere";

export default function SearchResults() {
  const query = useSearchParams().get("q") ?? "";
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(query);
  const [previous, setPrevious] = useState(query);
  if (previous !== query) {
    setPrevious(query);
    setText(query);
  }

  function update(value: string) {
    setText(value);
    window.history.replaceState(null, "", value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  return (
    <>
      <header className="mb-8">
        <form role="search" className="flex gap-3" onSubmit={event => {
          event.preventDefault();
          update(text.trim());
        }}>
          <div className={`flex h-11 min-w-0 flex-1 items-center rounded-lg border border-sh-line bg-sh-page pl-3 pr-1 focus-within:border-purple-500 ${feedback}`}>
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <Search size={18} strokeWidth={1.5} className="shrink-0 text-sh-muted" />
              <input ref={input} type="text" enterKeyHint="search" aria-label="Szukaj filmów i seriali" placeholder="Szukaj filmów i seriali"
                value={text} onChange={event => update(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-sh-muted" />
            </label>
            {text && (
              <button type="button" aria-label="Wyczyść wyszukiwanie"
                className={`grid size-10 shrink-0 place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text focus-visible:ring-2 focus-visible:ring-sh-secondary ${feedback}`}
                onClick={() => {
                  update("");
                  input.current?.focus();
                }}>
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="submit" className={`sh-primary h-11 px-4 py-2 ${feedback}`}>Szukaj</button>
        </form>
      </header>
      {text.trim() ? <Matches query={text.trim()} /> : (
        <p className={statusStyle}>Wpisz frazę, aby znaleźć film lub serial.</p>
      )}
    </>
  );
}

function Matches({ query }: { query: string }) {
  const index = useSearchIndex();
  const results = useMemo(() => index?.search(query) ?? [], [index, query]);
  if (!index || !results.length) return (
    <p role="status" className={statusStyle}>
      {index === undefined ? "Ładowanie…" : index === null ? "Nie udało się pobrać filmów." : `Nie znaleziono wyników dla „${query}”`}
    </p>
  );

  return (
    <div className="flex flex-col gap-4">
      {results.map(item => <ResultCard key={item.href} item={item} />)}
    </div>
  );
}

function ResultCard({ item }: { item: SearchResult }) {
  const rating = item.video.rating_count === 0 ? 0 : (item.video.average_rating ?? 0);
  const { video, title } = item;
  const label = resultLabel(item);
  const description = item.type === "series" ? item.description : video.description;
  return (
    <CatalogRow
      href={item.href}
      title={title}
      label={label}
      description={description}
      thumbnail={video.thumbnail_url}
      stats={item.type === "video" ? { id: video.id, rating, views: video.views_count ?? 0 } : undefined}
    />
  );
}