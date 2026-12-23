import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Crown, Trophy, X, Zap } from "lucide-react";

type Player = { name: string | null; avatar: string | null; points: number; mine: boolean; position: number };
export type Stats = { personalBest: number; totalPoints: number; topBest: Player[]; topPoints: Player[]; bestPosition: number | null; pointsPosition: number | null };
const titles = { topBest: "Najlepsze wyniki", topPoints: "Ranking punktów", help: "Jak grać w Pytonga?" };
export type Panel = keyof typeof titles;

function Rows({ players }: { players: Player[] }) {
  if (!players.length) return <p className="py-4 text-sm text-zinc-400">Bądź pierwszą osobą w rankingu!</p>;
  return <ol className="space-y-1">
    {players.map(p => <li key={p.position} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm ${p.mine ? "bg-purple-500/15 text-purple-300" : ""}`}>
      <span className="min-w-4 text-xs tabular-nums text-zinc-400">{p.position}</span>
      <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-purple-500/20 font-bold text-purple-300">
        {p.name?.[0]?.toUpperCase() || "?"}
        {p.avatar && <Image unoptimized width={32} height={32} alt="" src={p.avatar} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" onError={e => e.currentTarget.hidden = true} />}
      </span>
      {p.name ? <Link prefetch={false} href={`/profile/${encodeURIComponent(p.name)}`} className="truncate hover:underline">{p.name}</Link> : "Gracz"}
      <strong className="ml-auto whitespace-nowrap tabular-nums">{p.points} pkt</strong>
    </li>)}
  </ol>;
}

export function Sidebar({ game, open, busy }: { game: Stats; open: (panel: Panel) => void; busy: boolean }) {
  return <aside className="divide-y divide-zinc-800 border-t border-zinc-800 bg-zinc-900/50 lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-r">
    <section className="p-5">
      <h2 className="mb-4 flex items-center gap-2 font-semibold"><Zap size={18} className="text-purple-400" />Twój wynik</h2>
      <div className="grid grid-cols-2 gap-3">
        {[game.personalBest, game.totalPoints].map((value,i) => <div key={i} className="rounded-xl border border-purple-400/15 bg-purple-600/5 p-3">
          <div className="text-xs text-zinc-400">{i ? "Punkty łącznie" : "Najlepszy wynik"}</div>
          <strong className="text-2xl text-purple-400">{value}</strong> <span className="text-xs">pkt</span>
        </div>)}
      </div>
    </section>
    {(["topBest", "topPoints"] as const).map(key => {
      const Icon = key === "topBest" ? Trophy : Crown;
      return <section key={key} className="p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Icon className="text-purple-400" size={18} />{titles[key]}</h2>
        <Rows players={game[key]} />
        <button disabled={busy} onClick={() => open(key)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-zinc-800 py-2 text-sm text-purple-400 hover:bg-zinc-800">Pokaż więcej <ChevronRight size={15} /></button>
      </section>;
    })}
  </aside>;
}

function Ranking({ panel }: { panel: "topBest" | "topPoints" }) {
  const [players, setPlayers] = useState<Player[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/games/pytong/leaderboard?scope=${panel === "topBest" ? "best" : "points"}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data: Stats = await response.json();
        if (!controller.signal.aborted) setPlayers(data[panel]);
      }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [panel]);
  if (error) return <p>Nie udało się pobrać rankingu Pytonga.</p>;
  if (!players) return <div aria-busy="true" className="h-8 rounded-xl bg-zinc-800 motion-safe:animate-pulse" />;
  return <>
    <p className="mb-3 text-purple-400">Twoje miejsce: {players.find(p => p.mine)?.position ?? "poza rankingiem"}</p>
    <div className="max-h-[55dvh] overflow-y-auto"><Rows players={players} /></div>
  </>;
}

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }} className="m-auto max-h-[90dvh] w-[min(94vw,440px)] rounded-3xl border border-zinc-800 bg-zinc-900 text-white shadow-2xl backdrop:bg-black/75">
    <div className="p-5"><header className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">{title}</h2><button aria-label="Zamknij" onClick={close} className="rounded-full p-1 hover:bg-zinc-800"><X /></button></header>{children}</div>
  </dialog>;
}

export function Modal({ panel, close }: { panel: Panel; close: () => void }) {
  return <Dialog title={titles[panel]} close={close}>
    {panel === "help" ? <div className="space-y-4 text-sm leading-6 text-zinc-300">
      <p>Zbieraj jabłka. Każde daje punkt, wydłuża węża i zwiększa tempo. Unikaj ścian i własnego ciała.</p>
      <p>Steruj strzałkami lub WASD. Na telefonie przesuwaj palcem po planszy albo użyj przycisków.</p>
      <p>Spacja lub P zatrzymuje i wznawia grę. Sesja wygasa po dwóch godzinach.</p>
    </div> : <Ranking panel={panel} />}
  </Dialog>;
}
