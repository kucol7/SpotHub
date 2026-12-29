import { Suspense } from "react";
import { GameSkeleton } from "@/components/LoadingSkeletons";
import Link from "next/link";
import { Lock } from "lucide-react";
import Navbar from "../../../components/Navbar";
import { createClient } from "../../../lib/supabase/server";
import Game from "./Game";

export const metadata = { title: "Spotle" };

async function Session() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return (
    <section className="m-auto max-w-sm rounded-3xl border border-zinc-800 bg-zinc-900/70 p-8 text-center shadow-xl">
      <Lock className="mx-auto mb-4 size-14 rounded-2xl bg-purple-600/15 p-3 text-purple-400" />
      <h1 className="text-3xl font-bold">Spotle</h1>
      <p className="my-5 text-zinc-300">Zaloguj się, aby zagrać w Spotle i trafić do rankingu SpotHub.</p>
      <Link className="block rounded-xl bg-purple-600 p-3 font-semibold hover:bg-purple-700" href="/login?next=/games/spotle">Zaloguj się</Link>
      <Link className="mt-3 block rounded-xl border border-zinc-700 p-3 hover:bg-zinc-800" href="/register">Zarejestruj się</Link>
    </section>
  );
  const { data, error } = await db.rpc("spotle_state");
  if (error || !data) return <p className="m-auto p-6">Nie udało się pobrać gry Spotle. <a className="text-purple-400" href="/games/spotle">Spróbuj ponownie</a></p>;
  return <Game key={`${user.id}:${data.date}:${data.guesses.length}`} initial={data} />;
}

export default function Page() {
  return <div className="min-h-dvh bg-zinc-950 text-white">
    <Navbar />
    <main className="flex min-h-[calc(100dvh-73px)] flex-col-reverse lg:flex-row">
      <Suspense fallback={<GameSkeleton />}><Session /></Suspense>
    </main>
  </div>;
}