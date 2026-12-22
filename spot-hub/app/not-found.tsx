import Link from "next/link";
import { Film, House } from "lucide-react";
import Navbar from "../components/Navbar";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-neutral-950 font-sans text-white">
      <Navbar />
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-neutral-900 bg-radial-[at_50%_0%] from-purple-500/15 to-transparent to-65% px-5 py-8 text-center shadow-2xl sm:p-12">
          <p className="text-7xl font-black tracking-tight text-purple-500 sm:text-9xl">
            404
          </p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
            Nie znaleziono strony
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-pretty leading-relaxed text-neutral-300">
            Ten adres nie istnieje albo film został przeniesiony lub usunięty.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 text-sm font-semibold sm:flex-row">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-500 px-5 py-3 text-neutral-950 transition-colors hover:bg-purple-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400"
            >
              <House className="size-5" aria-hidden="true" />
              Strona główna
            </Link>
            <Link
              href="/wszystkie-filmy"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-neutral-800 px-5 py-3 transition-colors hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400"
            >
              <Film className="size-5" aria-hidden="true" />
              Wszystkie filmy
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}