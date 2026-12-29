"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Clapperboard,
  ChevronDown,
  ChevronUp,
  Clock,
  LogOut,
  Pencil,
  Settings,
  Shield,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "../lib/supabase/client";

type SidebarItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  logout?: boolean;
};

type SidebarSection = {
  title: string;
  items: SidebarItem[];
};

const sections: SidebarSection[] = [
  {
    title: "Ja",
    items: [
      { label: "Mój profil", href: "/profile/me", icon: User },
      { label: "Edytuj dane", href: "/profile/edit", icon: Pencil },
    ],
  },
  {
    title: "Filmy",
    items: [
      { label: "Mój Katalog", href: "/profile/catalog", icon: Clapperboard },
      { label: "Do obejrzenia", href: "/profile/watchlist", icon: Clock },
      { label: "Moje recenzje", href: "/profile/reviews", icon: Star },
    ],
  },
  {
    title: "Inne",
    items: [
      { label: "Bezpieczeństwo", href: "/profile/security", icon: Shield },
      { label: "Ustawienia", href: "/profile/settings", icon: Settings },
      { label: "Wyloguj", icon: LogOut, logout: true },
    ],
  },
];

const itemBaseClasses =
  "sh-menu-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

export default function ProfileSidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const router = useRouter();

  function isActive(href: string): boolean {
    if (href === "/profile/me") {
      return pathname === "/profile/me";
    }
    return pathname.startsWith(href);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
    router.push("/login");
  }

  return (
    <nav aria-label="Nawigacja profilu" className="p-2 lg:p-4">
      <button type="button" className={`${itemBaseClasses} justify-between lg:hidden`}
        aria-expanded={expanded} aria-controls="profile-navigation" onClick={() => setExpanded(!expanded)}>
        Nawigacja profilu
        <Chevron size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <div id="profile-navigation" className={`${expanded ? "block" : "hidden"} space-y-6 py-4 lg:block lg:py-2`}>
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="mb-2 px-2 text-xs font-normal text-sh-muted">
              {section.title}
            </h2>

            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;

                if (item.logout) {
                  return (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className={`${itemBaseClasses} cursor-pointer text-red-400 hover:text-red-300`}
                      >
                        <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                }

                if (item.href) {
                  const active = isActive(item.href);
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        onClick={() => setExpanded(false)}
                        aria-current={active ? "page" : undefined}
                        className={`${itemBaseClasses} ${
                          active
                            ? "bg-sh-hover text-purple-400 hover:text-purple-400"
                            : ""
                        }`}
                      >
                        <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <span
                      title="Wkrótce"
                      className={`${itemBaseClasses} cursor-not-allowed text-sh-muted`}
                    >
                      <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
