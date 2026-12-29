"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import VideoThumbnail from "./VideoThumbnail";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { resultLabel } from "@/lib/search-utils";
import { useSearchIndex } from "./useSearchIndex";

export default function SearchPopup({ close }: { close: () => void }) {
  const router = useRouter();
  const index = useSearchIndex();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  const query = text.trim();
  const items = index ? (query ? index.search(query, { limit: 3 }) : index.popular) : [];

  function navigate(href: string) {
    close();
    router.push(href);
  }

  return (
    <form role="search" className="sh-panel absolute inset-x-3 top-full z-50 mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto p-3 sm:inset-x-auto sm:-right-9 sm:mt-6 sm:w-96"
      onSubmit={event => {
        event.preventDefault();
        if (query) navigate(`/search?q=${encodeURIComponent(query)}`);
      }}>
      <div className="flex gap-2">
        <div className="sh-field flex h-11 min-w-0 flex-1 items-center rounded-lg border border-sh-line bg-sh-page pl-3 pr-1 focus-within:border-purple-500">
        <input ref={input} autoFocus type="text" enterKeyHint="search" aria-label="Szukaj filmów i seriali" placeholder="Szukaj filmów i seriali"
          className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-sh-muted"
          value={text} onChange={event => { setText(event.target.value); setActive(-1); }}
          role="combobox" aria-expanded={items.length > 0} aria-controls="quick-results"
          aria-activedescendant={active >= 0 ? `quick-${active}` : undefined}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter" && items[active]) {
              event.preventDefault();
              navigate(items[active].href);
            }
            if (!items.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            const next = (Math.max(active, step === 1 ? -1 : 0) + step + items.length) % items.length;
            setActive(next);
            document.getElementById(`quick-${next}`)?.scrollIntoView({ block: "nearest" });
          }} />
        {text && (
          <button type="button" aria-label="Wyczyść wyszukiwanie"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text"
            onClick={() => {
              setText("");
              setActive(-1);
              input.current?.focus();
            }}>
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        </div>
        {query && items.length > 0 && (
          <button type="submit" className="sh-primary px-3">Szukaj</button>
        )}
      </div>
      <div className="mt-3 px-2 text-xs text-sh-muted wrap-anywhere" role="status">
        {index === undefined ? "Ładowanie…" : index === null ? "Nie udało się pobrać filmów." :
          !query ? "Popularne filmy" : !items.length ? `Nie znaleziono wyników dla „${query}”` : null}
      </div>
      <div id="quick-results" role="listbox" aria-label="Wyniki wyszukiwania">
        {items.map((item, i) => {
          const label = resultLabel(item);
          return (
          <Link key={item.href} id={`quick-${i}`} href={item.href} role="option" aria-selected={active === i}
            onClick={close} className="flex items-center gap-3 rounded-lg p-2 hover:bg-sh-hover aria-selected:bg-sh-hover aria-selected:inset-ring aria-selected:inset-ring-sh-secondary">
            <VideoThumbnail src={item.video.thumbnail_url} alt={item.title} size="sm" showPlayOnHover={false} className="w-20 shrink-0 rounded" />
            <span className="min-w-0 text-sm font-medium">
              <span className="block truncate">{item.title}</span>
              {label && <span className="block truncate text-xs font-normal tabular-nums text-sh-muted">{label}</span>}
            </span>
          </Link>
          );
        })}
      </div>
    </form>
  );
}