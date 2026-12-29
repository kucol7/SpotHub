import { Suspense } from "react";
import { GameSkeleton } from "@/components/LoadingSkeletons";
import Link from "next/link";
import { Lock } from "lucide-react";
import Navbar from "../../../components/Navbar";
import { createClient } from "../../../lib/supabase/server";
import Game from "./Game";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary";

export const metadata = { title: "Spotle" };

async function Session() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return (
    <section className="sh-panel m-auto w-[min(24rem,92vw)] p-6 text-center">
      <Lock size={18} strokeWidth={1.5} className="mx-auto mb-4 text-sh-muted" />
      <h1 className="text-4xl font-medium md:text-5xl">Spotle</h1>
      <p className="my-4 text-sm text-sh-secondary">Zaloguj się, aby zagrać w Spotle i trafić do rankingu SpotHub.</p>
      <Link className={`${feedback} block sh-primary px-4 py-2`} href="/login?next=/games/spotle">Zaloguj się</Link>
      <Link className={`${feedback} mt-3 block rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover`} href="/register">Zarejestruj się</Link>
    </section>
  );
  const { data, error } = await db.rpc("spotle_state");
  if (error || !data) return <p className="m-auto p-6">Nie udało się pobrać gry Spotle. <a className={`${feedback} text-purple-400 hover:underline`} href="/games/spotle">Spróbuj ponownie</a></p>;
  return <Game key={`${user.id}:${data.date}:${data.guesses.length}`} initial={data} />;
}

export default function Page() {
  return <div className="min-h-dvh bg-sh-page font-sans text-sh-text antialiased">
    <Navbar />
    <main className="flex min-h-[calc(100dvh-73px)] flex-col-reverse lg:flex-row">
      <Suspense fallback={<GameSkeleton game="spotle" />}><Session /></Suspense>
    </main>
  </div>;
}