import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import SearchResults from "./SearchResults";

export const metadata: Metadata = {
  title: "Wyszukiwarka",
  description: "Znajdź filmy i odcinki seriali w katalogu SpotHub.",
};

export default function SearchPage() {
  return (
    <div className="min-h-screen bg-sh-page font-sans text-sh-text antialiased">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<p className="rounded-xl border border-sh-line bg-sh-card p-6 text-center text-sm text-sh-secondary">Ładowanie…</p>}>
          <SearchResults />
        </Suspense>
      </main>
    </div>
  );
}