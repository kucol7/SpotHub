import Link from "next/link";
import { Film, House } from "lucide-react";
import Navbar from "../components/Navbar";
import { icon, primary, secondary } from "@/components/ProfilePageUI";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-sh-page text-sh-text">
      <Navbar />
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-xl text-center">
          <p className="text-6xl font-medium tabular-nums text-purple-500 sm:text-7xl">
            404
          </p>
          <h1 className="mt-4 text-2xl font-medium sm:text-3xl">
            Nie znaleziono strony
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-base leading-relaxed text-pretty text-sh-secondary">
            Ten adres nie istnieje albo film został przeniesiony lub usunięty.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className={`hover:bg-purple-400 ${primary}`}
            >
              <House {...icon} />
              Strona główna
            </Link>
            <Link
              href="/all"
              className={secondary}
            >
              <Film {...icon} />
              Wszystkie filmy
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}