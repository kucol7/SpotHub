import { useState, type PointerEvent } from "react";

export function timeLabel(value: number) {
  const seconds = Math.floor(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  return `${minutes >= 60 ? `${Math.floor(minutes / 60)}:${pad(minutes % 60)}` : minutes}:${pad(seconds % 60)}`;
}

type Props = {
  time: number;
  duration: number;
  ranges: [number, number][];
  preview: (value: number | null) => void;
  seek: (value: number) => void;
};

export default function VideoTimeline({ time, duration, ranges, preview, seek }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const percent = (n: number) => `${duration ? Math.min(100, n / duration * 100) : 0}%`;
  function position(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return duration * Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  }
  function reset() {
    setHover(null);
    preview(null);
  }
  return (
    <div role="slider" tabIndex={0} aria-label="Postęp filmu" aria-valuemin={0} aria-valuemax={duration}
      aria-valuenow={time} aria-valuetext={timeLabel(time)} className="group relative flex h-6 touch-none items-center cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 sm:h-7"
      onPointerDown={e => {
        if (!duration || !e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setHover(position(e));
        preview(position(e));
      }}
      onPointerMove={e => {
        if (!e.isPrimary) return;
        setHover(position(e));
        if (e.currentTarget.hasPointerCapture(e.pointerId)) preview(position(e));
      }}
      onPointerLeave={() => setHover(null)}
      onPointerUp={e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        seek(position(e));
        reset();
      }}
      onLostPointerCapture={reset} onPointerCancel={reset}>
      <div className="relative h-1 w-full rounded-full bg-white/20">
        {ranges.map(([start, end]) => <span key={start} className="absolute h-full rounded-full bg-white/35" style={{left: percent(start), width: percent(end - start)}} />)}
        <div className="absolute h-full rounded-full bg-purple-500" style={{ width: percent(time) }} />
        <span className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-purple-500 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-purple-400 group-active:bg-purple-400 motion-reduce:transition-none" style={{ left: percent(time) }} />
        {hover !== null && <span className="absolute bottom-4 -translate-x-1/2 rounded bg-sh-panel text-sh-text px-2 py-1 text-xs tabular-nums" style={{left: `clamp(2rem, ${percent(hover)}, 100% - 2rem)`}}>{timeLabel(hover)}</span>}
      </div>
    </div>
  );
}