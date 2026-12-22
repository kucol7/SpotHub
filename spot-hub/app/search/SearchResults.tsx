"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, Play, Search, X } from "lucide-react";
import { useSearchIndex } from "@/components/useSearchIndex";
import StarRating from "@/components/StarRating";
import WatchlistButton from "@/components/WatchlistButton";
import { resultLabel, type SearchResult } from "@/lib/search";
import { createClient } from "@/lib/supabase/client";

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
      <header className="mb-12">
        <form role="search" className="flex gap-3" onSubmit={event => {
          event.preventDefault();
          update(text.trim());
        }}>
          <div className="flex min-w-0 flex-1 items-center rounded-xl border border-neutral-800 bg-neutral-900 pl-4 pr-2 focus-within:border-[#cb6ce6]">
            <label className="flex min-w-0 flex-1 items-center gap-3">
              <Search className="size-5 shrink-0 text-neutral-400" />
              <input ref={input} type="text" enterKeyHint="search" aria-label="Szukaj filmów i seriali" placeholder="Szukaj filmów i seriali"
                value={text} onChange={event => update(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-4 text-lg outline-none" />
            </label>
            {text && (
              <button type="button" aria-label="Wyczyść wyszukiwanie"
                className="shrink-0 rounded-md p-2 text-neutral-400 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-neutral-400"
                onClick={() => {
                  update("");
                  input.current?.focus();
                }}>
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="submit" className="rounded-xl bg-[#cb6ce6] px-4 font-bold text-neutral-950 hover:brightness-110 md:px-8">Szukaj</button>
        </form>
      </header>
      {text.trim() ? <Matches query={text.trim()} /> : (
        <p className="text-neutral-400">Wpisz frazę, aby znaleźć film lub serial.</p>
      )}
    </>
  );
}

function Matches({ query }: { query: string }) {
  const index = useSearchIndex();
  const results = useMemo(() => index?.search(query) ?? [], [index, query]);
  const [ratings, setRatings] = useState(new Map<string, number>());

  useEffect(() => {
    if (!index) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const ids = results.flatMap(item => item.type === "video" ? [item.video.id] : []);
      const supabase = createClient();
      for (let i = 0; i < ids.length && !controller.signal.aborted; i += 100) {
        const { data } = await supabase.from("videos").select("id, reviews(rating)")
          .in("id", ids.slice(i, i + 100)).abortSignal(controller.signal);
        if (!data || controller.signal.aborted) return;
        setRatings(previous => {
          const next = new Map(previous);
          const rows: { id: string; reviews: { rating: number | null }[] }[] = data;
          for (const { id, reviews } of rows) {
            const total = reviews.reduce((sum, review) => sum + (review.rating ?? 0), 0);
            next.set(id, total / (reviews.length || 1));
          }
          return next;
        });
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [index, results]);

  if (!index || !results.length) return (
    <p role="status" className="text-neutral-400 wrap-anywhere">
      {index === undefined ? "Ładowanie…" : index === null ? "Nie udało się pobrać filmów." : `Nie znaleziono wyników dla „${query}”`}
    </p>
  );

  return (
    <div className="flex flex-col gap-6">
      {results.map(item => <ResultCard key={item.href} item={item} rating={ratings.get(item.video.id)} />)}
    </div>
  );
}

function ResultCard({ item, rating }: { item: SearchResult; rating?: number }) {
  const { video, title } = item;
  const label = resultLabel(item);
  const cardTitle = item.type === "video" && label ? `${label} - ${title}` : title;
  const description = item.type === "series" ? item.description : video.description;
  return (
    <Link href={item.href} className="group flex flex-col gap-6 rounded-xl border border-transparent p-4 transition-all duration-300 hover:border-white/5 hover:bg-neutral-900/50 md:flex-row">
      <div className="w-full shrink-0 md:w-80">
        <div className="relative aspect-video overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
          {video.thumbnail_url ? (
            <Image unoptimized fill src={video.thumbnail_url} alt={cardTitle} className="object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-900/20 to-neutral-800">
              <Play className="h-16 w-16 text-purple-500 opacity-50" />
            </div>
          )}
        </div>
        <div className="mt-1 flex items-center gap-4 text-xs text-neutral-400">
          {item.type === "series" ? <span className="text-[#cb6ce6]">{label}</span> : (
            <>
              {rating !== undefined && (
                <span className="flex items-center gap-1.5">
                  <StarRating value={rating} size="sm" />
                  <span className="font-medium">{rating.toFixed(1)}</span>
                </span>
              )}
              <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {video.views_count ?? 0}</span>
              <WatchlistButton videoId={video.id} variant="card" />
            </>
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-start py-2 wrap-anywhere">
        <h3 className="mb-3 text-2xl font-bold text-white transition-colors group-hover:text-purple-400">
          {cardTitle}
        </h3>
        {description && <p className="line-clamp-3 max-w-xl text-base leading-relaxed text-neutral-400">{description}</p>}
      </div>
    </Link>
  );
}