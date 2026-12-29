"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";

const SearchPopup = dynamic(() => import("./SearchPopup"), { ssr: false });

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
        className="grid size-10 cursor-pointer place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text aria-expanded:bg-sh-hover aria-expanded:text-sh-text">
        <Search size={18} strokeWidth={1.5} />
      </button>
      {open && <SearchPopup close={() => setOpen(false)} />}
    </div>
  );
}
