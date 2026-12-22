"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, Search, X } from "lucide-react";
import { resultLabel } from "@/lib/search";
import { useSearchIndex } from "./useSearchIndex";

export default function NavbarSearch() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="flex sm:relative">
      <button ref={trigger} type="button" aria-label="Wyszukaj" aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="cursor-pointer text-neutral-400 transition hover:text-white aria-expanded:text-[#cb6ce6]">
        <Search className="h-5 w-5" />
      </button>
      {open && <SearchPopup close={() => setOpen(false)} />}
    </div>
  );
}

function SearchPopup({ close }: { close: () => void }) {
  const router = useRouter();
  const index = useSearchIndex();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  const query = text.trim();
  const items = index ? (query ? index.search(query).slice(0, 3) : index.popular) : [];

  function navigate(href: string) {
    close();
    router.push(href);
  }

  return (
    <form role="search" className="absolute inset-x-3 top-full z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border border-zinc-800 bg-neutral-900 p-3 text-white shadow-xl sm:inset-x-auto sm:-right-12 sm:mt-5 sm:w-96"
      onSubmit={event => {
        event.preventDefault();
        if (query) navigate(`/search?q=${encodeURIComponent(query)}`);
      }}>
      <div className="flex gap-2">
        <div className="flex min-w-0 flex-1 items-center rounded-lg border border-neutral-700 bg-neutral-950 pl-3 pr-1 focus-within:border-[#cb6ce6]">
        <input ref={input} autoFocus type="text" enterKeyHint="search" aria-label="Szukaj filmów i seriali" placeholder="Szukaj filmów i seriali"
          className="min-w-0 flex-1 bg-transparent py-2 outline-none"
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
            className="shrink-0 rounded-md p-2 text-neutral-400 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-neutral-400"
            onClick={() => {
              setText("");
              setActive(-1);
              input.current?.focus();
            }}>
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        </div>
        {query && items.length > 0 && (
          <button type="submit" className="rounded-lg bg-[#cb6ce6] px-3 text-sm font-bold text-neutral-950 hover:brightness-110">Szukaj</button>
        )}
      </div>
      <div className="mt-3 px-2 text-sm text-neutral-400 wrap-anywhere" role="status">
        {index === undefined ? "Ładowanie…" : index === null ? "Nie udało się pobrać filmów." :
          !query ? "Popularne filmy" : !items.length ? `Nie znaleziono wyników dla „${query}”` : null}
      </div>
      <div id="quick-results" role="listbox" aria-label="Wyniki wyszukiwania">
        {items.map((item, i) => {
          const label = resultLabel(item);
          return (
          <Link key={item.href} id={`quick-${i}`} href={item.href} role="option" aria-selected={active === i}
            onClick={close} className="flex items-center gap-3 rounded-lg p-2 hover:bg-neutral-800 aria-selected:bg-[#cb6ce6]/15 aria-selected:text-[#cb6ce6]">
            <span className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded bg-neutral-800">
              {item.video.thumbnail_url ? <Image unoptimized width={80} height={48} src={item.video.thumbnail_url} alt="" className="size-full object-cover" /> : <Film />}
            </span>
            <span className="min-w-0 text-sm font-semibold">
              <span className="block truncate">{item.title}</span>
              {label && <span className="block truncate text-xs font-normal text-neutral-400">{label}</span>}
            </span>
          </Link>
          );
        })}
      </div>
    </form>
  );
}