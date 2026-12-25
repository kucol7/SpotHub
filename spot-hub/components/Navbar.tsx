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
import NavbarSearch from "./NavbarSearch";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [username, setUsername] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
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
    setUsername(null);
    setAvatarUrl(null);
    setLoading(false);
    setMenuOpen(false);
    router.refresh();
    router.push("/");
  }

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(async ({ data: { user } }) => {
        if (!mounted) return;

        if (!user) {
          setUsername(null);
          setAvatarUrl(null);
          setLoading(false);
          return;
        }

        const metaUsername = user.user_metadata?.username;
        const fallbackUsername =
          typeof metaUsername === "string" && metaUsername
            ? metaUsername
            : null;

        let profileUsername: string | null = null;
        let profileAvatarUrl: string | null = null;

        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("username, avatar_url")
            .eq("id", user.id)
            .maybeSingle();

          profileUsername = profile?.username ?? null;
          profileAvatarUrl = profile?.avatar_url ?? null;
        } catch {}

        if (mounted) {
          setUsername(
            fallbackUsername ?? profileUsername ?? user.email ?? null,
          );
          setAvatarUrl(profileAvatarUrl);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setUsername(null);
          setAvatarUrl(null);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between border-b border-white/5 bg-neutral-950/80 px-3 py-4 backdrop-blur-md sm:px-6 md:px-12">
      <div className="flex min-w-0 items-center gap-1 sm:gap-4">
        <button
          type="button"
          ref={navButtonRef}
          aria-label="Menu nawigacyjne"
          aria-haspopup="true"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((prev) => !prev)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
        >
          {navOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
        <Link href="/" className="flex min-w-0 items-center sm:shrink-0">
          <Image
            src="/logo.png"
            alt="SPOT HUB"
            width={150}
            height={40}
            className="h-10 w-auto object-contain"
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
                className={`whitespace-nowrap rounded-md px-3 py-1.5 transition-colors ${
                  isActive
                    ? "bg-neutral-800 text-white hover:bg-neutral-700"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        <NavbarSearch />
        {loading ? null : username ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Konto"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-full text-sm font-medium text-neutral-300 transition hover:text-white"
            >
              {avatarUrl ? (
                <Image
                  unoptimized
                  width={24}
                  height={24}
                  src={avatarUrl}
                  alt={`Zdjęcie profilowe użytkownika ${username}`}
                  className="h-6 w-6 shrink-0 rounded-full border border-neutral-700 object-cover"
                />
              ) : (
                <CircleUserRound className="h-6 w-6" />
              )}
              <span className="hidden max-w-[140px] truncate sm:block">{username}</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-neutral-800 rounded-md shadow-lg z-50 py-1">
                <Link
                  href="/profile/me"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
                >
                  Mój profil
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full text-left px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
                >
                  Wyloguj się
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link
              href="/login"
              className="hidden whitespace-nowrap text-sm font-medium text-neutral-400 transition hover:text-white md:block"
            >
              Zaloguj się
            </Link>
            <Link
              href="/register"
              className="whitespace-nowrap rounded-full bg-purple-600 px-5 py-2 text-sm font-bold transition hover:bg-purple-700"
            >
              Zarejestruj
            </Link>
          </>
        )}
      </div>

      {navOpen && (
        <div
          ref={navMenuRef}
          className="absolute left-0 top-full z-50 w-72 rounded-md border border-zinc-800 bg-neutral-900 py-2 shadow-xl"
        >
          <Link
            href="/all"
            onClick={() => setNavOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <Film className="h-4 w-4 shrink-0 text-purple-400" />
            Wszystkie filmy
          </Link>

          <div className="my-1 border-t border-zinc-800/80" />

          <h2 className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Gry</h2>
          <Link href="/games/spotle" onClick={() => setNavOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 hover:bg-neutral-800 hover:text-white">
            <Grid3X3 className="size-4 text-purple-400" />
            Spotle
          </Link>
          <Link href="/games/pytong" onClick={() => setNavOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 hover:bg-neutral-800 hover:text-white">
            <Gamepad2 className="size-4 text-purple-400" />
            Pytong
          </Link>
          <div className="my-1 border-t border-zinc-800/80" />

          <Link
            href="/about-us"
            onClick={() => setNavOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <Info className="h-4 w-4 shrink-0 text-purple-400" />
            O nas
          </Link>

          <Link
            href="/terms-of-service"
            onClick={() => setNavOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <FileText className="h-4 w-4 shrink-0 text-purple-400" />
            Regulamin serwisu
          </Link>

          <Link
            href="/privacy-policy"
            onClick={() => setNavOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-purple-400" />
            Polityka prywatności
          </Link>
        </div>
      )}
    </nav>
  );
}