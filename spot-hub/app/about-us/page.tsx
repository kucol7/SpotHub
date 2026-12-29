import Image from "next/image";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import SupporterAvatar from "../../components/SupporterAvatar";
import { feedback, focus, heading } from "@/components/ProfilePageUI";
import { getPublicSupporters } from "@/lib/public-data";

export const metadata = { title: "O nas" };

const amountFormatter = new Intl.NumberFormat("pl-PL", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatAmount(amount: number): string {
  return `${amountFormatter.format(amount)} zł`;
}

export default async function ONasPage() {
  const supporters = await getPublicSupporters();

  return (
    <div className="min-h-screen bg-sh-page text-sh-text">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Image
          unoptimized
          src="/logo.png"
          alt="SpotHub"
          width={2400}
          height={1000}
          loading="eager"
          className="mx-auto h-20 w-auto object-contain sm:h-28"
        />

        <h1 className={`mt-8 ${heading}`}>
          O nas
        </h1>

        <p className="mt-4 text-base leading-relaxed text-sh-secondary">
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

        <h2 className="mt-8 mb-4 text-xl font-medium">
          Wspierający projekt:
        </h2>

        {supporters === null ? (
          <p className="text-sm text-sh-muted">
            Lista wspierających jest chwilowo niedostępna.
          </p>
        ) : supporters.length === 0 ? (
          <p className="text-sm text-sh-muted">
            Brak wpisów na liście wspierających.
          </p>
        ) : (
          <ul className="space-y-3">
            {supporters.map((entry, index) => {
              const profile = entry.profile;
              const amount = formatAmount(entry.amount);

              if (profile) {
                return (
                  <li
                    key={`${entry.username}-${index}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <Link
                      href={`/profile/${encodeURIComponent(profile.username)}`}
                      className={`flex min-w-0 items-center gap-3 rounded-lg font-medium hover:text-purple-400 ${focus} ${feedback}`}
                    >
                      <SupporterAvatar
                        src={profile.avatar_url}
                        alt={profile.username}
                      />
                      <span className="truncate">
                        {profile.username}
                      </span>
                    </Link>
                    <span className="shrink-0 whitespace-nowrap tabular-nums text-sh-secondary">
                      {amount}
                    </span>
                  </li>
                );
              }

              return (
                <li
                  key={`${entry.username}-${index}`}
                  className="flex items-center gap-3"
                >
                  <SupporterAvatar src={null} alt="" />
                  <span className="flex-1 truncate font-medium">
                    {entry.username}
                  </span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums text-sh-secondary">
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
