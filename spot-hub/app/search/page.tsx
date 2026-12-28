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
    <div className="min-h-screen bg-neutral-950 font-sans text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        <Suspense fallback={<p>Ładowanie…</p>}>
          <SearchResults />
        </Suspense>
      </main>
    </div>
  );
}