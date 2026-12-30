"use client";

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, HelpCircle, Pause, Play } from "lucide-react";
import { getTickIntervalMs, POINTS_PER_APPLE } from "@/lib/pytong/config";
import { createGame, enqueue, step, type Dir, type State, type Turn } from "@/lib/pytong/engine";
import { skins, type Skin } from "@/lib/pytong/skins";
import { Modal, Sidebar, type Panel, type Stats } from "./Panels";
import { draw, preload } from "./render";

const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sh-secondary";

const storageKey = "spothub_pytong_skin";
function subscribeSkin(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

function storedSkin() {
  try {
    const id = localStorage.getItem(storageKey);
    return skins.find(s => s.id === id) ?? skins[0];
  } catch { return skins[0]; }
}

const preview = { ...createGame(0), snake: [86,85,84,83,99,115,131,147,163,179,180,181,182], apple: 91 };
const keys = new Map<string, Dir>([
  ["arrowup", "U"], ["w", "U"], ["arrowdown", "D"], ["s", "D"],
  ["arrowleft", "L"], ["a", "L"], ["arrowright", "R"], ["d", "R"],
]);
const pad = [
  ["U", ArrowUp, "Góra", "col-start-2"], ["L", ArrowLeft, "Lewo", "col-start-1"],
  ["D", ArrowDown, "Dół", ""], ["R", ArrowRight, "Prawo", ""],
] as const;
type Run = { sessionId: string; state: State; turns: Turn[]; queue: Dir[]; lag: number; lastHorizontalDir: Skin["defaultFacing"] };
type Phase = "ready" | "starting" | "playing" | "paused" | "over";

export default function Game({ initial }: { initial: Stats }) {
  const [stats, setStats] = useState(initial);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [record, setRecord] = useState(false);
  const [won, setWon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(false);
  const savedSkin = useSyncExternalStore(subscribeSkin, storedSkin, () => skins[0]);
  const [selection, setSkin] = useState<typeof skins[number]>();
  const skin = selection ?? savedSkin;
  const run = useRef<Run | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swipe = useRef<[number, number] | null>(null);
  const playing = phase === "playing";
  const paused = phase === "paused";
  const skinsLocked = phase === "starting" || playing || paused;
  const busy = saving || phase === "starting";

  const paint = useEffectEvent((game: Run) => {
    if (canvas.current) draw(canvas.current, game.state, skin, game.lastHorizontalDir);
  });

  useLayoutEffect(() => {
    const board = canvas.current!;
    function redraw() {
      const pixels = Math.round(board.clientWidth * window.devicePixelRatio);
      if (!pixels) return;
      if (board.width !== pixels) board.width = board.height = pixels;
      draw(board, run.current?.state ?? preview, skin, run.current?.lastHorizontalDir ?? "right");
    }
    const cleanup = preload(redraw);
    const observer = new ResizeObserver(redraw);
    observer.observe(board);
    window.addEventListener("resize", redraw);
    redraw();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", redraw);
      cleanup();
    };
  }, [skin, phase]);

  async function start() {
    setSkin(skin);
    setPhase("starting");
    setMessage("");
    setRetry(false);
    setRecord(false);
    setScore(0);
    run.current = null;
    try {
      const response = await fetch("/api/games/pytong/start", { method: "POST", signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error);
        setPhase("ready");
        return;
      }
      const state = createGame(data.seed, data.gridSize);
      run.current = { sessionId: data.sessionId, state, turns: [], queue: [], lag: 0, lastHorizontalDir: state.dir === "L" ? "left" : "right" };
      setPhase(document.hidden || !document.hasFocus() ? "paused" : "playing");
    } catch {
      setMessage("Nie udało się rozpocząć gry. Sprawdź połączenie.");
      setPhase("ready");
    }
  }

  const save = useCallback(async (game: Run) => {
    setSaving(true);
    setRetry(false);
    setMessage("Zapisywanie…");
    try {
      const response = await fetch("/api/games/pytong/finish", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ sessionId: game.sessionId, finalTick: game.state.ticks - 1, turns: game.turns }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error);
        setRetry(response.status >= 500);
        return;
      }
      setStats(data);
      setRecord(data.score > stats.personalBest && data.score === data.personalBest);
      setMessage(data.score ? "Wynik zapisany" : "Gra zakończona bez punktów");
    } catch {
      setMessage("Nie udało się potwierdzić zapisu.");
      setRetry(true);
    } finally { setSaving(false); }
  }, [stats.personalBest]);

  useEffect(() => {
    const game = run.current;
    if (!playing || !game) return;
    const { state, turns, queue } = game;
    let last = performance.now();
    let frame: number;
    function animate(now: number) {
      if (!game) return;
      game.lag += Math.max(0, now - last);
      last = now;
      while (!state.end && game.lag >= getTickIntervalMs(state.apples)) {
        game.lag -= getTickIntervalMs(state.apples);
        const dir = queue.shift();
        if (dir) turns.push({ tick: state.ticks, dir });
        step(state, dir);
        if (state.dir === "L") game.lastHorizontalDir = "left";
        if (state.dir === "R") game.lastHorizontalDir = "right";
        setScore(state.apples * POINTS_PER_APPLE);
      }
      paint(game);
      if (state.end) {
        setPhase("over");
        setWon(state.end === "win");
        void save(game);
      } else frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [playing, save]);

  useEffect(() => {
    if (!playing) return;

    const previous = [document.documentElement, document.body].map(({ style }) => ({
      style, overflow: style.overflow, overscrollBehavior: style.overscrollBehavior,
    }));
    for (const { style } of previous) {
      style.overflow = "hidden";
      style.overscrollBehavior = "none";
    }
    function preventScroll(event: TouchEvent) {
      if (event.cancelable) event.preventDefault();
    }
    document.addEventListener("touchmove", preventScroll, { passive: false });
    return () => {
      document.removeEventListener("touchmove", preventScroll);
      for (const { style, overflow, overscrollBehavior } of previous) {
        style.overflow = overflow;
        style.overscrollBehavior = overscrollBehavior;
      }
    };
  }, [playing]);

  const steer = useCallback((dir: Dir) => {
    const game = run.current;
    if (playing && game) enqueue(game.queue, game.state.dir, dir);
  }, [playing]);

  useEffect(() => {
    if (panel || (!playing && !paused)) return;
    function keydown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.target instanceof HTMLElement && e.target.closest("nav,input,textarea,[contenteditable=true]")) return;
      const key = e.key.toLowerCase();
      const dir = keys.get(key);
      if (!dir && key !== " " && key !== "p") return;
      e.preventDefault();
      if (e.repeat) return;
      if (dir) steer(dir);
      else setPhase(playing ? "paused" : "playing");
    }
    function pause() {
      swipe.current = null;
      setPhase(current => current === "playing" ? "paused" : current);
    }
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("keydown", keydown);
    };
  }, [playing, paused, panel, steer]);

  function open(next: Panel) {
    if (playing) setPhase("paused");
    setPanel(next);
  }

  return <>
    <Sidebar game={stats} open={open} busy={busy} />
    <section className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 px-2 py-5">
      <header className="flex w-full max-w-[408px] items-center justify-between">
        <button aria-label="Zasady gry" className={`${feedback} grid size-10 shrink-0 place-items-center rounded-lg text-sh-secondary enabled:hover:bg-sh-hover enabled:hover:text-sh-text disabled:opacity-40`} disabled={busy} onClick={() => open("help")}><HelpCircle size={18} strokeWidth={1.5} /></button>
        <div className="text-center">
          <span className="mb-1 block text-xs tabular-nums text-sh-muted">{score} pkt</span>
          <h1 className="text-4xl font-black text-purple-400 md:text-5xl">Pytong</h1>
        </div>
        <div className="size-10 shrink-0">
          <button aria-label={paused ? "Wznów" : "Pauza"} disabled={!paused && !playing} onClick={() => setPhase(paused ? "playing" : "paused")}
            className={`${feedback} grid size-10 place-items-center rounded-lg text-sh-secondary enabled:hover:bg-sh-hover enabled:hover:text-sh-text disabled:opacity-40 ${playing ? "max-lg:fixed max-lg:top-20 max-lg:right-2 max-lg:z-40 max-lg:border max-lg:border-sh-line max-lg:bg-sh-panel" : ""}`}>
            {paused ? <Play size={18} strokeWidth={1.5} /> : <Pause size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </header>
      <div className={`relative aspect-square w-full max-w-[clamp(240px,calc(100dvh-390px),560px)] rounded-2xl border border-sh-line bg-sh-card md:max-w-[clamp(240px,calc(100dvh-290px),560px)] ${playing ? "" : "overflow-hidden"}`}>
        <canvas ref={canvas} aria-label="Plansza Pytonga" className={`block aspect-square size-full ${playing ? "touch-none overscroll-none" : "blur-[3px]"}`}
          onTouchStart={e => { swipe.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
          onTouchMove={e => {
            if (!swipe.current) return;
            const { clientX, clientY } = e.touches[0];
            const dx = clientX - swipe.current[0], dy = clientY - swipe.current[1];
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
            steer(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? "R" : "L" : dy > 0 ? "D" : "U");
            swipe.current = [clientX, clientY];
          }} />
        {!playing && <div className="absolute inset-0 flex flex-col items-center justify-center-safe gap-2 overflow-y-auto bg-sh-page/70 p-3 text-center [&>*]:shrink-0">
          {phase === "over" && <div className="space-y-1">
            <h2 className="text-xl font-medium">{won ? "Cała plansza Twoja!" : "Koniec gry"}</h2>
            <strong className="text-3xl font-medium tabular-nums">{score} pkt</strong>
            {record && <p className="font-medium text-yellow-500">Nowy rekord!</p>}
          </div>}
          {message && <p role="status" className="text-sm text-sh-secondary">{message}</p>}
          {retry && <button className={`${feedback} rounded-lg px-2 py-2 text-sm text-sh-secondary hover:bg-sh-hover`} onClick={() => run.current && void save(run.current)}>Ponów zapis</button>}
          <button disabled={busy} onClick={() => paused ? setPhase("playing") : void start()} className={`${feedback} flex items-center justify-center gap-2 rounded-lg bg-purple-500 px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-purple-400 disabled:opacity-60`}>
            <Play size={18} strokeWidth={1.5} fill="currentColor" />{paused ? "Wznów" : phase === "over" ? "Zagraj ponownie" : busy ? "Uruchamianie…" : "Graj"}
          </button>
        </div>}
      </div>
      <div className="grid w-full max-w-[408px] grid-cols-4 gap-2">
        {skins.map(item => <button key={item.id} disabled={skinsLocked} aria-pressed={item === skin} onClick={() => {
          setSkin(item);
          try { localStorage.setItem(storageKey, item.id); } catch {}
        }} className={`${feedback} flex flex-col items-center gap-2 rounded-lg border py-2 text-xs font-semibold ${item === skin ? "border-purple-500 bg-sh-hover text-sh-text" : "border-sh-line bg-sh-card text-sh-secondary enabled:hover:bg-sh-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:grayscale"}`}>
          <span className="grid w-full grid-cols-2 px-1" aria-hidden>
            <picture><img alt="" src={item.headSrc} className="aspect-square w-full -scale-x-100 [image-rendering:pixelated]" /></picture>
            <picture><img alt="" src={item.foodSrc} className="aspect-square w-full [image-rendering:pixelated]" /></picture>
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ backgroundColor: item.bodyColor }} />
            {item.name}
          </span>
        </button>)}
      </div>
      <div className="grid grid-cols-3 gap-1 md:hidden">
        {pad.map(([dir, Icon, label, position]) => <button key={dir} aria-label={label} disabled={!playing} onPointerDown={() => steer(dir)} onClick={e => { if (!e.detail) steer(dir); }} className={`${feedback} ${position} grid h-10 w-14 enabled:touch-none place-items-center rounded-lg border border-sh-line bg-sh-panel enabled:active:bg-sh-hover disabled:opacity-40`}><Icon size={18} strokeWidth={1.5} /></button>)}
      </div>
    </section>
    {panel && <Modal panel={panel} close={() => setPanel(null)} />}
  </>;
}