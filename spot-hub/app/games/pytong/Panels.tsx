import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Crown, Trophy, X, Zap } from "lucide-react";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary";

type Player = { name: string | null; avatar: string | null; points: number; mine: boolean; position: number };
export type Stats = { personalBest: number; totalPoints: number; topBest: Player[]; topPoints: Player[]; bestPosition: number | null; pointsPosition: number | null };
const titles = { topBest: "Najlepsze wyniki", topPoints: "Ranking punktów", help: "Jak grać w Pytonga?" };
export type Panel = keyof typeof titles;

function Rows({ players }: { players: Player[] }) {
  if (!players.length) return <p className="py-4 text-sm text-sh-muted">Bądź pierwszą osobą w rankingu!</p>;
  return <ol className="space-y-1">
    {players.map(p => <li key={p.position} className={`flex items-center h-10 gap-2 rounded-lg px-2 text-sm ${p.mine ? "bg-sh-hover text-sh-text font-medium" : ""}`}>
      <span className="w-8 shrink-0 text-right text-xs tabular-nums text-sh-muted">{p.position}</span>
      <span className="relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-sh-hover text-xs font-medium text-sh-secondary">
        {p.name?.[0]?.toUpperCase() || "?"}
        {p.avatar && <Image unoptimized width={24} height={24} alt="" src={p.avatar} loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" onError={e => e.currentTarget.hidden = true} />}
      </span>
      {p.name ? <Link prefetch={false} href={`/profile/${encodeURIComponent(p.name)}`} className={`${feedback} truncate hover:underline`}>{p.name}</Link> : "Gracz"}
      <strong className="ml-auto whitespace-nowrap font-medium tabular-nums">{p.points} pkt</strong>
    </li>)}
  </ol>;
}

export function Sidebar({ game, open, busy }: { game: Stats; open: (panel: Panel) => void; busy: boolean }) {
  return <aside className="divide-y divide-sh-line border-t border-sh-line bg-sh-card lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-r">
    <section className="p-4">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-medium"><Zap size={18} strokeWidth={1.5} className="text-sh-muted" />Twój wynik</h2>
      <div className="grid grid-cols-2 gap-3">
        {[game.personalBest, game.totalPoints].map((value,i) => <div key={i} className="rounded-xl border border-sh-line bg-sh-panel p-3">
          <div className="text-xs text-sh-muted">{i ? "Punkty łącznie" : "Najlepszy wynik"}</div>
          <strong className="text-2xl font-medium tabular-nums">{value}</strong> <span className="text-xs">pkt</span>
        </div>)}
      </div>
    </section>
    {(["topBest", "topPoints"] as const).map(key => {
      const Icon = key === "topBest" ? Trophy : Crown;
      return <section key={key} className="p-4">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-medium"><Icon size={18} strokeWidth={1.5} className="text-sh-muted" />{titles[key]}</h2>
        <Rows players={game[key]} />
        <button disabled={busy} onClick={() => open(key)} className={`${feedback} mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover`}>Pokaż więcej <ChevronRight size={18} strokeWidth={1.5} /></button>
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
  if (!players) return <div aria-busy="true" className="h-10 rounded-lg bg-sh-hover motion-safe:animate-pulse" />;
  return <>
    <p className="mb-3 text-sm tabular-nums text-sh-secondary">Twoje miejsce: {players.find(p => p.mine)?.position ?? "poza rankingiem"}</p>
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
  return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }} className="m-auto max-h-[90dvh] w-[min(94vw,440px)] sh-panel backdrop:bg-black/75">
    <div className="p-6"><header className="mb-4 flex items-center justify-between"><h2 className="text-xl font-medium">{title}</h2><button aria-label="Zamknij" onClick={close} className={`${feedback} grid size-10 shrink-0 place-items-center rounded-lg text-sh-secondary enabled:hover:bg-sh-hover enabled:hover:text-sh-text disabled:opacity-40`}><X size={18} strokeWidth={1.5} /></button></header>{children}</div>
  </dialog>;
}

export function Modal({ panel, close }: { panel: Panel; close: () => void }) {
  return <Dialog title={titles[panel]} close={close}>
    {panel === "help" ? <div className="space-y-4 text-sm leading-6 text-sh-secondary">
      <p>Zbieraj jabłka. Każde daje punkt, wydłuża węża i zwiększa tempo. Uderzenie w ścianę lub samego siebie kończy grę.</p>
      <p>Steruj strzałkami lub WASD. Na telefonie przesuwaj palcem po planszy albo użyj przycisków. Naciśnij spację, aby zapauzować.</p>
    </div> : <Ranking panel={panel} />}
  </Dialog>;
}
