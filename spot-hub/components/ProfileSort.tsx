"use client";

import { useRef } from "react";
import { ArrowDownUp, Check } from "lucide-react";
import { feedback, icon, secondary } from "./ProfilePageUI";

export default function ProfileSort<T extends string>({ options, value, open, onOpen, onSelect }: {
  options: { value: T; label: string }[];
  value: T;
  open: boolean;
  onOpen: (open: boolean) => void;
  onSelect: (value: T) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    onOpen(false);
    trigger.current?.focus();
  }
  return (
    <div onKeyDown={(event) => {
      if (open && event.key === "Escape") close();
    }} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onOpen(false);
    }}>
      <button ref={trigger} type="button" className={secondary} aria-expanded={open} onClick={() => onOpen(!open)}>
        <ArrowDownUp {...icon} />
        Sortuj
      </button>
      {open && (
        <div className="sh-panel absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] p-2">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === value}
              onClick={() => {
                onSelect(option.value);
                close();
              }}
              className={`sh-menu-row cursor-pointer justify-between text-left focus-visible:inset-ring focus-visible:inset-ring-sh-secondary focus-visible:outline-none aria-pressed:bg-sh-hover aria-pressed:text-sh-text ${feedback}`}
            >
              {option.label}
              {option.value === value && <Check {...icon} className="shrink-0 text-purple-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}