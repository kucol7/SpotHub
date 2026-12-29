import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Crown, Share2, Trophy, X, Zap } from "lucide-react";
import { createClient } from "../../../lib/supabase/client";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary";

type Player = { name: string | null; avatar: string | null; points: number; mine: boolean; position: number };
export type Mark = "correct" | "present" | "absent";
export type State = {
  date: string;
  reset: string;
  guesses: string[];
  evaluations: Mark[][];
  score: number;
  status: "playing" | "won" | "lost";
  answer?: string;
  daily: Player[];
  overall: Player[];
  stats: { total: number; played: number; percent: number; current: number; best: number; distribution: number[] };
};

const titles = { daily: "Ranking dzisiejszy", overall: "Ranking ogólny", stats: "Spotle - statystyki", help: "Jak grać w Spotle?" };
export type Panel = keyof typeof titles;
const button = `${feedback} flex w-full items-center justify-center gap-2 sh-primary px-4 py-2`;

function Rows({ players, daily }: { players: Player[]; daily: boolean }) {
  if (!players.length) return <p className="py-4 text-sm text-sh-muted">Bądź pierwszą osobą w {daily ? "dzisiejszym" : "ogólnym"} rankingu!</p>;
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

export function Sidebar({ game, open, busy }: { game: State; open: (panel: Panel) => void; busy: boolean }) {
  return <aside className="divide-y divide-sh-line border-t border-sh-line bg-sh-card lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-r">
    <section className="p-4">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-medium"><Zap size={18} strokeWidth={1.5} className="text-sh-muted" />Twój wynik</h2>
      <div className="grid grid-cols-2 gap-3">
        {[game.score, game.stats.total].map((value,i) => <div key={i} className="rounded-xl border border-sh-line bg-sh-panel p-3">
          <div className="text-xs text-sh-muted">{i ? "Ogółem" : "Dzisiaj"}</div>
          <strong className="text-2xl font-medium tabular-nums">{value}</strong> <span className="text-xs">pkt</span>
        </div>)}
      </div>
    </section>
    {(["daily", "overall"] as const).map(key => {
      const Icon = key === "daily" ? Trophy : Crown;
      return <section key={key} className="p-4">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-medium"><Icon size={18} strokeWidth={1.5} className="text-sh-muted" />{titles[key]}</h2>
        <Rows players={game[key]} daily={key === "daily"} />
        <button disabled={busy} onClick={() => open(key)} className={`${feedback} mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium text-sh-text hover:bg-sh-hover`}>Pokaż więcej <ChevronRight size={18} strokeWidth={1.5} /></button>
      </section>;
    })}
  </aside>;
}

function Ranking({ daily }: { daily: boolean }) {
  const [players, setPlayers] = useState<Player[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    createClient().rpc("wordle_ranking", { p_daily: daily, p_full: true }).abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (!controller.signal.aborted) {
          if (error) setError(true);
          else setPlayers(data);
        }
      });
    return () => controller.abort();
  }, [daily]);
  if (error) return <p>Nie udało się pobrać rankingu Spotle.</p>;
  if (!players) return <div aria-busy="true" className="h-10 rounded-lg bg-sh-hover motion-safe:animate-pulse" />;
  return <>
    <p className="mb-3 text-sm tabular-nums text-sh-secondary">Twoje miejsce: {players.find(p => p.mine)?.position ?? "poza rankingiem"}</p>
    <div className="max-h-[55dvh] overflow-y-auto"><Rows players={players} daily={daily} /></div>
  </>;
}

function Summary({ game, seconds }: { game: State; seconds: number }) {
  const [message, setMessage] = useState("");
  const { stats, guesses, answer, status } = game;
  const won = status === "won";
  async function share() {
    const colors = { correct: "🟩", present: "🟨", absent: "⬛" };
    const grid = game.evaluations.map(row => row.map(m => colors[m]).join("")).join("\n");
    try {
      await navigator.clipboard.writeText(`SpotHub Spotle ${game.date} ${won ? guesses.length : "X"}/6\n${grid}`);
      setMessage("Skopiowano!");
    } catch { setMessage("Brak dostępu do schowka"); }
    setTimeout(() => setMessage(""), 2200);
  }
  const clock = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60].map(n => String(n).padStart(2,"0")).join(":");
  return <div className="space-y-4 text-center tabular-nums">
    {answer && <div>
      <p className="font-medium">{won ? `Brawo! Trafienie w próbie ${guesses.length}/6` : "Nie udało się tym razem"} <span className="whitespace-nowrap text-sh-secondary">+{game.score} pkt</span></p>
      <div className="mt-4 flex justify-center gap-2">{[...answer].map((letter,i) => <b className="grid aspect-square w-full max-w-10 place-items-center rounded-lg bg-sh-hover text-xl font-medium" key={i}>{letter}</b>)}</div>
    </div>}
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 border-y border-sh-line py-4">
      {[stats.played, stats.percent, stats.current, stats.best].map((v,i) => <div key={i}><strong className="text-2xl font-medium">{v}</strong><p className="text-xs text-sh-muted">{["Rozegrane","% wygranych","Aktualna seria","Najdłuższa seria"][i]}</p></div>)}
    </div>
    <div className="space-y-2 text-left text-sm"><h3 className="mb-2 font-semibold">Rozkład prób</h3>
      {stats.distribution.map((n,i) => <div key={i} className="flex items-center gap-3">{i+1}
        <div className="flex-1"><div className={`w-fit rounded-r px-2 text-right ${won && guesses.length === i+1 ? "bg-purple-500 text-sh-page" : "bg-sh-hover"}`} style={{minWidth:`${100*n/Math.max(1,...stats.distribution)}%`}}>{n}</div></div>
      </div>)}
    </div>
    <p className="text-sm text-sh-muted">Następne słowo za <strong className="ml-2 text-lg font-medium tabular-nums text-sh-text">{clock}</strong></p>
    {!seconds && <a className={button} href="/games/spotle">Odśwież grę</a>}
    {answer && <button className={button} onClick={share}><Share2 size={18} strokeWidth={1.5} /><span aria-live="polite">{message || "Udostępnij wynik"}</span></button>}
  </div>;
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

export function Modal({ panel, close, game, seconds }: { panel: Panel; close: () => void; game: State; seconds: number }) {
  return <Dialog title={titles[panel]} close={close}>
    {panel === "stats" ? <Summary game={game} seconds={seconds} /> : panel === "help" ? <div className="space-y-4 text-sm leading-6 text-sh-secondary">
      <p>Odgadnij hasło w sześciu próbach. Wpisz pięcioliterowe słowo i naciśnij Enter. </p>
      <p><b className="font-medium text-emerald-400">Zielony</b> - litera na swoim miejscu.<br /><b className="font-medium text-amber-400">Żółty</b> - litera w innym miejscu.<br /><b className="font-medium">Szary</b> - brak litery.</p>
      <p>Punkty za trafienie od 1. do 6. próby: <strong className="font-medium tabular-nums">100, 40, 30, 20, 10, 5</strong>. Przegrana: 0 pkt.</p>
      <p>Nowe hasło codziennie o północy czasu polskiego.</p>
      <p className="text-xs text-sh-muted">Pięcioliterowe formy ze słownika do gier <a className={`${feedback} underline`} href="https://sjp.pl/sl/growy/">SJP.pl</a>. Licencja <a className={`${feedback} underline`} href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </div> : <Ranking daily={panel === "daily"} />}
  </Dialog>;
}