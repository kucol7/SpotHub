import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "../../components/Navbar";

export const metadata: Metadata = {
  title: "Regulamin",
  description: "Poznaj zasady korzystania z platformy SpotHub.",
};

export default function RegulaminPage() {
  return (
    <div className="min-h-screen bg-neutral-950 font-sans text-white">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-neutral-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Wróć na stronę główną
        </Link>

        <header className="mb-8">
          <h1 className="text-3xl font-bold text-white md:text-4xl">
            Regulamin serwisu SpotHub
          </h1>
          <p className="mt-3 text-sm font-medium text-purple-400">
            Obowiązuje od 10 grudnia 2026 r.
          </p>
        </header>

        <nav className="mb-8 flex flex-wrap gap-3">
          <span className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white">
            Regulamin serwisu
          </span>
          <Link
            href="/privacy-policy"
            className="rounded-lg border border-zinc-800 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:bg-neutral-900 hover:text-white"
          >
            Polityka prywatności
          </Link>
        </nav>

        <div>
          <section className="border-b border-zinc-800 py-8 first:pt-0">
            <h2 className="text-xl font-semibold text-white">
              § 1. Postanowienia ogólne
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Niniejszy Regulamin określa zasady korzystania z serwisu
                internetowego SpotHub, dostępnego pod adresem{" "}
                <a
                  href="https://spothub.pl"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-400 transition hover:text-purple-300"
                >
                  https://spothub.pl
                </a>
                .
              </p>
              <p className="leading-relaxed text-zinc-300">
                Właścicielem i administratorem Serwisu jest Paweł Szczerba
                (kontakt elektroniczny:{" "}
                <a
                  href="mailto:kontakt@spothub.pl"
                  className="text-purple-400 transition hover:text-purple-300"
                >
                  kontakt@spothub.pl
                </a>
                ).
              </p>
              <p className="font-semibold text-white">Definicje:</p>
              <ul className="list-disc space-y-2 pl-6 leading-relaxed text-zinc-300">
                <li>
                  Serwis – platforma internetowa SpotHub umożliwiająca
                  przeglądanie katalogu filmów i seriali, tworzenie profilu
                  użytkownika, publikowanie recenzji oraz ocenianie wpisów
                  innych użytkowników.
                </li>
                <li>
                  Użytkownik – każda osoba fizyczna korzystająca z Serwisu,
                  zarówno posiadająca zarejestrowane Konto, jak i przeglądająca
                  zasoby bez logowania.
                </li>
                <li>
                  Konto – indywidualny panel Użytkownika chroniony adresem
                  e-mail i hasłem, umożliwiający korzystanie z funkcji
                  społecznościowych Serwisu.
                </li>
                <li>
                  Treści Użytkownika – wszelkie recenzje, opinie, nazwy profilu
                  oraz wybory ulubionych tytułów publikowane w Serwisie przez
                  Użytkownika.
                </li>
              </ul>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 2. Wymagania techniczne
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Do prawidłowego korzystania z Serwisu niezbędne są:
              </p>
              <ul className="list-disc space-y-2 pl-6 leading-relaxed text-zinc-300">
                <li>urządzenie końcowe z dostępem do sieci Internet,</li>
                <li>
                  aktualna wersja przeglądarki internetowej (m.in. Chrome,
                  Firefox, Safari, Edge),
                </li>
                <li>
                  włączona obsługa języka JavaScript oraz plików Cookies i
                  pamięci przeglądarki (Local Storage),
                </li>
                <li>
                  aktywne konto poczty elektronicznej (e-mail) - w przypadku
                  zakładania Konta i odzyskiwania hasła.
                </li>
              </ul>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 3. Zakres i warunki świadczenia usług
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Korzystanie z podstawowych funkcjonalności Serwisu SpotHub jest
                dobrowolne i całkowicie nieodpłatne.
              </p>
              <p className="leading-relaxed text-zinc-300">
                W ramach Serwisu Użytkownik może w szczególności:
              </p>
              <ul className="list-disc space-y-2 pl-6 leading-relaxed text-zinc-300">
                <li>
                  przeglądać bazę filmów i seriali podzieloną na kategorie i
                  tytuły,
                </li>
                <li>
                  założyć i prowadzić własne Konto oraz personalizować swój
                  profil publiczny (w tym listę ulubionych filmów),
                </li>
                <li>
                  publikować własne recenzje oraz przyznawać polubienia
                  recenzjom innych Użytkowników.
                </li>
              </ul>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 4. Rejestracja i bezpieczeństwo Konta
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Utworzenie Konta wymaga wypełnienia formularza rejestracyjnego,
                akceptacji niniejszego Regulaminu oraz potwierdzenia adresu
                e-mail za pomocą linku aktywacyjnego.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Z funkcji rejestracji Konta mogą korzystać osoby, które
                ukończyły 16. rok życia.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Użytkownik zobowiązuje się do podawania danych zgodnych ze
                stanem faktycznym, niepodszywania się pod inne osoby oraz
                zachowania poufności swojego hasła.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Użytkownik może w każdej chwili zrezygnować z posiadania Konta
                i zażądać jego trwałego usunięcia, kontaktując się z
                Administratorem pod adresem{" "}
                <a
                  href="mailto:kontakt@spothub.pl"
                  className="text-purple-400 transition hover:text-purple-300"
                >
                  kontakt@spothub.pl
                </a>{" "}
                lub korzystając z odpowiedniej opcji w ustawieniach profilu.
              </p>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 5. Treści Użytkowników i zasady moderacji (DSA)
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Zabronione jest publikowanie w Serwisie Treści Użytkownika o
                charakterze bezprawnym, a w szczególności treści:
              </p>
              <ul className="list-disc space-y-2 pl-6 leading-relaxed text-zinc-300">
                <li>
                  zawierających mowę nienawiści, groźby, zniewagi, wulgaryzmy
                  lub treści dyskryminujące,
                </li>
                <li>
                  naruszających dobra osobiste, prywatność lub prawa autorskie
                  osób trzecich,
                </li>
                <li>
                  stanowiących niezamówioną informację handlową (spam), reklamę
                  lub zawierających odnośniki do złośliwego oprogramowania.
                </li>
              </ul>
              <p className="leading-relaxed text-zinc-300">
                Publikując recenzję w Serwisie, Użytkownik oświadcza, że posiada
                do niej pełne prawa oraz udziela Administratorowi niewyłącznej,
                nieodpłatnej licencji na jej wyświetlanie, przechowywanie i
                publiczne udostępnianie w ramach Serwisu SpotHub.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Każdy Użytkownik lub osoba trzecia może zgłosić treść
                naruszającą Regulamin lub przepisy prawa, wysyłając wiadomość na
                adres{" "}
                <a
                  href="mailto:kontakt@spothub.pl"
                  className="text-purple-400 transition hover:text-purple-300"
                >
                  kontakt@spothub.pl
                </a>{" "}
                ze wskazaniem linku lub nazwy autora wpisu.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Administrator ma prawo usunąć lub zablokować Treści Użytkownika
                naruszające Regulamin, a w przypadku rażących lub powtarzających
                się naruszeń – zawiesić lub usunąć Konto. O podjętej decyzji
                moderacyjnej wraz z jej uzasadnieniem Użytkownik jest
                informowany drogą elektroniczną.
              </p>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 6. Własność intelektualna
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Nazwa SpotHub, logo, układ graficzny, kod źródłowy oraz
                autorskie elementy Serwisu podlegają ochronie prawnej na mocy
                przepisów o prawie autorskim i prawach pokrewnych.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Wszelkie nazwy, tytuły, plakaty oraz materiały zewnętrzne
                prezentowane w Serwisie należą do ich prawowitych właścicieli i
                zostały użyte wyłącznie w celach informacyjnych i katalogowych.
              </p>
            </div>
          </section>

          <section className="border-b border-zinc-800 py-8">
            <h2 className="text-xl font-semibold text-white">
              § 7. Postępowanie reklamacyjne
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                Użytkownik ma prawo zgłaszać reklamacje dotyczące
                funkcjonowania Serwisu oraz decyzji moderacyjnych drogą
                elektroniczną na adres{" "}
                <a
                  href="mailto:kontakt@spothub.pl"
                  className="text-purple-400 transition hover:text-purple-300"
                >
                  kontakt@spothub.pl
                </a>
                .
              </p>
              <p className="leading-relaxed text-zinc-300">
                Zgłoszenie powinno zawierać adres e-mail przypisany do Konta
                (jeśli dotyczy) oraz zwięzły opis zgłaszanego problemu.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Administrator rozpatruje reklamację w terminie do 14 dni
                kalendarzowych od dnia jej otrzymania i udziela odpowiedzi na
                adres e-mail, z którego przesłano zgłoszenie.
              </p>
            </div>
          </section>

          <section className="py-8">
            <h2 className="text-xl font-semibold text-white">
              § 8. Postanowienia końcowe
            </h2>
            <div className="mt-4 space-y-4">
              <p className="leading-relaxed text-zinc-300">
                W sprawach nieuregulowanych niniejszym Regulaminem zastosowanie
                mają przepisy prawa polskiego, w szczególności Kodeksu cywilnego
                oraz Ustawy o świadczeniu usług drogą elektroniczną.
              </p>
              <p className="leading-relaxed text-zinc-300">
                Administrator zastrzega sobie prawo do zmiany Regulaminu z
                ważnych przyczyn (np. zmiany funkcjonalności Serwisu lub zmian
                przepisów prawa). O planowanych zmianach zarejestrowani
                Użytkownicy zostaną poinformowani z co najmniej 14-dniowym
                wyprzedzeniem.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
