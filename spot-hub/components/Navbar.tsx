"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CircleUserRound,
  FileText,
  Film,
  Gamepad2,
  Grid3X3,
  Info,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { createClient } from "../lib/supabase/client";
import { navLinks } from "../lib/categories";
import { useUserLibrary } from "./user-library-context";
import NavbarSearch from "./NavbarSearch";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, authReady } = useUserLibrary();
  const meta = user?.user_metadata?.username;
  const username = profile?.username || (typeof meta === "string" && meta) || user?.email;
  const avatarUrl = profile?.avatar_url;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [navOpen, setNavOpen] = useState(false);
  const navMenuRef = useRef<HTMLDivElement>(null);
  const navButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }

      if (
        navMenuRef.current &&
        !navMenuRef.current.contains(target) &&
        navButtonRef.current &&
        !navButtonRef.current.contains(target)
      ) {
        setNavOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setNavOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setMenuOpen(false);
    router.refresh();
    router.push("/");
  }

  return (
    <nav className="sh-navbar sticky top-0 z-50 flex items-center justify-between border-b border-white/5 bg-neutral-950/80 px-3 py-4 backdrop-blur-md sm:px-6 md:px-12">
      <div className="flex min-w-0 items-center gap-1 sm:gap-4">
        <button
          type="button"
          ref={navButtonRef}
          aria-label="Menu nawigacyjne"
          aria-haspopup="true"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((prev) => !prev)}
          className="grid size-10 shrink-0 place-items-center rounded-lg text-sh-secondary hover:bg-sh-hover hover:text-sh-text aria-expanded:bg-sh-hover aria-expanded:text-sh-text"
        >
          {navOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
        <Link href="/" className="flex min-w-0 items-center rounded-lg sm:shrink-0">
          <Image
            src="/logo.png"
            alt="SPOT HUB"
            width={150}
            height={40}
            className="h-10 w-auto object-contain"
            unoptimized
            priority
          />
        </Link>
        <div className="hidden items-center text-sm font-medium xl:flex">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-3 py-2 ${
                  isActive
                    ? "bg-sh-hover text-sh-text"
                    : "text-sh-secondary hover:text-sh-text"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <NavbarSearch />
        {!authReady ? null : user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Konto"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex h-10 min-w-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-sh-secondary hover:bg-sh-hover hover:text-sh-text aria-expanded:bg-sh-hover aria-expanded:text-sh-text"
            >
              {avatarUrl ? (
                <Image
                  unoptimized
                  width={24}
                  height={24}
                  src={avatarUrl}
                  alt={`Zdjęcie profilowe użytkownika ${username}`}
                  className="size-6 shrink-0 rounded-full border border-sh-line object-cover"
                />
              ) : (
                <CircleUserRound size={24} strokeWidth={1.5} />
              )}
              <span className="hidden max-w-[140px] truncate sm:block">{username}</span>
            </button>

            <div
              aria-hidden={!menuOpen}
              inert={!menuOpen}
              className="sh-panel sh-dropdown absolute right-0 top-full z-50 mt-6 w-48 origin-top-right p-2"
            >
              <Link
                href="/profile/me"
                onClick={() => setMenuOpen(false)}
                className="sh-menu-row"
              >
                Mój profil
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="sh-menu-row"
              >
                Wyloguj się
              </button>
            </div>
          </div>
        ) : (
          <>
            <Link
              href="/login"
              className="hidden whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-sh-secondary hover:text-sh-text md:block"
            >
              Zaloguj się
            </Link>
            <Link href="/login" className="sh-primary whitespace-nowrap px-2 py-2 md:hidden">
              Zaloguj
            </Link>
            <Link
              href="/register"
              className="sh-primary hidden whitespace-nowrap px-4 py-2 md:block"
            >
              Zarejestruj
            </Link>
          </>
        )}
      </div>

      <div
        ref={navMenuRef}
        aria-hidden={!navOpen}
        inert={!navOpen}
        className="sh-panel sh-dropdown absolute left-0 top-full z-50 mt-2 w-72 origin-top-left p-2"
      >
        <div className="-m-2 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain p-2">
          {authReady && !user && (
            <div className="mb-2 grid gap-2 border-b border-sh-line pb-2 md:hidden">
              <Link href="/login" onClick={() => setNavOpen(false)} className="sh-menu-row justify-center bg-purple-500 font-semibold text-sh-page hover:bg-purple-400">
                Zaloguj się
              </Link>
              <Link href="/register" onClick={() => setNavOpen(false)} className="sh-menu-row justify-center border border-sh-line bg-sh-card text-sh-text hover:bg-sh-hover">
                Zarejestruj się
              </Link>
            </div>
          )}

          <div className="mb-2 border-b border-sh-line pb-2 xl:hidden">
            <h2 className="px-2 py-1 text-xs text-sh-muted">Kategorie</h2>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setNavOpen(false)}
                className="sh-menu-row aria-[current=page]:bg-sh-hover aria-[current=page]:text-sh-text"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <Link
            href="/all"
            onClick={() => setNavOpen(false)}
            className="sh-menu-row"
          >
            <Film size={18} strokeWidth={1.5} />
            Wszystkie filmy
          </Link>

          <div className="my-2 border-t border-sh-line" />

          <h2 className="px-2 py-1 text-xs text-sh-muted">Gry</h2>
          <Link href="/games/spotle" onClick={() => setNavOpen(false)} className="sh-menu-row">
            <Grid3X3 size={18} strokeWidth={1.5} />
            Spotle
          </Link>
          <Link href="/games/pytong" onClick={() => setNavOpen(false)} className="sh-menu-row">
            <Gamepad2 size={18} strokeWidth={1.5} />
            Pytong
          </Link>
          <div className="my-2 border-t border-sh-line" />

          <Link
            href="/about-us"
            onClick={() => setNavOpen(false)}
            className="sh-menu-row"
          >
            <Info size={18} strokeWidth={1.5} />
            O nas
          </Link>

          <Link
            href="/terms-of-service"
            onClick={() => setNavOpen(false)}
            className="sh-menu-row"
          >
            <FileText size={18} strokeWidth={1.5} />
            Regulamin serwisu
          </Link>

          <Link
            href="/privacy-policy"
            onClick={() => setNavOpen(false)}
            className="sh-menu-row"
          >
            <ShieldCheck size={18} strokeWidth={1.5} />
            Polityka prywatności
          </Link>
        </div>
      </div>
    </nav>
  );
}