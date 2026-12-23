"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BarChart2, Delete, HelpCircle } from "lucide-react";
import { Modal, Sidebar, type Mark, type Panel, type State } from "./Panels";
import styles from "./game.module.css";

const colors = {
  correct: "bg-emerald-600 border-emerald-500 text-white",
  present: "bg-amber-500 border-amber-400 text-white",
  absent: "bg-zinc-800 border-zinc-700 text-zinc-300",
};
const priority = { absent: 1, present: 2, correct: 3 };

function animateTiles(row: HTMLDivElement, bounce: boolean) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  const flat = "perspective(400px) rotateX(0deg)";
  const edge = "perspective(400px) rotateX(90deg)";
  const neutral = { backgroundColor: "#18181b", borderColor: "#b152cc", color: "white" };
  return Array.from(row.children, (tile, index) => {
    if (bounce) return tile.animate([
      { transform: "translateY(0)" },
      { transform: "translateY(-15%)", offset: 0.4 },
      { transform: "translateY(3%)", offset: 0.75 },
      { transform: "translateY(0)" },
    ], { duration: 380, delay: index * 85, easing: "ease-out" });
    const { backgroundColor, borderTopColor, color } = getComputedStyle(tile);
    const result = { backgroundColor, borderColor: borderTopColor, color };
    return tile.animate([
      { ...neutral, transform: flat, easing: "ease-in" },
      { ...neutral, transform: edge, offset: 0.45 },
      { ...result, transform: edge, offset: 0.5, easing: "ease-out" },
      { ...result, transform: flat },
    ], { duration: 500, delay: index * 290, fill: "backwards" });
  });
}
const keys = [[..."ĄĆĘŁŃÓŚŹŻ"], [..."QWERTYUIOP"], [..."ASDFGHJKL"], ["Enter", ..."ZXCVBNM", "Backspace"]];

function keyboard(game: State) {
  const result: Record<string, Mark> = {};
  game.guesses.forEach((word, i) => [...word].forEach((letter,j) => {
    const mark = game.evaluations[i][j];
    if (!result[letter] || priority[mark] > priority[result[letter]]) result[letter] = mark;
  }));
  return result;
}

export default function Game({ initial }: { initial: State }) {
  const [game, setGame] = useState(initial);
  const [draft, setDraft] = useState("");
  const [bounce, setBounce] = useState(false);
  const animatedRow = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState<Panel | null>(null);
  const [pending, setPending] = useState(false);
  const [reveal, setReveal] = useState<State | null>(null);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const draftRow = useRef<HTMLDivElement>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const lock = useRef(false);
  const busy = pending || !!reveal || bounce;
  const finished = game.status !== "playing";
  const disabled = busy || finished || !!modal || seconds === 0;
  const row = game.guesses.length;
  const keyColors = keyboard(game);

  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((Date.parse(game.reset) - Date.now())/1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [game.reset]);

  useEffect(() => {
    if (!toast) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draftRow.current?.animate([
        { transform: "translateX(0)" }, { transform: "translateX(-6px)" },
        { transform: "translateX(6px)" }, { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" }, { transform: "translateX(0)" },
      ], 340);
    }
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useLayoutEffect(() => {
    if ((!reveal && !bounce) || !animatedRow.current) return;
    let active = true;
    const animations = animateTiles(animatedRow.current, bounce);
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (!active) return;
      if (reveal) {
        setGame(reveal);
        setReveal(null);
        setDraft("");
        if (reveal.status === "won" && animations.length) {
          setBounce(true);
          return;
        }
      }
      setBounce(false);
      lock.current = false;
      if (bounce || reveal?.status === "lost" || reveal?.status === "won") setModal("stats");
    });
    return () => {
      active = false;
      animations.forEach(animation => animation.cancel());
    };
  }, [reveal, bounce]);

  async function press(key: string) {
    if (disabled || lock.current) return;
    setToast(null);
    if (key === "Backspace") return setDraft(value => value.slice(0,-1));
    if (/^[a-zA-ZĄĆĘŁŃÓŚŹŻąćęłńóśźż]$/.test(key)) {
      return setDraft(value => (value + key.toUpperCase()).slice(0,5));
    }
    if (key !== "Enter") return;
    if (draft.length !== 5) return setToast({ message: "Za krótkie słowo. Wpisz 5 liter." });
    lock.current = true;
    setPending(true);
    try {
      const response = await fetch("/api/spotle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess: draft, attempt: row, date: game.date }),
      });
      const data = await response.json();
      if (response.status === 422 || data.invalidWord) {
        lock.current = false;
        setToast({ message: "Nie ma takiego słowa w słowniku" });
        return;
      }
      if (!response.ok) {
        lock.current = false;
        setToast({ message: data.error || "Nie udało się sprawdzić próby Spotle." });
        return;
      }
      if (data.guesses.length !== row + 1 || data.guesses[row] !== draft) {
        setGame({ ...game, ...data });
        setDraft("");
        lock.current = false;
        return;
      }
      setReveal({ ...game, ...data });
    } catch {
      lock.current = false;
      setToast({ message: "Nie udało się potwierdzić próby Spotle. Odśwież stronę." });
    } finally { setPending(false); }
  }

  useEffect(() => {
    if (disabled) return;
    function handle(e: KeyboardEvent) {
      if (e.isComposing || e.metaKey || ((e.ctrlKey || e.altKey) && !/^[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]$/.test(e.key))) return;
      if (e.target instanceof HTMLElement && e.target.closest("nav,input,textarea,[contenteditable=true]")) return;
      if (e.key === "Enter" && !draft && e.target instanceof HTMLElement && e.target.closest("a,button:not([data-key])")) return;
      if (!/^(Enter|Backspace|[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ])$/.test(e.key)) return;
      e.preventDefault();
      if (!e.repeat || e.key === "Backspace") void press(e.key);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });

  return <>
    <Sidebar game={game} open={setModal} busy={busy} />
    <section className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 px-2 py-5">
      <header className="flex w-full max-w-[410px] items-center justify-between">
        <button aria-label="Zasady gry" className="rounded-full p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white" disabled={busy} onClick={() => setModal("help")}><HelpCircle /></button>
        <div className="text-center">
          <time dateTime={game.date} className="mb-1 block text-xs tracking-widest text-zinc-400">{game.date.split("-").reverse().join(".")}</time>
          <h1 className="text-3xl font-black tracking-widest text-purple-400">SPOTLE</h1>
        </div>
        <button aria-label="Statystyki" className="rounded-full p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white" disabled={busy} onClick={() => setModal("stats")}><BarChart2 /></button>
      </header>
      <div role="alert" aria-atomic="true" className="-my-3 flex min-h-9 w-full max-w-[410px] items-center justify-center text-center">
        {toast && <span className="rounded-lg border border-amber-400/50 bg-amber-950 px-3 py-1.5 text-sm font-semibold text-amber-100">{toast.message}</span>}
      </div>
      <div className="grid w-full max-w-[clamp(240px,83dvh_-_332px,334px)] shrink-0 grid-cols-1 gap-1.5" aria-label="Plansza">
        {Array.from({ length: 6 }, (_,i) => {
          const current = i === row && !finished;
          const flipping = current && !!reveal;
          const jumping = bounce && i === row - 1;
          const word = game.guesses[i] ?? (current ? draft : "");
          return <div key={i} ref={flipping || jumping ? animatedRow : current ? draftRow : null} className="grid w-full grid-cols-5 gap-1.5">
            {Array.from({ length: 5 }, (_,j) => {
              const mark = (reveal ?? game).evaluations[i]?.[j];
              const letter = word[j];
              const active = current && (letter || j === draft.length);
              const tone = mark ? colors[mark] : active ? "border-purple-400 bg-purple-600/10" : "border-zinc-700 bg-zinc-900/70";
              const animation = !mark && letter ? styles.pop : "";
              return <div key={j} role="img"
                aria-label={`${letter || "Puste"} ${mark && !flipping ? { correct: "trafienie", present: "inne miejsce", absent: "brak" }[mark] : ""}`}
                className={`grid aspect-square w-full min-w-0 place-items-center rounded-lg border-2 text-2xl font-extrabold sm:text-3xl ${tone} ${animation}`}>{letter}</div>;
            })}
          </div>;
        })}
      </div>
      <div className="w-full max-w-[508px] space-y-1.5">
        {keys.map((line,i) => <div key={i} className={`flex gap-1 sm:gap-1.5 ${i === 0 || i === 2 ? "px-[5%]" : ""}`}>
          {line.map(key => <button key={key} data-key={key} disabled={disabled} aria-label={key === "Backspace" ? "Usuń" : key}
            onClick={() => press(key)} className={`grid min-w-0 touch-manipulation place-items-center rounded-md border font-bold enabled:hover:brightness-125 enabled:active:scale-95 ${i ? "h-[clamp(39px,6dvh,54px)]" : "h-8 text-sm"} ${key.length > 1 ? "flex-[1.55] text-[10px] sm:text-xs" : "flex-1"} ${colors[keyColors[key]] ?? (key === "Enter" ? "border-purple-500 bg-purple-700" : "border-zinc-600 bg-zinc-700")}`}>
            {key === "Backspace" ? <Delete size={19} /> : key.toUpperCase()}
          </button>)}
        </div>)}
      </div>
      {seconds === 0 ? <a href="/games/spotle" className="rounded-xl bg-purple-600 px-6 py-2 font-semibold">Odśwież grę</a> : finished && <button disabled={busy} className="font-bold text-purple-400" onClick={() => setModal("stats")}>Pokaż podsumowanie</button>}
    </section>
    {modal && <Modal panel={modal} close={() => setModal(null)} game={game} seconds={seconds ?? 0} />}
  </>;
}