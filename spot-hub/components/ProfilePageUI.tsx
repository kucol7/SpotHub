import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export const feedback = "transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400";
export const heading = "text-4xl font-medium tabular-nums text-sh-text md:text-5xl";
export const panel = "rounded-2xl border border-sh-line bg-sh-card p-4 text-sh-text sm:p-6";
export const field = `w-full rounded-lg border border-sh-line bg-sh-page pl-11 text-base text-sh-text placeholder:text-sh-muted focus:border-purple-500 ${focus} ${feedback}`;
const button = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${feedback}`;
export const primary = `${button} bg-purple-500 font-semibold text-sh-page enabled:hover:bg-purple-400`;
export const secondary = `${button} border border-sh-line bg-sh-panel font-medium text-sh-text hover:bg-sh-hover`;
export const danger = `${button} border border-sh-line bg-sh-panel font-semibold text-red-400 enabled:hover:bg-sh-hover enabled:hover:text-red-300`;
export const iconButton = `grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-sh-muted hover:bg-sh-hover hover:text-sh-text disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${feedback}`;
export const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const Symbol = error ? AlertCircle : CheckCircle2;
  return (
    <div role={error ? "alert" : "status"} className="flex items-start gap-2 rounded-lg border border-sh-line bg-sh-panel p-3 text-sm text-sh-text">
      <Symbol {...icon} className={error ? "shrink-0 text-red-400" : "shrink-0 text-green-400"} />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </div>
  );
}

export function EmptyLibrary({ symbol: Symbol, title, children, href, action }: {
  symbol: LucideIcon;
  title: string;
  children: ReactNode;
  href: string;
  action: string;
}) {
  return (
    <div className="mt-8 flex flex-col items-center py-8 text-center">
      <Symbol {...icon} className="text-sh-muted" />
      <h2 className="mt-4 text-xl font-medium text-sh-text">{title}</h2>
      <p className="mt-2 text-base text-sh-secondary">{children}</p>
      <Link href={href} className={`mt-6 hover:bg-purple-400 ${primary}`}>{action}</Link>
    </div>
  );
}