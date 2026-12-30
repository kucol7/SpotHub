"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Maximize, Minimize, Pause, Play, RotateCcw, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import VideoThumbnail from "./VideoThumbnail";
import VideoTimeline, { timeLabel } from "./VideoTimeline";
import { attachSource } from "./playerSource";

type Props = {
  videoUrl: string;
  thumbnail: string | null;
  title: string;
  nextEpisodeId: string | null;
  nextTitle?: string;
  autoplay: boolean | null;
};

type SafariVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
};

const volumeKey = "spothub_player_volume";
const muteKey = "spothub_player_muted";
const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 motion-reduce:transition-none";
const fade = "transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
const icon = `grid size-10 place-items-center rounded-lg cursor-pointer hover:bg-sh-hover hover:text-purple-400 [&>svg]:size-[18px] [&>svg]:stroke-[1.5] sm:[&>svg]:size-6 ${feedback}`;
const primary = `sh-primary cursor-pointer px-4 py-2 ${feedback}`;

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export default function VideoPlayer({ videoUrl, thumbnail, title, nextEpisodeId, nextTitle, autoplay }: Props) {
  const router = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const video = useRef<SafariVideo>(null);
  const source = useRef<(() => void) | null>(null);
  const wantsPlay = useRef(false);
  const attaching = useRef(false);
  const revealOnly = useRef(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);
  const countdown = useRef<number | undefined>(undefined);
  const lastVolume = useRef(0.5);
  const autoPlay = useRef(false);
  const sourceKind = useRef("mp4");
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [errorDetail, setErrorDetail] = useState("");
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [toast, setToast] = useState("");
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [ranges, setRanges] = useState<[number, number][]>([]);
  const [ended, setEnded] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const visible = !idle || paused || adjusting || preview !== null || !!toast || ended || error;
  const overlay = visible ? "opacity-100" : "pointer-events-none opacity-0";

  function wake() {
    setIdle(false);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setIdle(true), 3000);
  }

  function notify(message: string, ms = 850) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), ms);
  }

  function sound(value: number, mute: boolean) {
    const v = video.current;
    if (!v) return;
    value = Math.max(0, Math.min(1, Math.round(value * 100) / 100));
    if (value) lastVolume.current = value;
    try { v.volume = value; } catch {}
    v.muted = mute || !value;
    setVolume(value);
    setMuted(v.muted);
    try {
      localStorage.setItem(volumeKey, String(value));
      localStorage.setItem(muteKey, String(v.muted));
    } catch {}
  }

  function toggleMute() {
    sound(volume || lastVolume.current, !muted);
  }

  async function fullscreen() {
    const root = container.current;
    if (!root) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.requestFullscreen && document.fullscreenEnabled) await root.requestFullscreen();
      else video.current?.webkitEnterFullscreen?.();
    } catch {
      try { video.current?.webkitEnterFullscreen?.(); } catch {}
    }
  }

  function cancel() {
    window.clearInterval(countdown.current);
    setSeconds(0);
  }

  function pause() {
    wantsPlay.current = false;
    if (attaching.current) {
      attaching.current = false;
      source.current?.();
      source.current = null;
      setLoading(false);
      setPaused(true);
    } else {
      video.current?.pause();
    }
  }

  function next(auto: boolean) {
    if (!nextEpisodeId) return notify("To ostatni odcinek", 3000);
    cancel();
    pause();
    router.push(`/watch/${encodeURIComponent(nextEpisodeId)}${auto ? "?autoplay=1" : ""}`);
  }

  function finish() {
    cancel();
    setEnded(true);
    setPaused(true);
    setLoading(false);
    wantsPlay.current = false;
    const local = read("spothub_autoplay");
    if (!nextEpisodeId || !(autoplay ?? (local === null || local === "true"))) return;
    const deadline = Date.now() + 5000;
    setSeconds(5);
    countdown.current = window.setInterval(() => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      if (left <= 0) next(true);
      else setSeconds(left);
    }, 100);
  }

  function play() {
    const v = video.current;
    if (!v || !wantsPlay.current) return;
    void v.play().catch(reason => {
      const name = reason?.name;
      if (name === "AbortError" || !v.paused) return;
      setLoading(false);
      setPaused(true);
      wantsPlay.current = false;
      if (autoPlay.current && name === "NotAllowedError") return;
      setError(true);
      setErrorDetail(`${sourceKind.current} · ${name ?? "play-error"}`);
    });
  }

  function start(manual = true) {
    const v = video.current;
    if (!v || !videoUrl) return;
    source.current?.();
    setActive(true);
    setError(false);
    setErrorDetail("");
    setLoading(true);
    setEnded(false);
    setTime(0);
    setDuration(0);
    setRanges([]);
    wantsPlay.current = true;
    attaching.current = true;
    autoPlay.current = !manual;
    setPaused(false);
    source.current = attachSource(v, videoUrl, kind => {
      sourceKind.current = kind;
      attaching.current = false;
      play();
    }, detail => {
      attaching.current = false;
      wantsPlay.current = false;
      source.current = null;
      setLoading(false);
      setPaused(true);
      if (autoPlay.current && detail.includes("NotAllowedError")) return;
      setError(true);
      setErrorDetail(detail);
    });
  }

  function seek(target: number) {
    const v = video.current;
    if (!v || !duration) return;
    const position = Math.max(0, Math.min(duration, target));
    if (position < duration) {
      cancel();
      setEnded(false);
    }
    v.currentTime = position;
    setTime(position);
  }

  function toggle() {
    const v = video.current;
    if (!v) return;
    autoPlay.current = false;
    if (!source.current || error) return start();
    if (attaching.current) return pause();
    if (ended) seek(0);
    if (v.paused || ended) {
      wantsPlay.current = true;
      play();
    } else {
      pause();
    }
  }

  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.isComposing) return;
    const target = e.target;
    if (target instanceof HTMLElement) {
      if (target.isContentEditable || target.closest('textarea,select,[contenteditable="true"]')) return;
      if (target.closest("input") && (!container.current?.contains(target) || e.key.startsWith("Arrow"))) return;
      if (e.key === " " && target.closest("button,a")) return;
    }
    switch (e.key.toLowerCase()) {
      case "f": void fullscreen(); break;
      case "m": toggleMute(); break;
      case " ": if (!e.repeat) toggle(); break;
      case "arrowleft":
      case "arrowright": {
        const forward = e.key === "ArrowRight";
        seek((video.current?.currentTime ?? 0) + (forward ? 10 : -10));
        notify(forward ? "+10 s" : "-10 s");
        break;
      }
      case "arrowup":
      case "arrowdown": {
        const value = Math.max(0, Math.min(1, volume + (e.key === "ArrowUp" ? 0.05 : -0.05)));
        sound(value, false);
        notify(`${Math.round(value * 100)}%`);
        break;
      }
      case "escape": if (!seconds) return; cancel(); break;
      default: return;
    }
    e.preventDefault();
    wake();
  });

  const initialize = useEffectEvent(() => {
    const stored = Number(read(volumeKey) ?? 1);
    sound(Number.isFinite(stored) ? stored : 1, read(muteKey) === "true");
    const url = new URL(window.location.href);
    if (url.searchParams.get("autoplay") === "1") {
      url.searchParams.delete("autoplay");
      window.history.replaceState(window.history.state, "", url);
      start(false);
    }
  });

  useEffect(() => {
    const v = video.current;
    const root = container.current;
    let disposed = false;
    queueMicrotask(() => { if (!disposed) initialize(); });
    if (!v || !root) return () => { disposed = true; };
    const sync = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element };
      setFull(doc.fullscreenElement === root || doc.webkitFullscreenElement === root || !!v.webkitDisplayingFullscreen);
    };
    const handleKey = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    v.addEventListener("webkitbeginfullscreen", sync);
    v.addEventListener("webkitendfullscreen", sync);
    return () => {
      disposed = true;
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      v.removeEventListener("webkitbeginfullscreen", sync);
      v.removeEventListener("webkitendfullscreen", sync);
      window.clearTimeout(hideTimer.current);
      window.clearTimeout(toastTimer.current);
      window.clearInterval(countdown.current);
      attaching.current = false;
      wantsPlay.current = false;
      source.current?.();
      source.current = null;
    };
  }, [videoUrl]);

  function buffered(v: HTMLVideoElement) {
    const b = v.buffered;
    setRanges(Array.from({ length: b.length }, (_, i) => [b.start(i), b.end(i)]));
  }

  const frame = "relative mt-3 aspect-video w-full select-none overflow-hidden rounded-xl bg-black text-sh-text fullscreen:mt-0 fullscreen:h-full fullscreen:rounded-none fullscreen:border-0";
  if (!videoUrl) return <div className={`${frame} grid place-items-center`}>Film jest chwilowo niedostępny.</div>;
  const Volume = muted ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const Full = full ? Minimize : Maximize;
  const Playback = paused ? Play : Pause;
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div ref={container} className={`${frame} ${visible ? "" : "cursor-none"}`}
      onPointerMove={wake} onPointerUp={wake} onFocus={wake}
      onPointerDown={e => {
        revealOnly.current = e.pointerType === "touch" && !visible;
        wake();
      }}
      onClickCapture={e => {
        if (e.detail && e.target instanceof Element) e.target.closest("button")?.blur();
      }}>
      <video ref={video} className="absolute inset-0 size-full object-contain" playsInline preload="none"
        onClick={() => { if (!revealOnly.current) toggle(); }} onDoubleClick={fullscreen}
        onDurationChange={e => {
          const d = e.currentTarget.duration;
          setDuration(Number.isFinite(d) ? d : 0);
        }}
        onTimeUpdate={e => {
          if (preview === null) setTime(e.currentTarget.currentTime);
          if (e.currentTarget.readyState >= 3) setLoading(false);
        }}
        onProgress={e => buffered(e.currentTarget)}
        onPlay={() => { setPaused(false); setEnded(false); wake(); }}
        onPlaying={() => { setLoading(false); setPaused(false); }}
        onPause={() => { setPaused(true); setLoading(false); }}
        onWaiting={e => { if (!e.currentTarget.paused) setLoading(true); }}
        onStalled={e => { if (!e.currentTarget.paused) setLoading(true); }}
        onEnded={finish} />
      {!active && <VideoThumbnail src={thumbnail} alt={title} loading="eager" showPlayOnHover={false} className="w-full [&_[role=img]]:pb-24" />}
      {!active && <div className="pointer-events-none absolute inset-0 bg-black/30" />}
      {loading && !error && <Loader2 className="pointer-events-none absolute top-1/2 left-1/2 size-10 -translate-1/2 animate-spin stroke-[1.5] motion-reduce:animate-none text-purple-500" />}
      {!error && !ended && paused && !loading && (
        <button type="button" aria-label="Odtwórz" onClick={e => { stop(e); toggle(); }}
          className={`group absolute grid cursor-pointer focus-visible:outline-none place-items-center ${active ? "pointer-events-none top-1/2 left-1/2 -translate-1/2" : "inset-0 size-full"}`}>
          <span className="grid size-14 place-items-center rounded-full bg-purple-500 text-sh-page transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-purple-400 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-purple-400 motion-reduce:transition-none sm:size-20">
            <Play className="size-7 stroke-[1.5] fill-current sm:size-10" />
          </span>
        </button>
      )}
      <div className={`pointer-events-none absolute inset-x-0 top-0 truncate bg-linear-to-b from-black/80 via-black/35 to-transparent px-3 pt-1 pb-4 text-sm font-medium tabular-nums ${fade} sm:px-5 sm:pt-4 sm:pb-10 sm:text-lg ${overlay}`}>{title}</div>
      {(error || ended) && (
        <div onClick={stop} className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/85 px-2 pb-[72px] text-center text-xs tabular-nums sm:gap-2 sm:pb-24 sm:text-base md:gap-3">
          {error ? <>
            <p>Nie udało się odtworzyć filmu.</p>
            {errorDetail && <p className="text-xs text-sh-muted tabular-nums">{errorDetail}</p>}
            <button className={primary} onClick={() => start()}>Spróbuj ponownie</button>
          </> : seconds > 0 ? <>
            <div className="relative hidden size-12 shrink-0 place-items-center text-lg font-medium sm:grid md:size-20 md:text-3xl">
              <svg className="absolute inset-0 size-full motion-reduce:hidden -rotate-90" viewBox="0 0 64 64" fill="none" strokeWidth="4">
                <circle cx="32" cy="32" r="29" className="stroke-white/15" />
                <circle cx="32" cy="32" r="29" pathLength="100" strokeDasharray="100" className="stroke-purple-500">
                  <animate attributeName="stroke-dashoffset" from="0" to="100" dur="5s" fill="freeze" />
                </circle>
              </svg>
              {seconds}
            </div>
            <p>Następny odcinek włączy się za {seconds} s</p>
            {nextTitle && <p className="max-w-full truncate text-sh-secondary">{nextTitle}</p>}
            <div className="flex gap-2">
              <button className={primary} onClick={() => next(true)}>Odtwórz teraz</button>
              <button className={`cursor-pointer rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-medium hover:bg-sh-hover ${feedback}`} onClick={cancel}>Anuluj</button>
            </div>
          </> : <>
            <button className={`${primary} flex items-center gap-2`} onClick={toggle}><RotateCcw size={18} strokeWidth={1.5} />Obejrzyj ponownie</button>
            {!nextEpisodeId && <p className="text-sh-secondary">To ostatni odcinek</p>}
          </>}
        </div>
      )}
      {toast && <div role="status" onClick={stop} className="absolute top-1/4 left-1/2 -translate-x-1/2 rounded-lg border border-sh-line bg-sh-panel tabular-nums px-4 py-1 text-sm whitespace-nowrap">{toast}</div>}
      {active && <div className={`absolute inset-x-0 bottom-0 bg-linear-to-t from-black/95 via-black/70 to-transparent px-2 pt-1 pb-1 max-[360px]:px-1 ${fade} sm:px-5 sm:pt-4 sm:pb-3 ${overlay}`}
        onClick={stop} onDoubleClick={stop}>
        <VideoTimeline time={preview ?? time} duration={duration} ranges={ranges} seek={seek}
          preview={value => {
            if (value !== null && value < duration) cancel();
            setPreview(value);
          }} />
        <div className="flex items-center justify-between gap-1 max-[360px]:gap-0 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center sm:gap-1">
            <button className={`${icon} shrink-0`} aria-label={paused ? "Odtwórz film" : "Pauza"} onClick={toggle}><Playback className="fill-current" /></button>
            <button className={`${icon} shrink-0`} aria-label={muted ? "Włącz dźwięk" : "Wycisz"} onClick={toggleMute}><Volume /></button>
            <input type="range" aria-label="Głośność" min={0} max={1} step={0.01} value={muted ? 0 : volume}
              onChange={e => sound(e.target.valueAsNumber, false)}
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setAdjusting(true); }}
              onLostPointerCapture={() => setAdjusting(false)}
              className={`h-8 w-14 min-w-5 cursor-pointer appearance-none rounded-full bg-no-repeat sm:w-24 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white ${feedback}`}
              style={{background: `linear-gradient(to right, #cb6ce6 ${(muted ? 0 : volume) * 100}%, #ffffff40 0) center / 100% 4px no-repeat`}} />
          </div>
          <span className="text-xs whitespace-nowrap text-sh-text tabular-nums max-[360px]:text-[11px] sm:text-sm">{timeLabel(preview ?? time)} / {timeLabel(duration)}</span>
          <div className="flex items-center justify-end sm:flex-1 sm:gap-2">
            <button className={`${icon} ${nextEpisodeId ? "" : "opacity-60"}`} aria-label="Następny odcinek" title="Następny odcinek" onClick={() => next(false)}><SkipForward /></button>
            <button className={icon} aria-label="Pełny ekran" aria-pressed={full} onClick={fullscreen}><Full /></button>
          </div>
        </div>
      </div>}
    </div>
  );
}
