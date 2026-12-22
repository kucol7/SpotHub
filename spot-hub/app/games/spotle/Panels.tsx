import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Crown, Share2, Trophy, X, Zap } from "lucide-react";
import { createClient } from "../../../lib/supabase/client";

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

const titles = { daily: "Ranking dzisiejszy", overall: "Ranking ogólny", stats: "Spotle — statystyki", help: "Jak grać w Spotle?" };
export type Panel = keyof typeof titles;
const button = "flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 font-semibold hover:bg-purple-700";

function Rows({ players, daily }: { players: Player[]; daily: boolean }) {
  if (!players.length) return <p className="py-4 text-sm text-zinc-400">Bądź pierwszą osobą w {daily ? "dzisiejszym" : "ogólnym"} rankingu!</p>;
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

export function Sidebar({ game, open, busy }: { game: State; open: (panel: Panel) => void; busy: boolean }) {
  return <aside className="divide-y divide-zinc-800 border-t border-zinc-800 bg-zinc-900/50 lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-r">
    <section className="p-5">
      <h2 className="mb-4 flex items-center gap-2 font-semibold"><Zap size={18} className="text-purple-400" />Twój wynik</h2>
      <div className="grid grid-cols-2 gap-3">
        {[game.score, game.stats.total].map((value,i) => <div key={i} className="rounded-xl border border-purple-400/15 bg-purple-600/5 p-3">
          <div className="text-xs text-zinc-400">{i ? "Ogółem" : "Dzisiaj"}</div>
          <strong className="text-2xl text-purple-400">{value}</strong> <span className="text-xs">pkt</span>
        </div>)}
      </div>
    </section>
    {(["daily", "overall"] as const).map(key => {
      const Icon = key === "daily" ? Trophy : Crown;
      return <section key={key} className="p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Icon className="text-purple-400" size={18} />{titles[key]}</h2>
        <Rows players={game[key]} daily={key === "daily"} />
        <button disabled={busy} onClick={() => open(key)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-zinc-800 py-2 text-sm text-purple-400 hover:bg-zinc-800">Pokaż więcej <ChevronRight size={15} /></button>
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
  if (!players) return <div aria-busy="true" className="h-8 rounded-xl bg-zinc-800 motion-safe:animate-pulse" />;
  return <>
    <p className="mb-3 text-purple-400">Twoje miejsce: {players.find(p => p.mine)?.position ?? "poza rankingiem"}</p>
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
  return <div className="space-y-5 text-center">
    {answer && <div>
      <p className="font-bold">{won ? `Brawo! Trafienie w próbie ${guesses.length}/6` : "Nie udało się tym razem"} <span className="rounded-full bg-purple-600/20 px-2 py-1 text-purple-400">+{game.score} pkt</span></p>
      <div className="mt-4 flex justify-center gap-1.5">{[...answer].map((letter,i) => <b className="grid size-10 place-items-center rounded-lg bg-purple-700 text-xl" key={i}>{letter}</b>)}</div>
    </div>}
    <div className="grid grid-cols-4 border-y border-zinc-800 py-4">
      {[stats.played, stats.percent, stats.current, stats.best].map((v,i) => <div key={i}><strong className="text-2xl">{v}</strong><p className="text-[11px] text-zinc-400">{["Rozegrane","% wygranych","Aktualna seria","Najdłuższa seria"][i]}</p></div>)}
    </div>
    <div className="space-y-1.5 text-left text-sm"><h3 className="mb-2 font-semibold">Rozkład prób</h3>
      {stats.distribution.map((n,i) => <div key={i} className="flex items-center gap-3">{i+1}
        <div className="flex-1"><div className={`w-fit rounded-r px-2 text-right ${won && guesses.length === i+1 ? "bg-purple-600" : "bg-zinc-700"}`} style={{minWidth:`${100*n/Math.max(1,...stats.distribution)}%`}}>{n}</div></div>
      </div>)}
    </div>
    <p className="text-sm text-zinc-400">Następne słowo za <strong className="ml-2 text-lg tabular-nums text-white">{clock}</strong></p>
    {!seconds && <a className={button} href="/games/spotle">Odśwież grę</a>}
    {answer && <button className={button} onClick={share}><Share2 size={17} /><span aria-live="polite">{message || "Udostępnij wynik"}</span></button>}
  </div>;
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

export function Modal({ panel, close, game, seconds }: { panel: Panel; close: () => void; game: State; seconds: number }) {
  return <Dialog title={titles[panel]} close={close}>
    {panel === "stats" ? <Summary game={game} seconds={seconds} /> : panel === "help" ? <div className="space-y-4 text-sm leading-6 text-zinc-300">
      <p>Odgadnij hasło w sześciu próbach. Wpisz pięcioliterowe słowo i naciśnij Enter. Nieznane słowo nie zużywa próby.</p>
      <p><b className="text-emerald-400">Zieleń</b> — litera na swoim miejscu.<br /><b className="text-amber-400">Bursztyn</b> — litera w innym miejscu.<br /><b>Grafit</b> — brak litery lub jej kolejnej kopii.</p>
      <p>Punkty za trafienie od 1. do 6. próby: <strong className="text-purple-400">100, 40, 30, 20, 10, 5</strong>. Przegrana: 0 pkt.</p>
      <p>Nowe hasło codziennie o północy czasu polskiego.</p>
      <p className="text-xs text-zinc-400">Pięcioliterowe formy ze słownika do gier <a className="underline" href="https://sjp.pl/sl/growy/">SJP.pl</a>, po normalizacji i usunięciu powtórzeń. Licencja <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </div> : <Ranking daily={panel === "daily"} />}
  </Dialog>;
}