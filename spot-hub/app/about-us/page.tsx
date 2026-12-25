import Link from "next/link";
import Navbar from "../../components/Navbar";
import SupporterAvatar from "../../components/SupporterAvatar";
import { createClient } from "../../lib/supabase/server";
import { readSupporters } from "../../lib/supporters";

export const instant = false;
export const metadata = { title: "O nas | SpotHub" };

type ProfileRow = {
  username: string | null;
  avatar_url: string | null;
};

const amountFormatter = new Intl.NumberFormat("pl-PL", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatAmount(amount: number): string {
  return `${amountFormatter.format(amount)} zł`;
}

export default async function ONasPage() {
  const supporters = await readSupporters();

  const supabase = await createClient();
  const { data: profileRows, error: profilesError } = await supabase
    .from("profiles")
    .select("username, avatar_url");

  const profilesByUsername = new Map<
    string,
    { username: string; avatar_url: string | null }
  >();

  if (!profilesError && Array.isArray(profileRows)) {
    for (const row of profileRows as ProfileRow[]) {
      if (typeof row.username !== "string" || !row.username) continue;
      profilesByUsername.set(row.username.toLowerCase(), {
        username: row.username,
        avatar_url:
          typeof row.avatar_url === "string" ? row.avatar_url : null,
      });
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 font-sans text-white">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <img
          src="/logo.png"
          alt="SpotHub"
          loading="eager"
          className="mx-auto h-20 w-auto object-contain sm:h-28"
        />

        <h1 className="mt-8 text-3xl font-bold text-white md:text-4xl">
          O nas
        </h1>

        <p className="mt-4 leading-relaxed text-neutral-300">
          SpotHub to strona, która powstała w celu udostępnienia twórczości
          MiMiMi Studio dla szerszego grona odbiorców. Zebraliśmy wszystkie
          materiały, które powstały przez te dwa i pół roku naszej działalności
          i przedstawiamy je w formie pełnej funkcji i dodatków. Obecnie
          użytkownicy mają możliwość oceniania, komentowania oraz tworzenia
          własnego profilu z katalogiem, listą do obejrzenia i ulubionymi
          filmami. Oprócz tego dostępne są wszystkie podstawowe funkcjonalności
          serwisu wideo: wyszukiwanie, sortowanie i podział filmów na kategorie.
          Przedstawiamy również dwie autorskie gry - Spotle i Pytong, ściśle
          związane z kulturą spota. Projekt jest cały czas rozwijany i będzie
          aktualizowany na bieżąco.
        </p>

        <h2 className="mt-10 mb-4 text-xl font-semibold text-white">
          Wspierający projekt:
        </h2>

        {supporters === null ? (
          <p className="text-sm text-neutral-400">
            Lista wspierających jest chwilowo niedostępna.
          </p>
        ) : supporters.length === 0 ? (
          <p className="text-sm text-neutral-400">
            Brak wpisów na liście wspierających.
          </p>
        ) : (
          <ul className="space-y-3">
            {supporters.map((entry, index) => {
              const profile = profilesByUsername.get(entry.username.toLowerCase());
              const amount = formatAmount(entry.amount);

              if (profile) {
                return (
                  <li
                    key={`${entry.username}-${index}`}
                    className="grid grid-cols-[auto_minmax(0,max-content)_auto] items-center gap-x-4"
                  >
                    <Link
                      href={`/profile/${encodeURIComponent(profile.username)}`}
                      className="group contents"
                    >
                      <SupporterAvatar
                        src={profile.avatar_url}
                        alt={profile.username}
                      />
                      <span className="min-w-[140px] max-w-[60vw] truncate font-medium transition-colors group-hover:text-purple-400 sm:min-w-[180px]">
                        {profile.username}
                      </span>
                    </Link>
                    <span className="whitespace-nowrap tabular-nums text-neutral-300">
                      {amount}
                    </span>
                  </li>
                );
              }

              return (
                <li
                  key={`${entry.username}-${index}`}
                  className="grid grid-cols-[auto_minmax(0,max-content)_auto] items-center gap-x-4"
                >
                  <SupporterAvatar src={null} alt="" />
                  <span className="min-w-[140px] max-w-[60vw] truncate font-medium text-neutral-200 sm:min-w-[180px]">
                    {entry.username}
                  </span>
                  <span className="whitespace-nowrap tabular-nums text-neutral-300">
                    {amount}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
