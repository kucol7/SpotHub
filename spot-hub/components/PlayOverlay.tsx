import { Play } from "lucide-react";

export default function PlayOverlay() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 invisible grid place-items-center rounded-lg bg-black/45 group-hover:visible group-focus-visible:visible">
      <span className="grid size-12 place-items-center rounded-full bg-purple-500 text-white">
        <Play size={18} strokeWidth={1.5} className="fill-current" />
      </span>
    </span>
  );
}